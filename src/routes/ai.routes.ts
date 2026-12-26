
import { Router } from "express";
import { chatWithAssistant } from "../controllers/ai.controller";
import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

router.post(
  "/chat",
  verifyToken,
  authorizeRoles("customer"),
  chatWithAssistant
);

export default router;
