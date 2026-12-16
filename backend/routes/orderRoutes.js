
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
