
import mongoose from "mongoose";
import Product from "../models/Product.js";
import InventoryBatch from "../models/InventoryBatch.js";

const validId = (id) => mongoose.isValidObjectId(id);

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const getExpiryStatus = (expiryDate) => {
  const today = startOfToday();
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);

  if (expiry < today) return "Expired";

  const daysLeft = Math.ceil(
    (expiry.getTime() - today.getTime()) / 86400000
  );

  if (daysLeft <= 3) return "Expiring Soon";

  return "Fresh";
};

// Create a new stock batch
export const createBatch = async (req, res, next) => {
  try {
    const {
      productId,
      batchNumber,
      quantity,
      purchaseDate,
      expiryDate,
    } = req.body;

    if (!validId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (
      typeof batchNumber !== "string" ||
      !batchNumber.trim() ||
      batchNumber.trim().length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid batch number is required.",
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number.",
      });
    }

    const purchase = new Date(purchaseDate);
    const expiry = new Date(expiryDate);

    if (
      !purchaseDate ||
      !expiryDate ||
      Number.isNaN(purchase.getTime()) ||
      Number.isNaN(expiry.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid purchase and expiry dates are required.",
      });
    }

    if (expiry < purchase) {
      return res.status(400).json({
        success: false,
        message: "Expiry date cannot be before purchase date.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const batch = await InventoryBatch.create({
      product: productId,
      batchNumber: batchNumber.trim(),
      quantity,
      remainingQuantity: quantity,
      purchaseDate: purchase,
      expiryDate: expiry,
    });

    try {
      await Product.updateOne(
        { _id: productId },
        { $inc: { stock: quantity } }
      );
    } catch (error) {
      await InventoryBatch.deleteOne({ _id: batch._id });
      throw error;
    }

    const updatedProduct = await Product.findById(productId);

    return res.status(201).json({
      success: true,
      message: "Inventory batch added successfully.",
      data: {
        batch,
        product: updatedProduct,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This batch number already exists for this product.",
      });
    }

    next(error);
  }
};

// Get batches for a product, or all batches
export const getBatches = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.productId) {
      if (!validId(req.query.productId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID.",
        });
      }

      filter.product = req.query.productId;
    }

    const batches = await InventoryBatch.find(filter)
      .populate("product", "name image unit")
      .sort({ expiryDate: 1, purchaseDate: 1 });

    const result = batches.map((batch) => ({
      ...batch.toObject(),
      expiryStatus: getExpiryStatus(batch.expiryDate),
    }));

    return res.status(200).json({
      success: true,
      message: "Inventory batches fetched successfully.",
      data: { batches: result },
    });
  } catch (error) {
    next(error);
  }
};

// Expiry overview
export const getExpiryOverview = async (req, res, next) => {
  try {
    const batches = await InventoryBatch.find({
      remainingQuantity: { $gt: 0 },
    })
      .populate("product", "name image unit")
      .sort({ expiryDate: 1 });

    const result = batches.map((batch) => ({
      ...batch.toObject(),
      expiryStatus: getExpiryStatus(batch.expiryDate),
    }));

    const expired = result.filter(
      (batch) => batch.expiryStatus === "Expired"
    );

    const expiringSoon = result.filter(
      (batch) => batch.expiryStatus === "Expiring Soon"
    );

    const fresh = result.filter(
      (batch) => batch.expiryStatus === "Fresh"
    );

    return res.status(200).json({
      success: true,
      message: "Expiry overview fetched successfully.",
      data: {
        summary: {
          expiredBatches: expired.length,
          expiringSoonBatches: expiringSoon.length,
          freshBatches: fresh.length,
          expiredUnits: expired.reduce(
            (sum, batch) => sum + batch.remainingQuantity,
            0
          ),
          expiringSoonUnits: expiringSoon.reduce(
            (sum, batch) => sum + batch.remainingQuantity,
            0
          ),
        },
        expired,
        expiringSoon,
        fresh,
      },
    });
  } catch (error) {
    next(error);
  }
};

// FEFO stock allocation helper

const deductFromBatches = async (
  productId,
  quantity,
  allocationLog = []
) => {
  let remaining = quantity;
  const allocations = [];

  while (remaining > 0) {
    const batch = await InventoryBatch.findOne({
      product: productId,
      remainingQuantity: { $gt: 0 },
      expiryDate: { $gte: startOfToday() },
    }).sort({ expiryDate: 1, purchaseDate: 1 });

    if (!batch) {
      throw new Error(
        "Insufficient non-expired batch stock for this product."
      );
    }

    const takeQuantity = Math.min(
      remaining,
      batch.remainingQuantity
    );

    const updatedBatch = await InventoryBatch.findOneAndUpdate(
      {
        _id: batch._id,
        remainingQuantity: { $gte: takeQuantity },
      },
      {
        $inc: { remainingQuantity: -takeQuantity },
      },
      { new: true }
    );

    if (!updatedBatch) {
      continue;
    }

    const allocation = {
      batch: batch._id,
      batchNumber: batch.batchNumber,
      quantity: takeQuantity,
      expiryDate: batch.expiryDate,
    };

    allocations.push(allocation);
    allocationLog.push(allocation);

    remaining -= takeQuantity;
  }

  return allocations;
};


// Admin stock-out using earliest expiry first
export const stockOut = async (req, res, next) => {
  const completedAllocations = [];

  try {
    const { productId, quantity } = req.body;

    if (!validId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

   const allocations = await deductFromBatches(
  productId,
  quantity,
  completedAllocations
);

    const updatedProduct = await Product.findOneAndUpdate(
      {
        _id: productId,
        stock: { $gte: quantity },
      },
      {
        $inc: { stock: -quantity },
      },
      { new: true }
    );

    if (!updatedProduct) {
      throw new Error("Product stock is insufficient. Please refresh.");
    }

    return res.status(200).json({
      success: true,
      message: "Stock removed successfully using FEFO.",
      data: {
        product: updatedProduct,
        allocations,
      },
    });
  } catch (error) {
    for (const allocation of completedAllocations) {
      await InventoryBatch.updateOne(
        { _id: allocation.batch },
        { $inc: { remainingQuantity: allocation.quantity } }
      );
    }

    next(error);
  }
};

// Stock-in must include batch details
export const stockIn = createBatch;

// Manual adjustment is disabled to protect batch accuracy
export const adjustStock = async (req, res) => {
  return res.status(400).json({
    success: false,
    message:
      "Manual stock adjustment is disabled. Add a new batch with its expiry date instead.",
  });
};

// Low stock products
export const getLowStockProducts = async (req, res, next) => {
  try {
    const parsedThreshold = Number.parseInt(
      req.query.threshold,
      10
    );

    const threshold = Number.isNaN(parsedThreshold)
      ? 5
      : parsedThreshold;

    if (threshold < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid stock threshold.",
      });
    }

    const products = await Product.find({
      status: "active",
      stock: { $lte: threshold },
    })
      .populate("category", "name")
      .sort({ stock: 1, name: 1 });

    return res.status(200).json({
      success: true,
      message: "Low stock products fetched successfully.",
      data: {
        threshold,
        totalProducts: products.length,
        products,
      },
    });
  } catch (error) {
    next(error);
  }
};
