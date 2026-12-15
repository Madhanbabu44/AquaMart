
import express from "express";
import { getSalesReport } from "../controllers/reportController.js";
import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get(
  "/sales",
  protect,
  adminOnly,
  getSalesReport
);

export default router;
