
import { Router } from "express";
import { getAdminStats } from "../controllers/admin.controller";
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

export default router;
