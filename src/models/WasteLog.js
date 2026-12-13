import mongoose from "mongoose";
import { INVENTORY_CATEGORIES, INVENTORY_UNITS } from "@/models/InventoryItem";

const WasteLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  itemName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  category: {
    type: String,
    enum: INVENTORY_CATEGORIES,
    default: "Other",
  },
  quantity: {
    type: Number,
    required: true,
    min: 0.01,
  },
  unit: {
    type: String,
    enum: INVENTORY_UNITS,
    default: "pcs",
  },
  outcome: {
    type: String,
    enum: ["consumed", "wasted"],
    required: true,
  },
  reason: {
    type: String,
    trim: true,
    maxlength: 100,
    default: "",
  },
  loggedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

WasteLogSchema.index({ userId: 1, loggedAt: -1 });

export const WasteLog =
  mongoose.models.WasteLog || mongoose.model("WasteLog", WasteLogSchema);
