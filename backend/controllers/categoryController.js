
import Category from "../models/Category.js";
import apiResponse from "../utils/apiResponse.js";
import validator from "validator";
import createActivityLog from "../utils/createActivityLog.js";
import Product from "../models/Product.js";

// ==========================================
// CREATE CATEGORY
// ==========================================
export const createCategory = async (req, res, next) => {
  try {
    const { name, description, image } = req.body;

    if (!name?.trim()) {
      const error = new Error("Category name is required");
      error.statusCode = 400;
      throw error;
    }

    if (
      image &&
      !validator.isURL(image, {
        protocols: ["http", "https"],
        require_protocol: true,
      })
    ) {
      const error = new Error("Invalid category image URL");
      error.statusCode = 400;
      throw error;
    }

    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const category = await Category.create({
      name: name.trim(),
      slug,
      description,
      image,
    });

    // ACTIVITY LOG
    await createActivityLog({
      userId: req.user._id,
      action: "CATEGORY_CREATED",
      description: `Category "${category.name}" was created.`,
      module: "category",
      targetId: category._id,
      targetName: category.name,
      ipAddress: req.ip,
    });

    return apiResponse(
      res,
      201,
      "Category created successfully",
      category
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL CATEGORIES
// ==========================================
export const getCategories = async (req, res, next) => {
  try {
    const filter = {};

    // Public users see only active categories.
    // Admin can use ?all=true to view all.
    if (
      !(req.user?.role === "admin" && req.query.all === "true")
    ) {
      filter.isActive = true;
    }

    const categories = await Category.find(filter)
      .sort({ createdAt: -1 });

    return apiResponse(
      res,
      200,
      "Categories fetched successfully",
      categories
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET SINGLE CATEGORY
// ==========================================
export const getCategoryById = async (req, res, next) => {
  try {
    const category = await Category.findOne({
      _id: req.params.id,
      isActive: true,
    });

    if (!category) {
      const error = new Error("Category not found");
      error.statusCode = 404;
      throw error;
    }

    return apiResponse(
      res,
      200,
      "Category fetched successfully",
      category
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// UPDATE CATEGORY
// ==========================================
export const updateCategory = async (req, res, next) => {
  try {
    const { name, description, image, isActive } = req.body;

    const category = await Category.findById(req.params.id);

    if (!category) {
      const error = new Error("Category not found");
      error.statusCode = 404;
      throw error;
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        const error = new Error("Category name cannot be empty");
        error.statusCode = 400;
        throw error;
      }

      category.name = name.trim();

      category.slug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    }

    if (description !== undefined) {
      category.description = description;
    }

    if (image !== undefined) {
      if (
        image &&
        !validator.isURL(image, {
          protocols: ["http", "https"],
          require_protocol: true,
        })
      ) {
        const error = new Error("Invalid image URL");
        error.statusCode = 400;
        throw error;
      }

      category.image = image;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        const error = new Error("isActive must be boolean");
        error.statusCode = 400;
        throw error;
      }

      category.isActive = isActive;
    }

    await category.save();

    // ACTIVITY LOG
    await createActivityLog({
      userId: req.user._id,
      action: "CATEGORY_UPDATED",
      description: `Category "${category.name}" was updated.`,
      module: "category",
      targetId: category._id,
      targetName: category.name,
      ipAddress: req.ip,
    });

    return apiResponse(
      res,
      200,
      "Category updated successfully",
      category
    );
  } catch (error) {
    next(error);
  }
};

// ==========================================
// DELETE CATEGORY
// ==========================================
export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      const error = new Error("Category not found");
      error.statusCode = 404;
      throw error;
    }

    const productsExist = await Product.exists({
      category: category._id,
    });

    if (productsExist) {
      const error = new Error(
        "Cannot delete category because products are assigned to it"
      );

      error.statusCode = 409;
      throw error;
    }

    // Store details before deleting
    const deletedCategoryId = category._id;
    const deletedCategoryName = category.name;

    await category.deleteOne();

    // ACTIVITY LOG
    await createActivityLog({
      userId: req.user._id,
      action: "CATEGORY_DELETED",
      description: `Category "${deletedCategoryName}" was deleted.`,
      module: "category",
      targetId: deletedCategoryId,
      targetName: deletedCategoryName,
      ipAddress: req.ip,
    });

    return apiResponse(
      res,
      200,
      "Category deleted successfully"
    );
  } catch (error) {
    next(error);
  }
};
