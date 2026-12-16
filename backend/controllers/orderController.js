
import mongoose from "mongoose";
import { randomBytes } from "crypto";

import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import InventoryBatch from "../models/InventoryBatch.js";
import InvoiceSetting from "../models/InvoiceSetting.js";
import createActivityLog from "../utils/createActivityLog.js";

import {
  notifyAllAdmins,
  createNotification,
} from "../utils/createNotification.js";

// ==========================================
// HELPERS
// ==========================================

const createOrderReference = () => {
  return `AM-${Date.now()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
};

const getStartOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const roundAmount = (amount) => {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
};

// Unique invoice number using prefix, timestamp and random suffix.
const createInvoiceNumber = (prefix = "AM") => {
  const date = new Date();
  const datePart = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("");

  const randomPart = randomBytes(3)
    .toString("hex")
    .toUpperCase();

  return `${prefix}-${datePart}-${randomPart}`;
};

// Pushes every successful deduction into the shared array.
// This allows rollback even if a later batch allocation fails.
const allocateBatches = async (
  productId,
  quantity,
  allocationLog
) => {
  let remaining = quantity;
  const allocations = [];

  while (remaining > 0) {
    const batch = await InventoryBatch.findOne({
      product: productId,
      remainingQuantity: { $gt: 0 },
      expiryDate: { $gte: getStartOfToday() },
    }).sort({
      expiryDate: 1,
      purchaseDate: 1,
    });

    if (!batch) {
      const error = new Error(
        "Insufficient non-expired stock. Please update inventory."
      );
      error.statusCode = 400;
      throw error;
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
        $inc: {
          remainingQuantity: -takeQuantity,
        },
      },
      {
        new: true,
      }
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

const restoreBatchAllocations = async (allocations) => {
  for (const allocation of allocations) {
    await InventoryBatch.updateOne(
      { _id: allocation.batch },
      {
        $inc: {
          remainingQuantity: allocation.quantity,
        },
      }
    );
  }
};

// Get current invoice settings.
// Create default settings if they do not exist.
const getCurrentInvoiceSettings = async () => {
  let settings = await InvoiceSetting.findOne();

  if (!settings) {
    settings = await InvoiceSetting.create({});
  }

  return settings;
};

// Calculate invoice values on the backend.
// Never trust GST percentage or totals sent by the frontend.
const calculateInvoice = (subtotal, invoiceType, settings) => {
  const taxableAmount = roundAmount(subtotal);

  let gstPercentage = 0;
  let gstAmount = 0;

  if (invoiceType === "GST") {
    if (!settings.isGstEnabled) {
      throw new Error(
        "GST invoices are currently disabled by the administrator."
      );
    }

    gstPercentage = Number(settings.gstPercentage) || 0;

    gstAmount = roundAmount(
      (taxableAmount * gstPercentage) / 100
    );
  }

  const totalAmount = roundAmount(
    taxableAmount + gstAmount
  );

  return {
    invoiceNumber: createInvoiceNumber(
      settings.invoicePrefix || "AM"
    ),
    invoiceType,
    businessName: settings.businessName,
    businessAddress: settings.businessAddress,
    gstin: invoiceType === "GST" ? settings.gstin : "",
    taxableAmount,
    gstPercentage,
    gstAmount,
    totalAmount,
    generatedAt: new Date(),
  };
};

// ==========================================
// CUSTOMER: CHECKOUT
// ==========================================

export const checkout = async (req, res) => {
  const requiredFields = [
    "fullName",
    "phone",
    "addressLine",
    "city",
    "state",
    "pincode",
  ];

  const address = req.body.deliveryAddress;

  if (!address || typeof address !== "object") {
    return res.status(400).json({
      success: false,
      message: "Delivery address is required.",
    });
  }

  for (const field of requiredFields) {
    if (
      typeof address[field] !== "string" ||
      !address[field].trim()
    ) {
      return res.status(400).json({
        success: false,
        message: `${field} is required.`,
      });
    }
  }

  if (!/^\d{10}$/.test(address.phone.trim())) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid 10-digit phone number.",
    });
  }

  if (!/^\d{6}$/.test(address.pincode.trim())) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid 6-digit pincode.",
    });
  }

  const paymentMethod = req.body.paymentMethod || "Online";

  if (!["Online", "COD"].includes(paymentMethod)) {
    return res.status(400).json({
      success: false,
      message: "Invalid payment method. Choose Online or COD.",
    });
  }

  // GST selection from customer.
  // Default WITHOUT_GST keeps compatibility with older frontend versions.
  const invoiceType = req.body.invoiceType || "WITHOUT_GST";

  if (!["GST", "WITHOUT_GST"].includes(invoiceType)) {
    return res.status(400).json({
      success: false,
      message: "Invalid invoice type. Choose GST or WITHOUT_GST.",
    });
  }

  const userId = req.user._id;

  const completedAllocations = [];
  const updatedProducts = [];

  let createdOrder = null;
  let cart = null;

  try {
    cart = await Cart.findOne({
      user: userId,
    }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    // Load admin-controlled invoice settings.
    const invoiceSettings = await getCurrentInvoiceSettings();

    let subtotal = 0;
    const orderItems = [];

    // Validate products and calculate server-side subtotal.
    for (const item of cart.items) {
      const product = item.product;

      if (!product || product.status !== "active") {
        const error = new Error(
          "One or more products are unavailable."
        );
        error.statusCode = 400;
        throw error;
      }

      if (
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        const error = new Error("Invalid product quantity in cart.");
        error.statusCode = 400;
        throw error;
      }

      const itemSubtotal = roundAmount(
        product.price * item.quantity
      );

      subtotal = roundAmount(subtotal + itemSubtotal);

      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        unit: product.unit,
        price: product.price,
        quantity: item.quantity,
        subtotal: itemSubtotal,
        batchAllocations: [],
      });
    }

    // Calculate GST and final amount using backend settings.
    const invoice = calculateInvoice(
      subtotal,
      invoiceType,
      invoiceSettings
    );

    // Allocate stock from earliest-expiring batches first.
    for (let index = 0; index < cart.items.length; index++) {
      const item = cart.items[index];
      const product = item.product;

      const allocations = await allocateBatches(
        product._id,
        item.quantity,
        completedAllocations
      );

      orderItems[index].batchAllocations = allocations;

      // Keep Product.stock synchronized with remaining physical stock.
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: product._id,
          stock: { $gte: item.quantity },
        },
        {
          $inc: {
            stock: -item.quantity,
          },
        },
        {
          new: true,
        }
      );

      if (!updatedProduct) {
        const error = new Error(
          `${product.name} stock is inconsistent. Please contact the administrator.`
        );
        error.statusCode = 400;
        throw error;
      }

      updatedProducts.push({
        productId: product._id,
        quantity: item.quantity,
      });
    }

    createdOrder = await Order.create({
      orderReference: createOrderReference(),
      user: userId,
      items: orderItems,

      deliveryAddress: {
        fullName: address.fullName.trim(),
        phone: address.phone.trim(),
        addressLine: address.addressLine.trim(),
        landmark: address.landmark?.trim() || "",
        city: address.city.trim(),
        state: address.state.trim(),
        pincode: address.pincode.trim(),
      },

      // Final amount includes GST when GST is selected.
      totalAmount: invoice.totalAmount,

      // Save an immutable invoice snapshot inside the order.
      invoice,

      orderStatus: "Pending",
      paymentMethod,
      paymentStatus: "Pending",
    });

    cart.items = [];
    await cart.save();

    await notifyAllAdmins({
      title: "New Order Received",
      message: `A new ${paymentMethod} order ${createdOrder.orderReference} has been placed.`,
      type: "order",
      link: "/admin/orders",
    });

    return res.status(201).json({
      success: true,
      message:
        paymentMethod === "COD"
          ? "Cash on Delivery order placed successfully."
          : "Order created successfully. Complete your online payment.",
      data: {
        order: createdOrder,
      },
    });
  } catch (error) {
    if (createdOrder) {
      await Order.deleteOne({
        _id: createdOrder._id,
      }).catch((deleteError) => {
        console.error(
          "Failed to remove incomplete order:",
          deleteError.message
        );
      });
    }

    // Restore deducted batch quantities.
    try {
      await restoreBatchAllocations(completedAllocations);
    } catch (restoreError) {
      console.error(
        "Batch stock restoration failed:",
        restoreError.message
      );
    }

    // Restore Product.stock for successful product deductions.
    for (const item of updatedProducts) {
      await Product.updateOne(
        { _id: item.productId },
        { $inc: { stock: item.quantity } }
      ).catch((stockError) => {
        console.error(
          "Product stock restoration failed:",
          stockError.message
        );
      });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Please try placing your order again.",
      });
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message || "Unable to place order.",
      });
    }

    return next(error);
  }
};

// ==========================================
// CUSTOMER: GET MY ORDERS
// ==========================================

export const getMyOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Order.countDocuments({ user: req.user._id }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        orders,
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

// ==========================================
// CUSTOMER: GET SINGLE ORDER
// ==========================================

export const getMyOrderById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CUSTOMER: CANCEL ORDER
// ==========================================

export const cancelMyOrder = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
        orderStatus: {
          $in: ["Pending", "Confirmed"],
        },
        paymentStatus: {
          $in: ["Pending", "Failed"],
        },
      },
      {
        $set: {
          orderStatus: "Cancelled",
        },
      },
      {
        new: true,
      }
    );

    if (!order) {
      return res.status(400).json({
        success: false,
        message: "This order cannot be cancelled.",
      });
    }

    try {
      for (const item of order.items) {
        // New orders restore the exact batches used.
        if (item.batchAllocations?.length > 0) {
          for (const allocation of item.batchAllocations) {
            await InventoryBatch.updateOne(
              { _id: allocation.batch },
              {
                $inc: {
                  remainingQuantity: allocation.quantity,
                },
              }
            );
          }
        } else {
          // Compatibility for orders placed before batch management.
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } }
          );
        }

        if (item.batchAllocations?.length > 0) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } }
          );
        }
      }
    } catch (stockError) {
      console.error(
        "Stock restoration failed:",
        stockError.message
      );

      return res.status(500).json({
        success: false,
        message:
          "Order cancelled, but stock restoration needs administrator attention.",
      });
    }

    await createNotification({
      userId: order.user,
      title: "Order Cancelled",
      message: `Your order ${order.orderReference} has been cancelled.`,
      type: "order",
      link: `/orders/${order._id}`,
    });

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: GET ALL ORDERS
// ==========================================

export const getAllOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const skip = (page - 1) * limit;
    const filter = {};

    if (req.query.status) {
      const statuses = [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
      ];

      if (!statuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status.",
        });
      }

      filter.orderStatus = req.query.status;
    }

    if (req.query.paymentMethod) {
      if (!["Online", "COD"].includes(req.query.paymentMethod)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment method.",
        });
      }

      filter.paymentMethod = req.query.paymentMethod;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email phone")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Order.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        orders,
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

// ==========================================
// ADMIN: UPDATE ORDER STATUS
// ==========================================

export const updateOrderStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const allowedTransitions = {
      Pending: ["Confirmed"],
      Confirmed: ["Processing"],
      Processing: ["Shipped"],
      Shipped: ["Delivered"],
      Delivered: [],
      Cancelled: [],
    };

    const { orderStatus } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (
      !Object.prototype.hasOwnProperty.call(
        allowedTransitions,
        orderStatus
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    if (!allowedTransitions[order.orderStatus].includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change ${order.orderStatus} to ${orderStatus}.`,
      });
    }

    if (
      order.paymentMethod === "Online" &&
      orderStatus === "Processing" &&
      order.paymentStatus !== "Paid"
    ) {
      return res.status(400).json({
        success: false,
        message: "Online payment must be completed before processing.",
      });
    }

    order.orderStatus = orderStatus;
    await order.save();

    await createActivityLog({
      userId: req.user._id,
      action: "ORDER_STATUS_UPDATED",
      description: `Order ${order.orderReference} status changed to ${orderStatus}.`,
      module: "order",
      targetId: order._id,
      targetName: order.orderReference,
      ipAddress: req.ip,
    });

    await createNotification({
      userId: order.user,
      title: "Order Status Updated",
      message: `Your order ${order.orderReference} is now ${order.orderStatus}.`,
      type: "shipping",
      link: `/orders/${order._id}`,
    });

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN: COLLECT COD PAYMENT
// ==========================================

export const collectCodPayment = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        paymentMethod: "COD",
        orderStatus: "Delivered",
        paymentStatus: "Pending",
      },
      {
        $set: {
          paymentStatus: "Paid",
        },
      },
      {
        new: true,
      }
    );

    if (!order) {
      return res.status(400).json({
        success: false,
        message:
          "COD payment can only be collected for a delivered order with pending payment.",
      });
    }

    await createActivityLog({
      userId: req.user._id,
      action: "COD_PAYMENT_COLLECTED",
      description: `COD payment for order ${order.orderReference} was marked as received.`,
      module: "order",
      targetId: order._id,
      targetName: order.orderReference,
      ipAddress: req.ip,
    });

    await createNotification({
      userId: order.user,
      title: "COD Payment Received",
      message: `Payment for your order ${order.orderReference} has been received.`,
      type: "payment",
      link: `/orders/${order._id}`,
    });

    return res.status(200).json({
      success: true,
      message: "COD payment marked as received.",
      data: { order },
    });
  } catch (error) {
    next(error);
  }
};

