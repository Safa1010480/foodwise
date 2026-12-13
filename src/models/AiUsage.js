import mongoose from "mongoose";

const AiUsageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Calendar date in Pakistan time ("YYYY-MM-DD") so the 20/day limit resets at midnight PKT
    dateKey: {
      type: String,
      required: true,
    },
    count: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

AiUsageSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export const AiUsage =
  mongoose.models.AiUsage || mongoose.model("AiUsage", AiUsageSchema);
