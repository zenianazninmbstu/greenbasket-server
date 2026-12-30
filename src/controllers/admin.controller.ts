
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

      User.countDocuments({
        role: "store_manager",
        storeName: { $exists: true, $nin: [null, ""] },
      }),

      Product.countDocuments(),

      Order.countDocuments(),

      Order.countDocuments({ status: "pending" }),

      Order.countDocuments({ status: "delivered" }),

      Order.aggregate([
        {
          $match: {
            paymentStatus: "paid",
          },
        },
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

export const getAdminTransactions = async (
  req: Request,
  res: Response
) => {
  try {
    const status = req.query.status as string | undefined;

    const allowedStatuses = ["pending", "paid", "failed"];

    if (status && status !== "all" && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status",
      });
    }

    const filter: Record<string, unknown> = {};

    if (status && status !== "all") {
      filter.paymentStatus = status;
    }

    const orders = await Order.find(filter)
      .populate("customer", "name email")
      .sort({ createdAt: -1 });

    const transactions = orders.map((order) => ({
      orderNumber: order._id.toString(),
      transactionId: order.stripePaymentIntentId || "—",
      customer: order.customer,
      amount: order.total,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
    }));

    return res.status(200).json({
      success: true,
      total: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("Admin transactions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load transactions",
    });
  }
};
