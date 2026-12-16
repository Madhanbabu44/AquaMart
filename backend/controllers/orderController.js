
import mongoose from "mongoose";
import { randomBytes } from "crypto";

import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

import createActivityLog from "../utils/createActivityLog.js";

import {
  notifyAllAdmins,
  createNotification,
} from "../utils/createNotification.js";

// ==========================================
// GENERATE UNIQUE ORDER REFERENCE
// ==========================================
const createOrderReference = () => {
  return `AM-${Date.now()}-${randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
};

// ==========================================
// CUSTOMER: CHECKOUT AND CREATE ORDER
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

  // Validate delivery address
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

  // Validate payment method
  const paymentMethod = req.body.paymentMethod || "Online";

  if (!["Online", "COD"].includes(paymentMethod)) {
    return res.status(400).json({
      success: false,
      message: "Invalid payment method. Choose Online or COD.",
    });
  }

  const userId = req.user._id;
  const updatedProducts = [];
  let createdOrder = null;

  try {
    const cart = await Cart.findOne({
      user: userId,
    }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    let totalAmount = 0;
    const orderItems = [];

    // Validate products and calculate prices from database
    for (const item of cart.items) {
      const product = item.product;

      if (!product || product.status !== "active") {
        throw new Error(
          "One or more products are unavailable."
        );
      }

      if (item.quantity > product.stock) {
        throw new Error(
          `${product.name} has only ${product.stock} ${product.unit} available.`
        );
      }

      const subtotal = product.price * item.quantity;

      totalAmount += subtotal;

      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        unit: product.unit,
        price: product.price,
        quantity: item.quantity,
        subtotal,
      });
    }

    // Reduce stock atomically for each product
    for (const item of cart.items) {
      const product = item.product;

      const updated = await Product.findOneAndUpdate(
        {
          _id: product._id,
          status: "active",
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

      if (!updated) {
        throw new Error(
          `${product.name} is no longer available in the requested quantity.`
        );
      }

      updatedProducts.push({
        productId: product._id,
        quantity: item.quantity,
      });
    }

    // Create order
    createdOrder = await Order.create({
      orderReference: createOrderReference(),
      user: userId,
      items: orderItems,

      deliveryAddress: {
        fullName: address.fullName.trim(),
        phone: address.phone.trim(),
        addressLine: address.addressLine.trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        pincode: address.pincode.trim(),
      },

      totalAmount,

      orderStatus: "Pending",

      paymentMethod,

      // Online and COD both start as Pending.
      // Online becomes Paid only after successful verification.
      // COD becomes Paid after payment is collected on delivery.
      paymentStatus: "Pending",
    });

    // Clear cart only after order creation succeeds
    cart.items = [];
    await cart.save();

    // Notify all admins about the new order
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
    // If order was created but cart clearing failed, remove that order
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

    // Restore stock if checkout failed after stock reduction
    for (const item of updatedProducts) {
      await Product.updateOne(
        {
          _id: item.productId,
        },
        {
          $inc: {
            stock: item.quantity,
          },
        }
      ).catch((stockError) => {
        console.error(
          "Stock restoration failed:",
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

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to place order.",
    });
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
      Order.find({
        user: req.user._id,
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Order.countDocuments({
        user: req.user._id,
      }),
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
      data: {
        order,
      },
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

    // Restore product stock
    try {
      for (const item of order.items) {
        await Product.updateOne(
          {
            _id: item.product,
          },
          {
            $inc: {
              stock: item.quantity,
            },
          }
        );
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

    // Notify customer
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
      data: {
        order,
      },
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

    // Online orders must be paid before processing.
    // COD orders can proceed without advance payment.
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

    // Record admin activity
    await createActivityLog({
      userId: req.user._id,
      action: "ORDER_STATUS_UPDATED",
      description: `Order ${order.orderReference} status changed to ${orderStatus}.`,
      module: "order",
      targetId: order._id,
      targetName: order.orderReference,
      ipAddress: req.ip,
    });

    // Notify customer about order status update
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
      data: {
        order,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const collectCodPayment = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    // Only delivered COD orders with pending payment can be collected.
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

