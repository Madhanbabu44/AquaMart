
import crypto from "crypto";

import razorpay from "../config/razorpay.js";
import Payment from "../models/Payment.js";
import Order from "../models/Order.js";

import { createNotification } from "../utils/createNotification.js";

// ==========================================
// CREATE RAZORPAY ORDER
// ==========================================
export const createPaymentOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required.",
      });
    }

    // Find customer's order
    const order = await Order.findOne({
      _id: orderId,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (order.orderStatus === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be paid.",
      });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(400).json({
        success: false,
        message: "This order is already paid.",
      });
    }

    if (
      !Number.isFinite(order.totalAmount) ||
      order.totalAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order amount.",
      });
    }

    // Reuse existing unpaid Razorpay order when available
    let payment = await Payment.findOne({
      order: order._id,
      user: req.user._id,
      status: { $in: ["created", "pending"] },
    }).sort({ createdAt: -1 });

    if (!payment) {
      // Convert rupees to paise
      const amountInPaise = Math.round(order.totalAmount * 100);

      const razorpayOrder = await razorpay.orders.create({
        amount: amountInPaise,
        currency: "INR",
        receipt: order.orderReference,
        notes: {
          orderId: order._id.toString(),
          customerId: req.user._id.toString(),
        },
      });

      payment = await Payment.create({
        order: order._id,
        user: req.user._id,
        provider: "razorpay",
        razorpayOrderId: razorpayOrder.id,
        amount: amountInPaise,
        currency: "INR",
        status: "created",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Payment order created successfully.",
      data: {
        razorpayOrderId: payment.razorpayOrderId,
        amount: payment.amount,
        currency: payment.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: order._id,
        orderReference: order.orderReference,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// VERIFY RAZORPAY PAYMENT
// ==========================================
export const verifyPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are required.",
      });
    }

    // Find payment belonging to this customer
    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found.",
      });
    }

    const order = await Order.findOne({
      _id: payment.order,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Associated order not found.",
      });
    }

    // Idempotency: do not process an already-paid order again
    if (
      payment.status === "successful" &&
      order.paymentStatus === "Paid"
    ) {
      return res.status(200).json({
        success: true,
        message: "Payment was already verified.",
        data: { order },
      });
    }

    if (order.orderStatus === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be paid.",
      });
    }

    // Generate expected signature
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    // Compare signatures safely
    const expectedBuffer = Buffer.from(
      generatedSignature,
      "hex"
    );

    const receivedBuffer = Buffer.from(
      razorpay_signature,
      "hex"
    );

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(
        expectedBuffer,
        receivedBuffer
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature.",
      });
    }

    // Confirm payment directly with Razorpay
    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      razorpayPayment.order_id !== payment.razorpayOrderId ||
      razorpayPayment.amount !== payment.amount ||
      razorpayPayment.currency !== payment.currency ||
      razorpayPayment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment is not successfully captured.",
      });
    }

    // Update payment record
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.status = "successful";
    payment.paidAt = new Date();

    await payment.save();

    // Update order payment status
    order.paymentStatus = "Paid";
    await order.save();

    // NOTIFICATION: Notify customer about successful payment
    await createNotification({
      userId: order.user,
      title: "Payment Successful",
      message: `Payment for order ${order.orderReference} was successful.`,
      type: "payment",
      link: `/orders/${order._id}`,
    });

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      data: {
        order,
        payment,
      },
    });
  } catch (error) {
    next(error);
  }
};
