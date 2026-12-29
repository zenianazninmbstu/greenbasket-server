
import { Router } from "express";
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getMyStoreProducts,
  getAdminProducts
} from "../controllers/product.controller";
import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

router.get("/", getProducts);
router.get(
  "/my-store",
  verifyToken,
  authorizeRoles("store_manager"),
  getMyStoreProducts
);

router.get(
  "/admin/all",
  verifyToken,
  authorizeRoles("admin"),
  getAdminProducts
);
router.get("/:id", getProductById);

router.post(
  "/",
  verifyToken,
  authorizeRoles("store_manager", "admin"),
  createProduct
);

router.patch(
  "/:id",
  verifyToken,
  authorizeRoles("store_manager", "admin"),
  updateProduct
);

router.delete(
  "/:id",
  verifyToken,
  authorizeRoles("store_manager", "admin"),
  deleteProduct
);

export default router;

