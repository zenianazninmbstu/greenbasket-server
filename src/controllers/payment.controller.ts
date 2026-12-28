
import { Request, Response } from "express";
import mongoose from "mongoose";
import Order, { IOrderItem, OrderStatus } from "../models/order.model";
import Product from "../models/product.model";
import Coupon from "../models/coupon.model";

import stripe from "../config/stripe";
import Stripe from "stripe";

const getStoreSubtotals = (items: IOrderItem[]) => {
  const totals = new Map<string, number>();

  for (const item of items) {
    const storeId = item.store.toString();
    const amount = item.price * item.quantity;

    totals.set(storeId, (totals.get(storeId) || 0) + amount);
  }

  return totals;
};

export const createCheckoutSession = async (
  req: Request,
  res: Response
) => {
  let createdOrderId: mongoose.Types.ObjectId | null = null;

  try {
    const {
      items,
      deliveryAddress,
      phone,
      city,
      postalCode,
      notes,
      couponCode,
    } = req.body;

    const customer = res.locals.user;

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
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

    const session = await mongoose.startSession();

    let createdOrder: any;

    try {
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
            {
              $inc: { stock: -item.quantity },
            },
            {
              new: true,
              session,
            }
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
              paymentMethod: "online",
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
    } finally {
      await session.endSession();
    }

    createdOrderId = createdOrder._id;

    const clientUrl = process.env.CLIENT_URL?.split(",")[0]?.trim();

    if (!clientUrl) {
      throw new Error("CLIENT_URL is missing");
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "bdt",
            product_data: {
              name: "GreenBasket Grocery Order",
              description: `Order ${createdOrder._id}`,
            },
            unit_amount: Math.round(createdOrder.total * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        orderId: createdOrder._id.toString(),
        customerId: customer.id.toString(),
      },
      success_url: `${clientUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/checkout?payment=cancelled`,
    });

    await Order.findByIdAndUpdate(createdOrder._id, {
      stripeSessionId: checkoutSession.id,
    });

    return res.status(201).json({
      success: true,
      message: "Stripe checkout session created",
      url: checkoutSession.url,
      orderId: createdOrder._id,
    });
  } catch (error: any) {
    console.error("STRIPE CHECKOUT ERROR:", error);

    if (createdOrderId) {
      const session = await mongoose.startSession();

      try {
        await session.withTransaction(async () => {
          const order = await Order.findById(createdOrderId).session(session);

          if (order && order.paymentStatus === "pending") {
            for (const item of order.items) {
              await Product.updateOne(
                { _id: item.product },
                { $inc: { stock: item.quantity } },
                { session }
              );
            }

            await Order.deleteOne(
              { _id: createdOrderId },
              { session }
            );
          }
        });
      } catch (rollbackError) {
        console.error("STRIPE ORDER ROLLBACK ERROR:", rollbackError);
      } finally {
        await session.endSession();
      }
    }

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to create payment session",
    });
  }
};


export const handleStripeWebhook = async (
  req: Request,
  res: Response
) => {
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return res.status(400).send("Missing Stripe webhook signature or secret");
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error("STRIPE WEBHOOK SIGNATURE ERROR:", error);
    return res.status(400).send("Invalid webhook signature");
  }

  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;

      if (checkoutSession.payment_status !== "paid") {
        return res.status(200).json({ received: true });
      }

      const orderId = checkoutSession.metadata?.orderId;

      if (!orderId) {
        return res.status(400).send("Order ID missing from metadata");
      }

      const paymentIntentId =
        typeof checkoutSession.payment_intent === "string"
          ? checkoutSession.payment_intent
          : checkoutSession.payment_intent?.id || null;

      await Order.findOneAndUpdate(
        {
          _id: orderId,
          stripeSessionId: checkoutSession.id,
          paymentStatus: "pending",
          status: { $ne: "cancelled" },
        },
        {
          $set: {
            paymentStatus: "paid",
            status: "confirmed",
            stripePaymentIntentId: paymentIntentId,
            paidAt: new Date(),
            "storeOrders.$[].status": "confirmed",
          },
        }
      );
    }

    if (event.type === "checkout.session.expired") {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;
      const orderId = checkoutSession.metadata?.orderId;

      if (orderId) {
        const session = await mongoose.startSession();

        try {
          await session.withTransaction(async () => {
            const order = await Order.findOne({
              _id: orderId,
              stripeSessionId: checkoutSession.id,
              paymentStatus: "pending",
              status: "pending",
            }).session(session);

            if (!order) return;

            for (const item of order.items) {
              await Product.updateOne(
                { _id: item.product },
                { $inc: { stock: item.quantity } },
                { session }
              );
            }

            order.paymentStatus = "failed";
            order.status = "cancelled";

           order.storeOrders.forEach((storeOrder: any) => {
  storeOrder.status = "cancelled";
});

            await order.save({ session });
          });
        } finally {
          await session.endSession();
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("STRIPE WEBHOOK PROCESSING ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed",
    });
  }
};


export const verifyCheckoutSession = async (
  req: Request,
  res: Response
) => {
  try {
    const sessionId = req.query.session_id as string;
    const customer = res.locals.user;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "Checkout session ID is required",
      });
    }

    const checkoutSession =
      await stripe.checkout.sessions.retrieve(sessionId);

    if (
      checkoutSession.metadata?.customerId !==
      customer.id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this payment",
      });
    }

    const order = await Order.findOne({
      _id: checkoutSession.metadata?.orderId,
      stripeSessionId: checkoutSession.id,
      customer: customer.id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      paymentStatus: checkoutSession.payment_status,
      orderStatus: order.status,
      orderId: order._id,
      total: order.total,
    });
  } catch (error) {
    console.error("PAYMENT VERIFICATION ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify payment",
    });
  }
};


