import express from "express";

import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getAdminProducts,
  uploadProductImage,
} from "../controllers/productController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";
import parseProductImage from "../middleware/productImageUpload.js";

const router = express.Router();

// Admin route must be above /:id
router.get("/admin/all", protect, adminOnly, getAdminProducts);

// Public routes
router.get("/", getProducts);
router.get("/:id", getProductById);

// Admin routes
router.post(
  "/upload-image",
  protect,
  adminOnly,
  parseProductImage,
  uploadProductImage
);
router.post("/", protect, adminOnly, createProduct);
router.put("/:id", protect, adminOnly, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;