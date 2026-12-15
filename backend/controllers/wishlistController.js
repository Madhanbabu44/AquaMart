import mongoose from "mongoose";
import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";

// Get My Wishlist
export const getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({
      user: req.user._id,
    }).populate({
      path: "products",
      match: {
        status: "active",
      },
      populate: {
        path: "category",
        select: "name slug",
      },
    });

    if (!wishlist) {
      return res.status(200).json({
        success: true,
        message: "Wishlist fetched successfully.",
        data: {
          products: [],
        },
      });
    }

    res.status(200).json({
      success: true,
      message: "Wishlist fetched successfully.",
      data: {
        products: wishlist.products,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Add Product to Wishlist
export const addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      status: "active",
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or unavailable.",
      });
    }

    let wishlist = await Wishlist.findOne({
      user: req.user._id,
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user._id,
        products: [productId],
      });
    } else {
      const alreadyExists = wishlist.products.some(
        (id) => id.toString() === productId
      );

      if (alreadyExists) {
        return res.status(200).json({
          success: true,
          message: "Product is already in your wishlist.",
        });
      }

      wishlist.products.push(productId);
      await wishlist.save();
    }

    res.status(201).json({
      success: true,
      message: "Product added to wishlist.",
      data: {
        wishlist,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Remove Product from Wishlist
export const removeFromWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const wishlist = await Wishlist.findOne({
      user: req.user._id,
    });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: "Wishlist not found.",
      });
    }

    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId
    );

    await wishlist.save();

    res.status(200).json({
      success: true,
      message: "Product removed from wishlist.",
      data: {
        wishlist,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Clear Wishlist
export const clearWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({
      user: req.user._id,
    });

    if (!wishlist) {
      return res.status(200).json({
        success: true,
        message: "Wishlist is already empty.",
      });
    }

    wishlist.products = [];
    await wishlist.save();

    res.status(200).json({
      success: true,
      message: "Wishlist cleared successfully.",
    });
  } catch (error) {
    next(error);
  }
};