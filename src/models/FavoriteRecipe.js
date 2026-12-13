import mongoose from "mongoose";

const FavoriteRecipeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recipeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recipe",
      required: true,
    },
  },
  { timestamps: true }
);

FavoriteRecipeSchema.index({ userId: 1, recipeId: 1 }, { unique: true });

export const FavoriteRecipe =
  mongoose.models.FavoriteRecipe ||
  mongoose.model("FavoriteRecipe", FavoriteRecipeSchema);
