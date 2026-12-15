import express from "express";

import {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public
router.get("/", getCategories);
// Admin: Include inactive categories
router.get(
  "/admin/all",
  protect,
  adminOnly,
  (req, res, next) => {
    req.query.all = "true";
    getCategories(req, res, next);
  }
);
router.get("/:id", getCategoryById);

// Admin only
router.post("/", protect, adminOnly, createCategory);
router.put("/:id", protect, adminOnly, updateCategory);
router.delete("/:id", protect, adminOnly, deleteCategory);



export default router;