
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/user.model";

interface TokenPayload {
  userId: string;
  role: string;
}

export const verifyToken = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = _req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is missing");
    }

    const decoded = jwt.verify(token, secret) as TokenPayload;

    const user = await User.findById(decoded.userId);

    if (!user || user.isBlocked) {
      return res.status(401).json({
        success: false,
        message: "Invalid or blocked account",
      });
    }

    res.locals.user = {
      id: user._id.toString(),
      role: user.role,
      email: user.email,
    };

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export const authorizeRoles = (...roles: string[]) => {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (!res.locals.user || !roles.includes(res.locals.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    next();
  };
};
