
import { Router } from "express";
import {
  createReview,
  getProductReviews,
  updateReview,
  deleteReview,
} from "../controllers/review.controller";
import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

router.get("/product/:productId", getProductReviews);

router.post(
  "/product/:productId",
  verifyToken,
  authorizeRoles("customer"),
  createReview
);

router.patch(
  "/:reviewId",
  verifyToken,
  authorizeRoles("customer"),
  updateReview
);

router.delete(
  "/:reviewId",
  verifyToken,
  authorizeRoles("customer"),
  deleteReview
);

export default router;
