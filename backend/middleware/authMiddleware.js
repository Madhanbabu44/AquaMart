import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Verify JWT Authentication
export const protect = async (req, res, next) => {
  try {
    let token = req.cookies?.aquamart_token;

    // Support Bearer token for API testing
    if (
      !token &&
      req.headers.authorization?.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      const error = new Error("Not authorized. Please login.");
      error.statusCode = 401;
      throw error;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      const error = new Error("User not found or inactive");
      error.statusCode = 401;
      throw error;
    }

    req.user = user;

    next();

  } catch (error) {
    if (error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError") {
      error.statusCode = 401;
      error.message = "Invalid or expired token";
    }

    next(error);
  }
};

// Admin Authorization
export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }

  const error = new Error("Access denied. Admin only.");
  error.statusCode = 403;

  next(error);
};