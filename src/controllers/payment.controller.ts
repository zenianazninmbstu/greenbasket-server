
import { Request, Response } from "express";
import mongoose from "mongoose";
import Order, { IOrderItem, OrderStatus } from "../models/order.model";
import Product from "../models/product.model";
import stripe from "../config/stripe";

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
        const total = subtotal + deliveryFee;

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
