import mongoose from "mongoose";

export const MEAL_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const MEAL_SLOTS = ["breakfast", "lunch", "dinner"];
export const MEAL_ENTRY_TYPES = ["recipe", "skip", "leftovers"];

const MealEntrySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: MEAL_DAYS,
      required: true,
    },
    slot: {
      type: String,
      enum: MEAL_SLOTS,
      required: true,
    },
    entryType: {
      type: String,
      enum: MEAL_ENTRY_TYPES,
      default: "recipe",
    },
    recipeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recipe",
      default: null,
    },
    recipeTitle: {
      type: String,
      required: true,
      trim: true,
    },
    cuisine: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

const MealPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // Monday of the planned week in Pakistan time ("YYYY-MM-DD")
    weekStart: {
      type: String,
      required: true,
      trim: true,
    },
    entries: {
      type: [MealEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

MealPlanSchema.index({ userId: 1, weekStart: 1 }, { unique: true });

export const MealPlan =
  mongoose.models.MealPlan || mongoose.model("MealPlan", MealPlanSchema);
