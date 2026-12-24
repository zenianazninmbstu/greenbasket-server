
import { Request, Response } from "express";
import mongoose from "mongoose";
import Product from "../models/product.model";
import Order from "../models/order.model";

export const getManagerStats = async (
  _req: Request,
  res: Response
) => {
  try {
    const managerId = new mongoose.Types.ObjectId(
      res.locals.user.id
    );

    const productFilter = {
      store: managerId,
      isActive: true,
    };

    const [
      totalProducts,
      availableProducts,
      lowStockProducts,
      outOfStockProducts,
      totalOrders,
      pendingOrders,
      completedOrders,
      salesResult,
    ] = await Promise.all([
      Product.countDocuments(productFilter),

      Product.countDocuments({
        ...productFilter,
        stock: { $gt: 0 },
      }),

      Product.countDocuments({
        ...productFilter,
        stock: { $gt: 0, $lte: 10 },
      }),

      Product.countDocuments({
        ...productFilter,
        stock: 0,
      }),

      Order.countDocuments({
        "items.store": managerId,
      }),

      Order.countDocuments({
        storeOrders: {
          $elemMatch: {
            store: managerId,
            status: "pending",
          },
        },
      }),

      Order.countDocuments({
        storeOrders: {
          $elemMatch: {
            store: managerId,
            status: "delivered",
          },
        },
      }),

      Order.aggregate([
        {
          $match: {
            storeOrders: {
              $elemMatch: {
                store: managerId,
                status: "delivered",
              },
            },
          },
        },
        { $unwind: "$items" },
        {
          $match: {
            "items.store": managerId,
          },
        },
        {
          $group: {
            _id: null,
            totalSales: {
              $sum: {
                $multiply: [
                  "$items.price",
                  "$items.quantity",
                ],
              },
            },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        availableProducts,
        lowStockProducts,
        outOfStockProducts,
        totalOrders,
        pendingOrders,
        completedOrders,
        totalSales: salesResult[0]?.totalSales || 0,
      },
    });
  } catch (error) {
    console.error("Manager stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load manager statistics",
    });
  }
};
