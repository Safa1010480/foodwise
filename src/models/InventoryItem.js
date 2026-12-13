import mongoose from "mongoose";

export const INVENTORY_CATEGORIES = [
  "Produce",
  "Dairy",
  "Grains",
  "Protein",
  "Pantry",
  "Spices",
  "Beverages",
  "Other",
];

export const INVENTORY_UNITS = [
  "pcs",
  "g",
  "kg",
  "ml",
  "L",
  "pack",
  "cup",
  "dozen",
];

export const INVENTORY_STORAGES = ["fridge", "pantry", "spices"];

const InventoryItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    normalizedName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.01,
      max: 10000,
    },
    unit: {
      type: String,
      enum: INVENTORY_UNITS,
      default: "pcs",
    },
    category: {
      type: String,
      enum: INVENTORY_CATEGORIES,
      default: "Other",
    },
    storage: {
      type: String,
      enum: INVENTORY_STORAGES,
      default: undefined,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    isExpiryEstimated: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

InventoryItemSchema.index({ userId: 1, expiryDate: 1 });
InventoryItemSchema.index({ userId: 1, category: 1 });

export const InventoryItem =
  mongoose.models.InventoryItem ||
  mongoose.model("InventoryItem", InventoryItemSchema);
