
import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true },
    image: { type: String, default: "" },
    unit: {
      type: String,
      enum: ["kg", "gram", "piece"],
      default: "kg",
    },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },

    // Exact inventory batches used for this order
    batchAllocations: [
      {
        batch: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "InventoryBatch",
          required: true,
        },
        batchNumber: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        expiryDate: { type: Date, required: true },
      },
    ],
  },
  { _id: true }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      trim: true,
    },

    invoiceType: {
      type: String,
      enum: ["GST", "WITHOUT_GST"],
      required: true,
    },

    businessName: {
      type: String,
      default: "AquaMart Seafood Store",
    },

    businessAddress: {
      type: String,
      default: "Chennai, Tamil Nadu, India",
    },

    gstin: {
      type: String,
      default: "",
    },

    // GST seller and customer location snapshot
    sellerState: {
      type: String,
      default: "",
    },

    placeOfSupply: {
      type: String,
      default: "",
    },

    // GST tax type
    taxType: {
      type: String,
      enum: ["CGST_SGST", "IGST", "NONE"],
      default: "NONE",
    },

    taxableAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    gstPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    gstAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // CGST breakdown
    cgstPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    cgstAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // SGST breakdown
    sgstPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    sgstAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // IGST breakdown
    igstPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    igstAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderReference: {
      type: String,
      required: true,
      unique: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: {
      type: [orderItemSchema],
      required: true,
    },

    deliveryAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      addressLine: { type: String, required: true },
      landmark: { type: String, default: "" },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    // Invoice snapshot saved at checkout
    invoice: {
      type: invoiceSchema,
      required: false,
    },

    paymentMethod: {
      type: String,
      enum: ["Online", "COD"],
      default: "Online",
      required: true,
    },

    orderStatus: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ paymentMethod: 1, paymentStatus: 1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
