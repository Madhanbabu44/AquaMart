
import express from "express";

import {
  createBatch,
  getBatches,
  getExpiryOverview,
  stockOut,
  adjustStock,
  getLowStockProducts,
} from "../controllers/inventoryController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);

// Batch management
router.post("/batches", createBatch);
router.get("/batches", getBatches);

// Expiry alerts
router.get("/expiry", getExpiryOverview);

// Stock operations
router.post("/stock-in", createBatch);
router.post("/stock-out", stockOut);

// Kept temporarily so old frontend requests get a clear response.
router.post("/adjust", adjustStock);

// Low stock
router.get("/low-stock", getLowStockProducts);

export default router;
