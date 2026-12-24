import { Router } from "express";
import {
  getAdminStats,
  getAdminTransactions,
} from "../controllers/admin.controller";
import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

router.get(
  "/stats",
  verifyToken,
  authorizeRoles("admin"),
  getAdminStats
);

router.get(
  "/transactions",
  verifyToken,
  authorizeRoles("admin"),
  getAdminTransactions
);

export default router;