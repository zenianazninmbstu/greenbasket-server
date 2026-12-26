
import { Router } from "express";
import {
  createCheckoutSession,
  verifyCheckoutSession,
} from "../controllers/payment.controller";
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

router.get(
  "/verify-session",
  verifyToken,
  authorizeRoles("customer"),
  verifyCheckoutSession
);

export default router;
