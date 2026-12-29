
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
      orderStats,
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

      Order.aggregate([
        {
          $match: {
            "items.store": managerId,
          },
        },
        {
          $project: {
            status: {
              $let: {
                vars: {
                  storeOrder: {
                    $arrayElemAt: [
                      {
                        $filter: {
                          input: "$storeOrders",
                          as: "entry",
                          cond: {
                            $eq: ["$$entry.store", managerId],
                          },
                        },
                      },
                      0,
                    ],
                  },
                },
                in: {
                  $ifNull: ["$$storeOrder.status", "$status"],
                },
              },
            },
            items: {
              $filter: {
                input: "$items",
                as: "item",
                cond: {
                  $eq: ["$$item.store", managerId],
                },
              },
            },
          },
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            pendingOrders: {
              $sum: {
                $cond: [{ $eq: ["$status", "pending"] }, 1, 0],
              },
            },
            completedOrders: {
              $sum: {
                $cond: [{ $eq: ["$status", "delivered"] }, 1, 0],
              },
            },
            totalSales: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "delivered"] },
                  {
                    $sum: {
                      $map: {
                        input: "$items",
                        as: "item",
                        in: {
                          $multiply: [
                            "$$item.price",
                            "$$item.quantity",
                          ],
                        },
                      },
                    },
                  },
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const stats = orderStats[0] || {
      totalOrders: 0,
      pendingOrders: 0,
      completedOrders: 0,
      totalSales: 0,
    };

    return res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        availableProducts,
        lowStockProducts,
        outOfStockProducts,
        totalOrders: stats.totalOrders,
        pendingOrders: stats.pendingOrders,
        completedOrders: stats.completedOrders,
        totalSales: stats.totalSales,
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
