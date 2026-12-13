import mongoose from "mongoose";
import { INVENTORY_CATEGORIES, INVENTORY_UNITS } from "@/models/InventoryItem";

const ShoppingItemSchema = new mongoose.Schema(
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
      default: 1,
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
    isBought: {
      type: Boolean,
      default: false,
    },
    sourceRecipeTitle: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
  },
  { timestamps: true }
);

ShoppingItemSchema.index({ userId: 1, isBought: 1, createdAt: -1 });

export const ShoppingItem =
  mongoose.models.ShoppingItem ||
  mongoose.model("ShoppingItem", ShoppingItemSchema);
