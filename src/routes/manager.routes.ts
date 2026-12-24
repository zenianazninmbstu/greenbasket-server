import { Router } from "express";
import { getManagerStats } from "../controllers/manager.controller";
import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

router.get(
  "/stats",
  verifyToken,
  authorizeRoles("store_manager"),
  getManagerStats
);

export default router;