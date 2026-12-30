
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User, { UserRole } from "../models/user.model";
import { OAuth2Client } from "google-auth-library";
import { randomBytes } from "crypto";
import mongoose from "mongoose";

const createToken = (userId: string, role: UserRole): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing");
  }

  return jwt.sign({ userId, role }, secret, { expiresIn: "7d" });
};

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, profileImage } = req.body;
    

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const allowedRole: UserRole =
      role === "store_manager" ? "store_manager" : "customer";

    const hashedPassword = await bcrypt.hash(password, 12);

 const user = await User.create({
  name: name.trim(),
  email: normalizedEmail,
  password: hashedPassword,
  role: allowedRole,
  profileImage:
    typeof profileImage === "string" ? profileImage.trim() : "",
});
    console.log("Database:", User.db.name);
console.log("Collection:", User.collection.name);
console.log("MongoDB Host:", User.db.host);

    const token = createToken(user._id.toString(), user.role);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage || "",
      },
    });
  } catch (error) {
    console.error("Register error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked",
      });
    }

    const passwordMatched = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatched) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = createToken(user._id.toString(), user.role);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage || "",
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
};

export const getAllStoreManagers = async (_req: Request, res: Response) => {
  try {
    const managers = await User.find({ role: "store_manager" })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      managers,
    });
  } catch (error) {
    console.error("Get store managers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch store managers",
    });
  }
};

export const updateStoreManagerStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const { isBlocked } = req.body;

    if (typeof isBlocked !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "A valid account status is required",
      });
    }

    const manager = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "store_manager",
      },
      { isBlocked },
      { new: true, runValidators: true }
    ).select("-password");

    if (!manager) {
      return res.status(404).json({
        success: false,
        message: "Store manager not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isBlocked
        ? "Store manager account deactivated successfully"
        : "Store manager account activated successfully",
      manager,
    });
  } catch (error) {
    console.error("Update manager status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update manager account status",
    });
  }
};

export const getMyProfile = async (_req: Request, res: Response) => {
  try {
    const user = await User.findById(res.locals.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load profile",
    });
  }
};

export const updateMyProfile = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, profileImage } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required",
      });
    }

    if (name.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name cannot exceed 100 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    if (profileImage !== undefined && typeof profileImage !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid profile image",
      });
    }

    if (typeof profileImage === "string" && profileImage.trim()) {
      try {
        const imageUrl = new URL(profileImage.trim());

        if (
          imageUrl.protocol !== "https:" ||
          imageUrl.hostname !== "res.cloudinary.com"
        ) {
          return res.status(400).json({
            success: false,
            message: "Please upload a valid profile image",
          });
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid profile image URL",
        });
      }
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: res.locals.user.id },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email is already in use",
      });
    }

    const updateFields: {
      name: string;
      email: string;
      profileImage?: string;
    } = {
      name: name.trim(),
      email: normalizedEmail,
    };

    if (profileImage !== undefined) {
      updateFields.profileImage = profileImage.trim();
    }

    const updatedUser = await User.findByIdAndUpdate(
      res.locals.user.id,
      {
        $set: updateFields,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};

// Admin: Assign or update store name for a store manager
export const updateStoreManagerStore = async (
  req: Request,
  res: Response
) => {
  try {
    const { storeName } = req.body;

    if (typeof storeName !== "string" || !storeName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Store name is required",
      });
    }

    const manager = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "store_manager",
      },
      {
        $set: {
          storeName: storeName.trim(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!manager) {
      return res.status(404).json({
        success: false,
        message: "Store manager not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Store name assigned successfully",
      manager,
    });
  } catch (error) {
    console.error("Assign store name error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to assign store name",
    });
  }
};

export const googleLogin = async (req: Request, res: Response) => {
  try {
    const { credential } = req.body;

    if (!credential || typeof credential !== "string") {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      return res.status(500).json({
        success: false,
        message: "Google authentication is not configured",
      });
    }

    const client = new OAuth2Client(clientId);

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid Google account",
      });
    }

    const email = payload.email.toLowerCase();
    const requestedRole =
  req.body.role === "store_manager" ? "store_manager" : "customer";

    let user = await User.findOne({
      $or: [
        { googleId: payload.sub },
        { email },
      ],
    });

    if (user) {
      if (user.isBlocked) {
        return res.status(403).json({
          success: false,
          message: "Your account has been blocked",
        });
      }

      if (user.googleId && user.googleId !== payload.sub) {
        return res.status(409).json({
          success: false,
          message: "This email is linked to another Google account",
        });
      }

      if (!user.googleId) {
        user.googleId = payload.sub;
        await user.save();
      }
    } else {
      const randomPassword = randomBytes(32).toString("hex");
      const hashedPassword = await bcrypt.hash(randomPassword, 12);

      user = await User.create({
        name: payload.name || email.split("@")[0],
        email,
        password: hashedPassword,
        googleId: payload.sub,
        profileImage: payload.picture || "",
        role: requestedRole,
      });
    }

    const token = createToken(user._id.toString(), user.role);

    return res.status(200).json({
      success: true,
      message: "Google authentication successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage || "",
      },
    });
  } catch (error) {
    console.error("Google login error:", error);

    return res.status(401).json({
      success: false,
      message: "Google authentication failed",
    });
  }
};

// Admin: Get all customers and store managers
export const getAllUsers = async (_req: Request, res: Response) => {
  try {
    const users = await User.find({
      role: { $in: ["customer", "store_manager"] },
    })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: users.length,
      users,
    });
  } catch (error) {
    console.error("Get all users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

// Admin: Activate or deactivate a customer or store manager
export const updateUserStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const { isBlocked } = req.body;
    const userId = String(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (typeof isBlocked !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "A valid account status is required",
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: userId,
        role: { $in: ["customer", "store_manager"] },
      },
      { $set: { isBlocked } },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Customer or store manager not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isBlocked
        ? "User account deactivated successfully"
        : "User account activated successfully",
      user,
    });
  } catch (error) {
    console.error("Update user status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update user status",
    });
  }
};