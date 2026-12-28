
import { Router } from "express";
import {
  createCoupon,
  getCoupons,
  validateCoupon,
} from "../controllers/coupon.controller";
import { verifyToken, authorizeRoles } from "../middleware/auth.middleware";

const router = Router();

// Customer: Validate coupon
router.post("/validate", verifyToken, authorizeRoles("customer"), validateCoupon);

// Admin: Create coupon
router.post("/", verifyToken, authorizeRoles("admin"), createCoupon);

// Admin: Get all coupons
router.get("/", verifyToken, authorizeRoles("admin"), getCoupons);

export default router;
