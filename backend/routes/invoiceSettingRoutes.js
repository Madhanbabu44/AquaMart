
import express from "express";

import {
  getInvoiceSettings,
  updateInvoiceSettings,
} from "../controllers/invoiceSettingController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Customer and Admin can view invoice settings
router.get("/", protect, getInvoiceSettings);

// Only Admin can update invoice settings
router.put("/", protect, adminOnly, updateInvoiceSettings);

export default router;
