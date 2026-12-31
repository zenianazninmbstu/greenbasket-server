
import { Request, Response } from "express";
import mongoose from "mongoose";
import Order, {
  IOrderItem,
  IStoreOrder,
  OrderStatus,
} from "../models/order.model";
import Product from "../models/product.model";
import Coupon from "../models/coupon.model";

const getStoreSubtotals = (items: IOrderItem[]) => {
  const totals = new Map<string, number>();

  for (const item of items) {
    const storeId = item.store.toString();
    const amount = item.price * item.quantity;

    totals.set(storeId, (totals.get(storeId) || 0) + amount);
  }

  return totals;
};

const getOverallStatus = (statuses: OrderStatus[]): OrderStatus => {
  if (statuses.every((status) => status === "delivered")) {
    return "delivered";
  }

  if (statuses.every((status) => status === "cancelled")) {
    return "cancelled";
  }

  if (statuses.includes("out_for_delivery")) {
    return "out_for_delivery";
  }

  if (statuses.includes("ready_for_delivery")) {
    return "ready_for_delivery";
  }

  if (statuses.includes("shipped")) {
    return "shipped";
  }

  if (statuses.includes("processing")) {
    return "processing";
  }

  if (statuses.includes("confirmed")) {
    return "confirmed";
  }

  if (statuses.includes("pending")) {
    return "pending";
  }

  return "cancelled";
};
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
  couponCode,
} = req.body;

    const customer = res.locals.user;
    console.log("ORDER CUSTOMER:", customer);

    if (
      !Array.isArray(items) ||
      !items.length ||
      !deliveryAddress?.trim() ||
      !phone?.trim() ||
      !city?.trim() ||
      !postalCode?.trim()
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
        const orderItems: IOrderItem[] = [];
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
            throw new Error(
              "Product unavailable or insufficient stock"
            );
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

        const storeTotals = getStoreSubtotals(orderItems);

        const storeOrders = Array.from(storeTotals.entries()).map(
          ([storeId, storeSubtotal]) => ({
            store: new mongoose.Types.ObjectId(storeId),
            status: "pending" as OrderStatus,
            subtotal: storeSubtotal,
          })
        );

     const deliveryFee = 60;
let discountAmount = 0;
let appliedCouponCode: string | undefined;

if (couponCode?.trim()) {
  const normalizedCode = couponCode.trim().toUpperCase();

  const coupon = await Coupon.findOne({
    code: normalizedCode,
    isActive: true,
  }).session(session);

  if (!coupon) {
    throw new Error("Invalid or inactive coupon code");
  }

  if (coupon.expiryDate && coupon.expiryDate < new Date()) {
    throw new Error("This coupon has expired");
  }

  if (
    coupon.usageLimit !== undefined &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    throw new Error("Coupon usage limit reached");
  }

  if (subtotal < coupon.minPurchase) {
    throw new Error(
      `Minimum purchase of ৳${coupon.minPurchase} required`
    );
  }

  discountAmount =
    coupon.discountType === "percentage"
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscount !== undefined) {
    discountAmount = Math.min(discountAmount, coupon.maxDiscount);
  }

  discountAmount = Math.min(
    Math.round(discountAmount * 100) / 100,
    subtotal
  );

  const updatedCoupon = await Coupon.findOneAndUpdate(
    {
      _id: coupon._id,
      usedCount: coupon.usedCount,
      isActive: true,
    },
    { $inc: { usedCount: 1 } },
    { new: true, session }
  );

  if (!updatedCoupon) {
    throw new Error("Coupon usage limit reached. Please try again.");
  }

  appliedCouponCode = normalizedCode;
}

const total = subtotal + deliveryFee - discountAmount;

        const orders = await Order.create(
          [
            {
             customer: customer.id,
              items: orderItems,
              storeOrders,
              deliveryAddress: deliveryAddress.trim(),
              phone: phone.trim(),
              city: city.trim(),
              postalCode: postalCode.trim(),
              notes: notes?.trim() || "",
              paymentMethod,
              paymentStatus: "pending",
              status: "pending",
             subtotal,
deliveryFee,
couponCode: appliedCouponCode,
discountAmount,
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
      customer: res.locals.user.id,
    })
      .populate("storeOrders.store", "name storeName")
      .populate("items.store", "name storeName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("GET MY ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};


export const getAllOrders = async (req: Request, res: Response) => {
  try {
    const user = res.locals.user;

    if (user.role === "admin") {
      const orders = await Order.find({})
        .populate("customer", "name email")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        success: true,
        orders,
      });
    }

    const managerId = user.id;

    const allOrders = await Order.find({
      "items.store": managerId,
    })
      .populate("customer", "name email")
      .sort({ createdAt: -1 });

    const managerOrders = allOrders
      .map((order) => {
        const ownItems = order.items.filter(
          (item: IOrderItem) =>
            item.store.toString() === managerId.toString()
        );

        if (!ownItems.length) return null;

        const ownSubtotal = ownItems.reduce(
          (sum: number, item: IOrderItem) =>
            sum + item.price * item.quantity,
          0
        );

        const savedStoreOrder = order.storeOrders.find(
          (storeOrder: IStoreOrder) =>
            storeOrder.store.toString() === managerId.toString()
        );

        const ownStatus = savedStoreOrder?.status || order.status;

        return {
          ...order.toObject(),
          items: ownItems,
          storeOrders: savedStoreOrder ? [savedStoreOrder] : [],
          subtotal: ownSubtotal,
          deliveryFee: 0,
          total: ownSubtotal,
          status: ownStatus,
          storeStatus: ownStatus,
        };
      })
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      orders: managerOrders,
    });
  } catch (error) {
    console.error("GET ALL ORDERS ERROR:", error);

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
    const managerId = user.id;

  const allowedStatuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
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

    const orderId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      ...(user.role === "admin"
        ? {}
        : { "items.store": managerId }),
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (user.role === "admin") {
      order.status = status;

      order.storeOrders.forEach((storeOrder: IStoreOrder) => {
        storeOrder.status = status;
      });
    } else {
      if (!order.storeOrders.length) {
        const storeTotals = getStoreSubtotals(order.items);

        order.storeOrders = Array.from(storeTotals.entries()).map(
          ([storeId, storeSubtotal]) => ({
            store: new mongoose.Types.ObjectId(storeId),
            status: order.status,
            subtotal: storeSubtotal,
          })
        ) as any;
      }

      const storeOrder = order.storeOrders.find(
        (entry: IStoreOrder) =>
          entry.store.toString() === managerId.toString()
      );

      if (!storeOrder) {
        return res.status(403).json({
          success: false,
          message: "You cannot manage another store's order",
        });
      }

      storeOrder.status = status;

      order.status = getOverallStatus(
        order.storeOrders.map((entry: IStoreOrder) => entry.status)
      );
    }

    // Mark Cash on Delivery payment as paid after successful delivery.
    if (
      order.paymentMethod === "cash_on_delivery" &&
      order.status === "delivered" &&
      order.paymentStatus !== "paid"
    ) {
      order.paymentStatus = "paid";
      order.paidAt = new Date();
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order status updated",
      order,
    });
  } catch (error: any) {
    console.error("UPDATE ORDER STATUS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update order status",
    });
  }
};

export const cancelMyOrder = async (req: Request, res: Response) => {
  const session = await mongoose.startSession();

  try {
    const orderId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    let cancelledOrder: any;

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: orderId,
        customer: res.locals.user.id,
      }).session(session);

      if (!order) {
        throw new Error("Order not found");
      }

      if (order.status !== "pending") {
        throw new Error("Only pending orders can be cancelled");
      }

      if (order.paymentStatus === "paid") {
        throw new Error("Paid orders cannot be cancelled directly");
      }

      for (const item of order.items) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity } },
          { session }
        );
      }

      order.status = "cancelled";

    order.storeOrders.forEach((storeOrder: IStoreOrder) => {
  storeOrder.status = "cancelled";
});

      await order.save({ session });

      cancelledOrder = order;
    });

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order: cancelledOrder,
    });
  } catch (error: any) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to cancel order",
    });
  } finally {
    await session.endSession();
  }
};
