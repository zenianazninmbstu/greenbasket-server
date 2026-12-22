
import { Request, Response } from "express";
import mongoose from "mongoose";
import Order from "../models/order.model";
import Product from "../models/product.model";

export const createOrder = async (req: Request, res: Response) => {
  try {
    const {
      items,
      deliveryAddress,
      phone,
      city,
      postalCode,
      notes,
      paymentMethod,
    } = req.body;

    const customer = res.locals.user;

    if (
      !items?.length ||
      !deliveryAddress ||
      !phone ||
      !city ||
      !postalCode
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required order information",
      });
    }

    if (!["cash_on_delivery", "online"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    const session = await mongoose.startSession();

    try {
      let createdOrder: any;

      await session.withTransaction(async () => {
        const orderItems = [];
        let subtotal = 0;

        for (const item of items) {
          if (
            !mongoose.Types.ObjectId.isValid(item.product) ||
            !Number.isInteger(item.quantity) ||
            item.quantity < 1
          ) {
            throw new Error("Invalid product or quantity");
          }

          const product = await Product.findOneAndUpdate(
            {
              _id: item.product,
              isActive: true,
              stock: { $gte: item.quantity },
            },
            { $inc: { stock: -item.quantity } },
            { new: true, session }
          );

          if (!product) {
            throw new Error("Product unavailable or insufficient stock");
          }

          const price = product.price;
          subtotal += price * item.quantity;

          orderItems.push({
            product: product._id,
            store: product.store,
            name: product.name,
            image: product.image,
            unit: product.unit,
            price,
            quantity: item.quantity,
          });
        }

        const deliveryFee = 60;
        const total = subtotal + deliveryFee;

        const orders = await Order.create(
          [
            {
              customer: customer._id,
              items: orderItems,
              deliveryAddress,
              phone,
              city,
              postalCode,
              notes,
              paymentMethod,
              paymentStatus: "pending",
              status: "pending",
              subtotal,
              deliveryFee,
              total,
            },
          ],
          { session }
        );

        createdOrder = orders[0];
      });

      return res.status(201).json({
        success: true,
        message: "Order placed successfully",
        order: createdOrder,
      });
    } finally {
      await session.endSession();
    }
  } catch (error: any) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to place order",
    });
  }
};

export const getMyOrders = async (req: Request, res: Response) => {
  try {
    const orders = await Order.find({
      customer: res.locals.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};

export const getAllOrders = async (req: Request, res: Response) => {
  try {
    const user = res.locals.user;

    const filter =
      user.role === "admin"
        ? {}
        : { "items.store": user._id };

    const orders = await Order.find(filter)
      .populate("customer", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const user = res.locals.user;

    const allowedStatuses = [
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const filter: any = { _id: req.params.id };

    if (user.role !== "admin") {
      filter["items.store"] = user._id;
    }

    const order = await Order.findOne(filter);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    order.status = status;

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order status updated",
      order,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
};
