
import { Request, Response } from "express";
import Coupon from "../models/coupon.model";

export const validateCoupon = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { code, subtotal } = req.body;

    if (!code || typeof code !== "string") {
      res.status(400).json({
        success: false,
        message: "Coupon code is required",
      });
      return;
    }

    const amount = Number(subtotal);

    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({
        success: false,
        message: "A valid subtotal is required",
      });
      return;
    }

    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
    });

    if (!coupon) {
      res.status(404).json({
        success: false,
        message: "Invalid coupon code",
      });
      return;
    }

    if (coupon.expiryDate && coupon.expiryDate.getTime() < Date.now()) {
      res.status(400).json({
        success: false,
        message: "This coupon has expired",
      });
      return;
    }

    if (
      coupon.usageLimit !== undefined &&
      coupon.usedCount >= coupon.usageLimit
    ) {
      res.status(400).json({
        success: false,
        message: "Coupon usage limit reached",
      });
      return;
    }

    if (amount < coupon.minPurchase) {
      res.status(400).json({
        success: false,
        message: `Minimum purchase amount is ৳${coupon.minPurchase}`,
      });
      return;
    }

    let discountAmount =
      coupon.discountType === "percentage"
        ? (amount * coupon.discountValue) / 100
        : coupon.discountValue;

    if (coupon.maxDiscount !== undefined) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }

    discountAmount = Math.min(
      Math.round(discountAmount * 100) / 100,
      amount
    );

    res.status(200).json({
      success: true,
      message: "Coupon applied successfully",
      data: {
        code: coupon.code,
        discountAmount,
        subtotal: amount,
        total: Math.max(0, amount - discountAmount),
      },
    });
  } catch (error) {
    console.error("Validate coupon error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to validate coupon",
    });
  }
};

export const createCoupon = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      code,
      discountType,
      discountValue,
      minPurchase,
      maxDiscount,
      usageLimit,
      expiryDate,
    } = req.body;

    if (
      !code ||
      !["percentage", "fixed"].includes(discountType) ||
      !Number.isFinite(Number(discountValue)) ||
      Number(discountValue) <= 0
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide valid coupon details",
      });
      return;
    }

    if (
      discountType === "percentage" &&
      Number(discountValue) > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Percentage discount cannot exceed 100",
      });
      return;
    }

    const coupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      minPurchase: Number(minPurchase) || 0,
      maxDiscount:
        maxDiscount === undefined || maxDiscount === ""
          ? undefined
          : Number(maxDiscount),
      usageLimit:
        usageLimit === undefined || usageLimit === ""
          ? undefined
          : Number(usageLimit),
      expiryDate: expiryDate || undefined,
    });

    res.status(201).json({
      success: true,
      message: "Coupon created successfully",
      data: coupon,
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "This coupon code already exists",
      });
      return;
    }

    console.error("Create coupon error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create coupon",
    });
  }
};

export const getCoupons = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: coupons,
    });
  } catch (error) {
    console.error("Get coupons error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch coupons",
    });
  }
};
