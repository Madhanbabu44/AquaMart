import User from "../models/User.js";
import bcrypt from "bcryptjs";

import generateToken from "../utils/generateToken.js";
import apiResponse from "../utils/apiResponse.js";
import { cookieOptions } from "../utils/cookieOptions.js";

// REGISTER
export const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      const error = new Error("All required fields must be provided");
      error.statusCode = 400;
      throw error;
    }

    if (password.length < 8) {
      const error = new Error(
        "Password must contain at least 8 characters"
      );
      error.statusCode = 400;
      throw error;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const cleanPhone = phone == null ? "" : String(phone).trim();

    if (cleanPhone && !/^[0-9]{10}$/.test(cleanPhone)) {
      const error = new Error("Enter a valid 10-digit phone number");
      error.statusCode = 400;
      throw error;
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      const error = new Error("Email already registered");
      error.statusCode = 409;
      throw error;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: cleanPhone,
      role: "customer",
    });

    const token = generateToken(user._id);

    res.cookie("aquamart_token", token, cookieOptions);

    return apiResponse(res, 201, "Registration successful", {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      role: user.role,
    });

  } catch (error) {
    next(error);
  }
};

// LOGIN
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      const error = new Error("Email and password are required");
      error.statusCode = 400;
      throw error;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user) {
      const error = new Error("Invalid email or password");
      error.statusCode = 401;
      throw error;
    }

    if (!user.isActive) {
      const error = new Error("Your account is inactive");
      error.statusCode = 403;
      throw error;
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      const error = new Error("Invalid email or password");
      error.statusCode = 401;
      throw error;
    }

    const token = generateToken(user._id);

    res.cookie("aquamart_token", token, cookieOptions);

    return apiResponse(res, 200, "Login successful", {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      role: user.role,
    });

  } catch (error) {
    next(error);
  }
};

// LOGOUT
export const logout = (req, res) => {
  res.clearCookie("aquamart_token", {
    ...cookieOptions,
    maxAge: undefined,
  });

  return apiResponse(res, 200, "Logout successful");
};

// GET CURRENT USER
export const getMe = async (req, res, next) => {
  try {
    return apiResponse(res, 200, "User details fetched", {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone || "",
      role: req.user.role,
    });
  } catch (error) {
    next(error);
  }
};
// Update My Profile
export const updateMyProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;

    // Validate name
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name is required.",
      });
    }

    if (name.trim().length < 2 || name.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: "Name must contain 2 to 50 characters.",
      });
    }

    // Validate phone
    const cleanPhone = phone == null ? "" : String(phone).trim();

    if (cleanPhone && !/^[0-9]{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit phone number.",
      });
    }

    // Update only allowed fields
    const user = await req.user.constructor.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          name: name.trim(),
          phone: cleanPhone,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};