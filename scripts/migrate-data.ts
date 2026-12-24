
import "dotenv/config";
import { MongoClient } from "mongodb";

const runMigration = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing");
  }

 const client = new MongoClient(uri);

  try {
    await client.connect();

    const sourceDB = client.db("test");
    const targetDB = client.db("greenbasket");

    const collections = ["users", "products", "orders"];

    // Check for conflicting user emails before migration.
    const sourceUsers = await sourceDB
      .collection("users")
      .find({})
      .toArray();

    for (const user of sourceUsers) {
      const conflict = await targetDB.collection("users").findOne({
        email: user.email,
        _id: { $ne: user._id },
      });

      if (conflict) {
        throw new Error(
          `Email conflict found: ${user.email}. Migration stopped.`
        );
      }
    }

    console.log("Starting GreenBasket migration...");

    for (const name of collections) {
      const sourceCollection = sourceDB.collection(name);
      const targetCollection = targetDB.collection(name);

      const documents = await sourceCollection.find({}).toArray();

      if (documents.length === 0) {
        console.log(`${name}: No source documents found.`);
        continue;
      }

      const operations = documents.map((document) => ({
        updateOne: {
          filter: { _id: document._id },
          update: { $setOnInsert: document },
          upsert: true,
        },
      }));

      const result = await targetCollection.bulkWrite(
        operations as any,
        { ordered: true }
      );

      console.log(
        `${name}: ${result.upsertedCount} new documents copied, ${result.matchedCount} already existed.`
      );
    }

    console.log("Migration completed successfully!");

    for (const name of collections) {
      const count = await targetDB.collection(name).countDocuments();
      console.log(`greenbasket.${name}: ${count} documents`);
    }
  } finally {
    await client.close();
  }
};

runMigration().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
});
