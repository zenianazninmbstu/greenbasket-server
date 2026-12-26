import { Router } from "express";
import {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
} from "../controllers/order.controller";
import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

// Customer routes
router.post(
  "/",
  verifyToken,
  authorizeRoles("customer"),
  createOrder
);

router.get(
  "/my-orders",
  verifyToken,
  authorizeRoles("customer"),
  getMyOrders
);

router.patch(
  "/my-orders/:id/cancel",
  verifyToken,
  authorizeRoles("customer"),
  cancelMyOrder
);

// Store manager and admin routes
router.get(
  "/",
  verifyToken,
  authorizeRoles("store_manager", "admin"),
  getAllOrders
);

router.patch(
  "/:id/status",
  verifyToken,
  authorizeRoles("store_manager", "admin"),
  updateOrderStatus
);

export default router;