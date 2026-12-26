
import { Router } from "express";
import { createCheckoutSession } from "../controllers/payment.controller";
import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

router.post(
  "/create-checkout-session",
  verifyToken,
  authorizeRoles("customer"),
  createCheckoutSession
);

export default router;
