
import express from "express";

import {
  checkout,
  getMyOrders,
  getMyOrderById,
  cancelMyOrder,
  getAllOrders,
  updateOrderStatus,
  collectCodPayment,
} from "../controllers/orderController.js";

import { downloadInvoice } from "../controllers/invoiceController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Customer routes
router.post("/checkout", protect, checkout);
router.get("/my-orders", protect, getMyOrders);
router.get("/my-orders/:id", protect, getMyOrderById);
router.patch("/my-orders/:id/cancel", protect, cancelMyOrder);

// Invoice download - Customer or Admin
router.get("/my-orders/:id/invoice", protect, downloadInvoice);

// Admin routes
router.get("/admin/all", protect, adminOnly, getAllOrders);

router.patch(
  "/admin/:id/status",
  protect,
  adminOnly,
  updateOrderStatus
);

router.patch(
  "/admin/:id/collect-cod",
  protect,
  adminOnly,
  collectCodPayment
);

export default router;
