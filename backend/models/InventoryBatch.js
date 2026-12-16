
import mongoose from "mongoose";

const inventoryBatchSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },

    batchNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    remainingQuantity: {
      type: Number,
      required: true,
      min: 0,
    },

    purchaseDate: {
      type: Date,
      required: true,
    },

    expiryDate: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

inventoryBatchSchema.index(
  { product: 1, batchNumber: 1 },
  { unique: true }
);

inventoryBatchSchema.index({
  product: 1,
  expiryDate: 1,
  remainingQuantity: 1,
});

const InventoryBatch = mongoose.model(
  "InventoryBatch",
  inventoryBatchSchema
);

export default InventoryBatch;
