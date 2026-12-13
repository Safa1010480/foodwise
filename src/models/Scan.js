import mongoose from "mongoose";
import { INVENTORY_CATEGORIES, INVENTORY_UNITS } from "@/models/InventoryItem";

const AiExtractedItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    quantity: { type: Number, required: true, min: 0.01 },
    unit: { type: String, enum: INVENTORY_UNITS, default: "pcs" },
    category: { type: String, enum: INVENTORY_CATEGORIES, default: "Other" },
    estimatedExpiryDays: { type: Number, required: true, min: 1, max: 365 },
  },
  { _id: false }
);

const UserCorrectedItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    quantity: { type: Number, required: true, min: 0.01 },
    unit: { type: String, enum: INVENTORY_UNITS, default: "pcs" },
    category: { type: String, enum: INVENTORY_CATEGORIES, default: "Other" },
    expiryDate: { type: String, required: true },
  },
  { _id: false }
);

const ScanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    modelName: {
      type: String,
      required: true,
      trim: true,
    },
    aiOutput: {
      type: [AiExtractedItemSchema],
      default: [],
    },
    userCorrections: {
      type: [UserCorrectedItemSchema],
      default: [],
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    isCorrect: {
      type: Boolean,
      default: null,
    },
  },
  { timestamps: true }
);

ScanSchema.index({ userId: 1, createdAt: -1 });

export const Scan = mongoose.models.Scan || mongoose.model("Scan", ScanSchema);
