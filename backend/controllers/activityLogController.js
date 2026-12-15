import mongoose from "mongoose";
import ActivityLog from "../models/ActivityLog.js";

// GET ALL ACTIVITY LOGS
export const getActivityLogs = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 20)
    );

    const skip = (page - 1) * limit;

    const filter = {};

    // Filter by module
    if (req.query.module) {
      const allowedModules = [
        "product",
        "category",
        "order",
        "inventory",
        "user",
        "system",
      ];

      if (!allowedModules.includes(req.query.module)) {
        return res.status(400).json({
          success: false,
          message: "Invalid activity module.",
        });
      }

      filter.module = req.query.module;
    }

    // Filter by user
    if (req.query.userId) {
      if (!mongoose.isValidObjectId(req.query.userId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid user ID.",
        });
      }

      filter.user = req.query.userId;
    }

    // Date filters
    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};

      if (req.query.startDate) {
        const startDate = new Date(req.query.startDate);

        if (Number.isNaN(startDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date.",
          });
        }

        startDate.setHours(0, 0, 0, 0);
        filter.createdAt.$gte = startDate;
      }

      if (req.query.endDate) {
        const endDate = new Date(req.query.endDate);

        if (Number.isNaN(endDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        endDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = endDate;
      }

      if (
        filter.createdAt.$gte &&
        filter.createdAt.$lte &&
        filter.createdAt.$gte > filter.createdAt.$lte
      ) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be after end date.",
        });
      }
    }

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate("user", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      ActivityLog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Activity logs fetched successfully.",
      data: {
        logs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET SINGLE ACTIVITY LOG
export const getActivityLogById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity log ID.",
      });
    }

    const log = await ActivityLog.findById(req.params.id)
      .populate("user", "name email role");

    if (!log) {
      return res.status(404).json({
        success: false,
        message: "Activity log not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: { log },
    });
  } catch (error) {
    next(error);
  }
};