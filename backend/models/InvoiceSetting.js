import mongoose from "mongoose";

const invoiceSettingSchema = new mongoose.Schema(
  {
    businessName: {
      type: String,
      default: "AquaMart Seafood Store",
      trim: true,
    },

    businessAddress: {
      type: String,
      default: "Chennai, Tamil Nadu, India",
      trim: true,
    },

    gstin: {
      type: String,
      default: "33ABCDE1234F1Z5",
      trim: true,
    },

    state: {
      type: String,
      default: "Tamil Nadu",
      trim: true,
    },

    invoicePrefix: {
      type: String,
      default: "AM",
      trim: true,
    },

    gstPercentage: {
      type: Number,
      default: 5,
      min: 0,
      max: 100,
    },

    isGstEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const InvoiceSetting = mongoose.model(
  "InvoiceSetting",
  invoiceSettingSchema
);

export default InvoiceSetting;