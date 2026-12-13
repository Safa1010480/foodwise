import mongoose from "mongoose";

const PreferencesSchema = new mongoose.Schema(
  {
    dietary: {
      type: String,
      enum: ["none", "halal", "vegetarian", "vegan"],
      default: "none",
    },
    spiceLevel: {
      type: String,
      enum: ["mild", "medium", "spicy"],
      default: "medium",
    },
    allergies: {
      type: [String],
      default: [],
    },
    dislikedIngredients: {
      type: [String],
      default: [],
    },
    cookingEquipment: {
      type: [String],
      enum: [
        "single-burner",
        "kettle",
        "rice-cooker",
        "microwave",
        "frying-pan",
        "pressure-cooker",
      ],
      default: ["single-burner", "frying-pan"],
    },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    preferences: {
      type: PreferencesSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model("User", UserSchema);
