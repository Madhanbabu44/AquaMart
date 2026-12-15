import express from "express";

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
} from "../controllers/wishlistController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// All wishlist routes require login
router.use(protect);

router.get("/", getWishlist);

router.post("/items", addToWishlist);

router.delete("/items/:productId", removeFromWishlist);

router.delete("/", clearWishlist);

export default router;