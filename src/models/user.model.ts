
import mongoose, { Document, Schema } from "mongoose";

export type UserRole = "customer" | "store_manager" | "admin";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  googleId?: string;
  role: UserRole;
  isBlocked: boolean;
  storeName?: string;
  profileImage?: string;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    role: {
      type: String,
      enum: ["customer", "store_manager", "admin"],
      default: "customer",
    },
    storeName: {
      type: String,
      trim: true,
      default: "",
    },
    profileImage: {
      type: String,
      default: "",
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;
