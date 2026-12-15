import express from "express";

import {
  createPaymentOrder,
  verifyPayment,
} from "../controllers/paymentController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// All payment routes require customer login
router.use(protect);

// Create Razorpay order
router.post("/create-order", createPaymentOrder);

// Verify payment
router.post("/verify", verifyPayment);

export default router;