
import { Router } from "express";
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../controllers/wishlist.controller";
import { verifyToken, authorizeRoles } from "../middleware/auth.middleware";

const router = Router();

router.use(verifyToken, authorizeRoles("customer"));

router.get("/", getWishlist);
router.post("/:productId", addToWishlist);
router.delete("/:productId", removeFromWishlist);

export default router;
