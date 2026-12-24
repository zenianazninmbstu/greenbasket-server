
import { Router } from "express";
import multer from "multer";
import {
  uploadImage,
  uploadProfileImage,
} from "../controllers/upload.controller";
import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype.startsWith("image/")) {
      callback(null, true);
    } else {
      callback(new Error("Only image files are allowed"));
    }
  },
});

// Product image upload
router.post(
  "/",
  verifyToken,
  authorizeRoles("store_manager", "admin"),
  upload.single("image"),
  uploadImage
);

// Profile image upload for all roles
router.post(
  "/profile",
  verifyToken,
  authorizeRoles("customer", "store_manager", "admin"),
  upload.single("image"),
  uploadProfileImage
);

export default router;
