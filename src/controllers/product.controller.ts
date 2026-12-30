
import { Request, Response } from "express";
import Product from "../models/product.model";

export const getProducts = async (req: Request, res: Response) => {
  try {
    const {
      search = "",
      category,
      page = "1",
      limit = "12",
      sort = "newest",
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 12));

    const filter: Record<string, unknown> = { isActive: true };

    if (category && category !== "All") {
      filter.category = category;
    }

    if (search) {
      filter.$text = { $search: String(search) };
    }

    let query = Product.find(filter).populate(
  "store",
  "name storeName"
);

    if (sort === "price-low") query = query.sort({ price: 1 });
    else if (sort === "price-high") query = query.sort({ price: -1 });
    else if (sort === "name") query = query.sort({ name: 1 });
    else query = query.sort({ createdAt: -1 });

    const [products, total] = await Promise.all([
      query.skip((currentPage - 1) * pageLimit).limit(pageLimit),
      Product.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      products,
      pagination: {
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit),
      },
    });
  } catch (error) {
    console.error("Get products error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
};


export const getProductById = async (req: Request, res: Response) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true,
    }).populate("store", "name storeName");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.json({ success: true, product });
  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID",
    });
  }
};


export const createProduct = async (req: Request, res: Response) => {
  try {
    const { name, description, category, price, originalPrice, image, stock, unit } = req.body;

    if (!name || !description || !category || !price || !image) {
      return res.status(400).json({
        success: false,
        message: "Required product information is missing",
      });
    }

    const product = await Product.create({
      name,
      description,
      category,
      price: Number(price),
      originalPrice: Number(originalPrice) || 0,
      image,
      stock: Number(stock) || 0,
      unit: unit || "piece",
      store: res.locals.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create product",
    });
  }
};

export const updateProduct = async (req: Request, res: Response) => {
  try {
    const filter =
      res.locals.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, store: res.locals.user.id };

    const product = await Product.findOneAndUpdate(
      filter,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or access denied",
      });
    }

    return res.json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error);
    return res.status(400).json({
      success: false,
      message: "Failed to update product",
    });
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const filter =
      res.locals.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, store: res.locals.user.id };

    const product = await Product.findOneAndDelete(filter);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or access denied",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product permanently deleted",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(400).json({
      success: false,
      message: "Invalid product ID",
    });
  }
};

export const getMyStoreProducts = async (
  _req: Request,
  res: Response
) => {
  try {
    const products = await Product.find({
      store: res.locals.user.id,
      isActive: true,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Get manager products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your store products",
    });
  }
};

export const getAdminProducts = async (
  _req: Request,
  res: Response
) => {
  try {
    const products = await Product.find()
      .populate("store", "name email storeName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Get admin products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch all products",
    });
  }
};