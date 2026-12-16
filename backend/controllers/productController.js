
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import InventoryBatch from "../models/InventoryBatch.js";
import InventoryTransaction from "../models/InventoryTransaction.js";

import apiResponse from "../utils/apiResponse.js";
import validator from "validator";
import createActivityLog from "../utils/createActivityLog.js";
import cloudinary from "../config/cloudinary.js";

export const uploadProductImage = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Select an image to upload.");
      error.statusCode = 400;
      throw error;
    }

    const {
      CLOUDINARY_CLOUD_NAME,
      CLOUDINARY_API_KEY,
      CLOUDINARY_API_SECRET,
    } = process.env;

    if (
      !CLOUDINARY_CLOUD_NAME ||
      !CLOUDINARY_API_KEY ||
      !CLOUDINARY_API_SECRET
    ) {
      const error = new Error("Image storage is not configured.");
      error.statusCode = 503;
      throw error;
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "aquamart/products",
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
        },
        (error, uploadedImage) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(uploadedImage);
        }
      );

      stream.end(req.file.buffer);
    });

    return apiResponse(res, 201, "Product image uploaded successfully", {
      image: result.secure_url,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// VALIDATE MONGODB ID
// ==========================================
const validateId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// ==========================================
// VALIDATE IMAGE URL
// ==========================================
const validateImage = (image) => {
  return validator.isURL(image, {
    protocols: ["http", "https"],
    require_protocol: true,
  });
};

// ==========================================
// CREATE PRODUCT
// ==========================================
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      image,
      price,
      unit,
      stock,
      status,
    } = req.body;

    if (
      !name?.trim() ||
      !description?.trim() ||
      !category ||
      !image ||
      price === undefined ||
      stock === undefined
    ) {
      const error = new Error(
        "All required fields must be provided"
      );
      error.statusCode = 400;
      throw error;
    }

    if (!validateId(category)) {
      const error = new Error("Invalid category ID");
      error.statusCode = 400;
      throw error;
    }

    if (!validateImage(image)) {
      const error = new Error("Invalid product image URL");
      error.statusCode = 400;
      throw error;
    }

    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      const error = new Error(
        "Price must be a non-negative number"
      );
      error.statusCode = 400;
      throw error;
    }

    if (
      typeof stock !== "number" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      const error = new Error(
        "Stock must be a non-negative integer"
      );
      error.statusCode = 400;
      throw error;
    }

    const existingCategory = await Category.findOne({
      _id: category,
      isActive: true,
    });

    if (!existingCategory) {
      const error = new Error("Active category not found");
      error.statusCode = 404;
      throw error;
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      category,
      image,
      price,
      unit: unit || "kg",
      stock,
      status: status || "active",
    });

    if (stock > 0) {
      const now = new Date();
      const defaultExpiry = new Date(now);
      defaultExpiry.setDate(defaultExpiry.getDate() + 7);

      await InventoryBatch.create({
        product: product._id,
        batchNumber: `INIT-${Date.now()}`,
        quantity: stock,
        remainingQuantity: stock,
        purchaseDate: now,
        expiryDate: defaultExpiry,
      });

      await InventoryTransaction.create({
        product: product._id,
        type: "IN",
        quantity: stock,
        previousStock: 0,
        newStock: stock,
        reason: "Initial product stock",
        performedBy: req.user._id,
      });
    }

    // ACTIVITY LOG
    await createActivityLog({
      userId: req.user._id,
      action: "PRODUCT_CREATED",
      description: `Product "${product.name}" was created.`,
      module: "product",
      targetId: product._id,
      targetName: product.name,
      ipAddress: req.ip,
    });

    return apiResponse(
      res,
      201,
      "Product created successfully",
      product
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL PRODUCTS
// ==========================================
export const getProducts = async (req, res, next) => {
  try {
    const {
      search = "",
      category,
      sort = "newest",
      page = 1,
      limit = 10,
      minPrice,
      maxPrice,
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      const error = new Error("Invalid pagination values");
      error.statusCode = 400;
      throw error;
    }

    const filter = {
      status: "active",
    };

    // SEARCH
    if (search.trim()) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        {
          name: {
            $regex: escapedSearch,
            $options: "i",
          },
        },
        {
          description: {
            $regex: escapedSearch,
            $options: "i",
          },
        },
      ];
    }

    // CATEGORY FILTER
    if (category) {
      if (!validateId(category)) {
        const error = new Error("Invalid category ID");
        error.statusCode = 400;
        throw error;
      }

      filter.category = category;
    }

    // PRICE FILTER
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) {
        filter.price.$gte = Number(minPrice);
      }

      if (maxPrice !== undefined) {
        filter.price.$lte = Number(maxPrice);
      }

      const values = [
        filter.price.$gte,
        filter.price.$lte,
      ].filter((value) => value !== undefined);

      if (
        values.some(
          (value) => !Number.isFinite(value) || value < 0
        )
      ) {
        const error = new Error("Invalid price filter");
        error.statusCode = 400;
        throw error;
      }

      if (
        filter.price.$gte !== undefined &&
        filter.price.$lte !== undefined &&
        filter.price.$gte > filter.price.$lte
      ) {
        const error = new Error(
          "Minimum price cannot exceed maximum price"
        );
        error.statusCode = 400;
        throw error;
      }
    }

    // SORTING
    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_low: { price: 1 },
      price_high: { price: -1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 },
    };

    if (!sortOptions[sort]) {
      const error = new Error("Invalid sorting option");
      error.statusCode = 400;
      throw error;
    }

    const skip = (pageNumber - 1) * limitNumber;

    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .populate("category", "name slug")
        .sort(sortOptions[sort])
        .skip(skip)
        .limit(limitNumber),

      Product.countDocuments(filter),
    ]);

    return apiResponse(
      res,
      200,
      "Products fetched successfully",
      {
        products,
        pagination: {
          currentPage: pageNumber,
          limit: limitNumber,
          totalProducts,
          totalPages: Math.ceil(
            totalProducts / limitNumber
          ),
          hasNextPage:
            skip + products.length < totalProducts,
          hasPrevPage: pageNumber > 1,
        },
      }
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: GET ALL PRODUCTS INCLUDING INACTIVE
// ==========================================
export const getAdminProducts = async (req, res, next) => {
  try {
    const products = await Product.find()
      .populate("category", "name slug")
      .sort({ createdAt: -1 });

    return apiResponse(
      res,
      200,
      "Admin products fetched successfully",
      products
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET SINGLE PRODUCT
// ==========================================
export const getProductById = async (req, res, next) => {
  try {
    if (!validateId(req.params.id)) {
      const error = new Error("Invalid product ID");
      error.statusCode = 400;
      throw error;
    }

    const product = await Product.findOne({
      _id: req.params.id,
      status: "active",
    }).populate("category", "name slug");

    if (!product) {
      const error = new Error("Product not found");
      error.statusCode = 404;
      throw error;
    }

    return apiResponse(
      res,
      200,
      "Product fetched successfully",
      product
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// UPDATE PRODUCT
// ==========================================
export const updateProduct = async (req, res, next) => {
  try {
    if (!validateId(req.params.id)) {
      const error = new Error("Invalid product ID");
      error.statusCode = 400;
      throw error;
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      const error = new Error("Product not found");
      error.statusCode = 404;
      throw error;
    }

    const allowedFields = [
      "name",
      "description",
      "category",
      "image",
      "price",
      "unit",
      "stock",
      "status",
    ];

    for (const field of Object.keys(req.body)) {
      if (!allowedFields.includes(field)) {
        const error = new Error(
          `Field '${field}' cannot be updated`
        );
        error.statusCode = 400;
        throw error;
      }
    }

    const {
      name,
      description,
      category,
      image,
      price,
      unit,
      stock,
      status,
    } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        const error = new Error(
          "Product name cannot be empty"
        );
        error.statusCode = 400;
        throw error;
      }

      product.name = name.trim();
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        !description.trim()
      ) {
        const error = new Error("Description cannot be empty");
        error.statusCode = 400;
        throw error;
      }

      product.description = description.trim();
    }

    if (category !== undefined) {
      if (!validateId(category)) {
        const error = new Error("Invalid category ID");
        error.statusCode = 400;
        throw error;
      }

      const existingCategory = await Category.findOne({
        _id: category,
        isActive: true,
      });

      if (!existingCategory) {
        const error = new Error("Active category not found");
        error.statusCode = 404;
        throw error;
      }

      product.category = category;
    }

    if (image !== undefined) {
      if (
        typeof image !== "string" ||
        !validateImage(image)
      ) {
        const error = new Error("Invalid product image URL");
        error.statusCode = 400;
        throw error;
      }

      product.image = image;
    }

    if (price !== undefined) {
      if (
        typeof price !== "number" ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        const error = new Error("Invalid product price");
        error.statusCode = 400;
        throw error;
      }

      product.price = price;
    }

    let stockDelta = 0;
    const previousStock = product.stock;

    if (stock !== undefined) {
      if (
        typeof stock !== "number" ||
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        const error = new Error("Invalid stock quantity");
        error.statusCode = 400;
        throw error;
      }

      stockDelta = stock - previousStock;
      product.stock = stock;
    }

    if (unit !== undefined) {
      if (!["kg", "gram", "piece"].includes(unit)) {
        const error = new Error("Invalid product unit");
        error.statusCode = 400;
        throw error;
      }

      product.unit = unit;
    }

    if (status !== undefined) {
      if (!["active", "inactive"].includes(status)) {
        const error = new Error("Invalid product status");
        error.statusCode = 400;
        throw error;
      }

      product.status = status;
    }

    await product.save();

    if (stockDelta > 0) {
      const now = new Date();
      const defaultExpiry = new Date(now);
      defaultExpiry.setDate(defaultExpiry.getDate() + 7);

      await InventoryBatch.create({
        product: product._id,
        batchNumber: `ADJ-${Date.now()}`,
        quantity: stockDelta,
        remainingQuantity: stockDelta,
        purchaseDate: now,
        expiryDate: defaultExpiry,
      });

      await InventoryTransaction.create({
        product: product._id,
        type: "IN",
        quantity: stockDelta,
        previousStock,
        newStock: product.stock,
        reason: "Product stock increased via product update",
        performedBy: req.user._id,
      });
    } else if (stockDelta < 0) {
      let toDeduct = Math.abs(stockDelta);
      const batches = await InventoryBatch.find({
        product: product._id,
        remainingQuantity: { $gt: 0 },
      }).sort({ expiryDate: 1, purchaseDate: 1 });

      for (const batch of batches) {
        if (toDeduct <= 0) break;
        const take = Math.min(toDeduct, batch.remainingQuantity);
        batch.remainingQuantity -= take;
        await batch.save();
        toDeduct -= take;
      }

      await InventoryTransaction.create({
        product: product._id,
        type: "ADJUSTMENT",
        quantity: Math.abs(stockDelta),
        previousStock,
        newStock: product.stock,
        reason: "Product stock decreased via product update",
        performedBy: req.user._id,
      });
    }

    // ACTIVITY LOG
    await createActivityLog({
      userId: req.user._id,
      action: "PRODUCT_UPDATED",
      description: `Product "${product.name}" was updated.`,
      module: "product",
      targetId: product._id,
      targetName: product.name,
      ipAddress: req.ip,
    });

    return apiResponse(
      res,
      200,
      "Product updated successfully",
      product
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// DELETE PRODUCT
// ==========================================
export const deleteProduct = async (req, res, next) => {
  try {
    if (!validateId(req.params.id)) {
      const error = new Error("Invalid product ID");
      error.statusCode = 400;
      throw error;
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      const error = new Error("Product not found");
      error.statusCode = 404;
      throw error;
    }

    // Prevent hard deletion if product exists in order history
    const isOrdered = await Order.exists({
      "items.product": product._id,
    });

    const deletedProductId = product._id;
    const deletedProductName = product.name;

    if (isOrdered) {
      // Deactivate instead of hard delete
      product.status = "inactive";
      await product.save();

    if (stockDelta > 0) {
      const now = new Date();
      const defaultExpiry = new Date(now);
      defaultExpiry.setDate(defaultExpiry.getDate() + 7);

      await InventoryBatch.create({
        product: product._id,
        batchNumber: `ADJ-${Date.now()}`,
        quantity: stockDelta,
        remainingQuantity: stockDelta,
        purchaseDate: now,
        expiryDate: defaultExpiry,
      });

      await InventoryTransaction.create({
        product: product._id,
        type: "IN",
        quantity: stockDelta,
        previousStock,
        newStock: product.stock,
        reason: "Product stock increased via product update",
        performedBy: req.user._id,
      });
    } else if (stockDelta < 0) {
      let toDeduct = Math.abs(stockDelta);
      const batches = await InventoryBatch.find({
        product: product._id,
        remainingQuantity: { $gt: 0 },
      }).sort({ expiryDate: 1, purchaseDate: 1 });

      for (const batch of batches) {
        if (toDeduct <= 0) break;
        const take = Math.min(toDeduct, batch.remainingQuantity);
        batch.remainingQuantity -= take;
        await batch.save();
        toDeduct -= take;
      }

      await InventoryTransaction.create({
        product: product._id,
        type: "ADJUSTMENT",
        quantity: Math.abs(stockDelta),
        previousStock,
        newStock: product.stock,
        reason: "Product stock decreased via product update",
        performedBy: req.user._id,
      });
    }

      // ACTIVITY LOG
      await createActivityLog({
        userId: req.user._id,
        action: "PRODUCT_DEACTIVATED",
        description: `Product "${deletedProductName}" was deactivated because it has order history.`,
        module: "product",
        targetId: deletedProductId,
        targetName: deletedProductName,
        ipAddress: req.ip,
      });

      return apiResponse(
        res,
        200,
        "Product deactivated because it has order history",
        product
      );
    }

    await product.deleteOne();

    // ACTIVITY LOG
    await createActivityLog({
      userId: req.user._id,
      action: "PRODUCT_DELETED",
      description: `Product "${deletedProductName}" was deleted.`,
      module: "product",
      targetId: deletedProductId,
      targetName: deletedProductName,
      ipAddress: req.ip,
    });

    return apiResponse(
      res,
      200,
      "Product deleted successfully"
    );
  } catch (error) {
    next(error);
  }
};
