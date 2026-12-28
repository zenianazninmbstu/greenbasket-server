
import { Request, Response } from "express";
import mongoose from "mongoose";
import Wishlist from "../models/wishlist.model";
import Product from "../models/product.model";

export const getWishlist = async (_req: Request, res: Response) => {
  try {
    const customerId = res.locals.user.id;

    const wishlist = await Wishlist.findOne({
      customer: customerId,
    }).populate("products");

    return res.status(200).json({
      success: true,
      products: wishlist?.products ?? [],
    });
  } catch (error) {
    console.error("Get wishlist error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch wishlist",
    });
  }
};

export const addToWishlist = async (req: Request, res: Response) => {
  try {
    const customerId = res.locals.user.id;
    const productId = req.params.productId;

    if (
      typeof productId !== "string" ||
      !mongoose.Types.ObjectId.isValid(productId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      { customer: customerId },
      { $addToSet: { products: product._id } },
      { new: true, upsert: true }
    ).populate("products");

    return res.status(200).json({
      success: true,
      message: "Product added to wishlist",
      products: wishlist.products,
    });
  } catch (error) {
    console.error("Add wishlist error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add product to wishlist",
    });
  }
};

export const removeFromWishlist = async (
  req: Request,
  res: Response
) => {
  try {
    const customerId = res.locals.user.id;
    const productId = req.params.productId;

    if (
      typeof productId !== "string" ||
      !mongoose.Types.ObjectId.isValid(productId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      { customer: customerId },
      { $pull: { products: productId } },
      { new: true }
    ).populate("products");

    return res.status(200).json({
      success: true,
      message: "Product removed from wishlist",
      products: wishlist?.products ?? [],
    });
  } catch (error) {
    console.error("Remove wishlist error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove product from wishlist",
    });
  }
};
