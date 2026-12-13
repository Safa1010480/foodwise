import mongoose from "mongoose";

const RecipeIngredientSchema = new mongoose.Schema(
  {
    raw: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, required: true, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ["required", "optional", "pantry_staple"],
      default: "required",
    },
    alternatives: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const RecipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    cuisine: {
      type: String,
      required: true,
      trim: true,
    },
    ingredients: {
      type: [RecipeIngredientSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Recipe must include at least one ingredient.",
      },
    },
    steps: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Recipe must include at least one step.",
      },
    },
    tags: {
      type: [String],
      default: [],
    },
    sourceName: {
      type: String,
      required: true,
      trim: true,
    },
    sourceUrl: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    license: {
      type: String,
      required: true,
      trim: true,
    },
    attributionNote: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

export const Recipe =
  mongoose.models.Recipe || mongoose.model("Recipe", RecipeSchema);
