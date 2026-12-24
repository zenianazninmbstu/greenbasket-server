
import { Request, Response } from "express";
import User from "../models/user.model";
import Product from "../models/product.model";
import Order from "../models/order.model";

export const getAdminStats = async (_req: Request, res: Response) => {
  try {
    const [
      totalCustomers,
      totalManagers,
      totalStores,
      totalProducts,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      revenueResult,
    ] = await Promise.all([
      User.countDocuments({ role: "customer" }),

      User.countDocuments({ role: "store_manager" }),

      Product.distinct("store").then((stores) => stores.length),

      Product.countDocuments(),

      Order.countDocuments(),

      Order.countDocuments({ status: "pending" }),

      Order.countDocuments({ status: "delivered" }),

      Order.aggregate([
        { $match: { paymentStatus: "paid" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$total" },
          },
        },
      ]),
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalCustomers,
        totalManagers,
        totalStores,
        totalProducts,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        totalRevenue,
      },
    });
  } catch (error) {
    console.error("Admin stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load admin statistics",
    });
  }
};
