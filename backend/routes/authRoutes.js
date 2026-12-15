
import express from "express";

import {
  register,
  login,
  logout,
  getMe,
  updateMyProfile,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Authentication
router.post("/register", register);
router.post("/login", login);
router.post("/logout", protect, logout);

// User profile
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMyProfile);

export default router;
