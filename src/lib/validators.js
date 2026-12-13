import { z } from "zod";

export const DIETARY_OPTIONS = ["none", "halal", "vegetarian", "vegan"];
export const SPICE_OPTIONS = ["mild", "medium", "spicy"];
export const EQUIPMENT_OPTIONS = [
  "single-burner",
  "kettle",
  "rice-cooker",
  "microwave",
  "frying-pan",
  "pressure-cooker",
];

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(60, "Name must be 60 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer.")
    .regex(/[A-Za-z]/, "Password must include at least one letter.")
    .regex(/[0-9]/, "Password must include at least one number."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required.").max(72),
});

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(60, "Name must be 60 characters or fewer."),
  preferences: z.object({
    dietary: z.enum(DIETARY_OPTIONS),
    spiceLevel: z.enum(SPICE_OPTIONS),
    allergies: z
      .array(z.string().trim().min(1).max(40))
      .max(20, "You can list up to 20 allergies."),
    dislikedIngredients: z
      .array(z.string().trim().min(1).max(40))
      .max(30, "You can list up to 30 disliked ingredients."),
    cookingEquipment: z
      .array(z.enum(EQUIPMENT_OPTIONS))
      .max(EQUIPMENT_OPTIONS.length),
  }),
});

export function formatZodError(error) {
  return error?.issues?.[0]?.message || "Please check your input and try again.";
}
