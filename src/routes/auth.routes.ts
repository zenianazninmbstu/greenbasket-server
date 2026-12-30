
import { Router } from "express";
import {
  register,
  login,
  googleLogin,
  getAllStoreManagers,
  updateStoreManagerStatus,
  updateStoreManagerStore,
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  updateUserStatus,
} from "../controllers/auth.controller";

import {
  verifyToken,
  authorizeRoles,
} from "../middleware/auth.middleware";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/google", googleLogin);

router.get("/me", verifyToken, getMyProfile);

router.patch("/me", verifyToken, updateMyProfile);

router.get(
  "/admin-check",
  verifyToken,
  authorizeRoles("admin"),
  (req, res) => {
    res.json({
      success: true,
      message: "Admin access granted",
    });
  }
);

// Admin: Get all customers and store managers
router.get(
  "/admin/users",
  verifyToken,
  authorizeRoles("admin"),
  getAllUsers
);

// Admin: Activate or deactivate a customer or store manager
router.patch(
  "/admin/users/:id/status",
  verifyToken,
  authorizeRoles("admin"),
  updateUserStatus
);

// Admin: Get all store managers
router.get(
  "/admin/store-managers",
  verifyToken,
  authorizeRoles("admin"),
  getAllStoreManagers
);

// Admin: Activate or deactivate a store manager
router.patch(
  "/admin/store-managers/:id/status",
  verifyToken,
  authorizeRoles("admin"),
  updateStoreManagerStatus
);

// Admin: Assign or update store name
router.patch(
  "/admin/store-managers/:id/store",
  verifyToken,
  authorizeRoles("admin"),
  updateStoreManagerStore
);

// Admin: View own profile
router.get(
  "/admin/profile",
  verifyToken,
  authorizeRoles("admin"),
  getMyProfile
);

// Admin: Update own profile
router.patch(
  "/admin/profile",
  verifyToken,
  authorizeRoles("admin"),
  updateMyProfile
);

export default router;
