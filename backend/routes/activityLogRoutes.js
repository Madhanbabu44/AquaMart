import express from "express";

import {
  getActivityLogs,
  getActivityLogById,
} from "../controllers/activityLogController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/", getActivityLogs);

router.get("/:id", getActivityLogById);

export default router;