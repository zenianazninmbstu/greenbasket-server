
import mongoose, { Schema, Document } from "mongoose";

export interface IProduct extends Document {
  name: string;
  description: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  stock: number;
  unit: string;
  store: mongoose.Types.ObjectId;
  isActive: boolean;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: 0 },
    image: { type: String, required: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    unit: { type: String, required: true, default: "piece" },
    store: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", description: "text" });
productSchema.index({ category: 1, isActive: 1 });

const Product = mongoose.model<IProduct>("Product", productSchema);

export default Product;
