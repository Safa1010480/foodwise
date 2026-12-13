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

export const STORAGE_OPTIONS = ["fridge", "pantry", "spices"];
export const MEAL_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const MEAL_SLOTS = ["breakfast", "lunch", "dinner"];
export const MEAL_ENTRY_TYPES = ["recipe", "skip", "leftovers"];

export const WASTE_REASONS = [
  "Expired",
  "Spoiled early",
  "Forgot about it",
  "Cooked too much",
  "Other",
];

function isValidCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export const dateStringSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, "Please choose a valid expiry date (YYYY-MM-DD).");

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

export const inventoryItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Item name is required.")
    .max(80, "Item name must be 80 characters or fewer."),
  quantity: z.coerce
    .number({ message: "Quantity must be a number." })
    .positive("Quantity must be greater than 0.")
    .max(10000, "Quantity must be 10,000 or less."),
  unit: z.enum(INVENTORY_UNITS).default("pcs"),
  category: z.enum(INVENTORY_CATEGORIES).default("Other"),
  storage: z.enum(STORAGE_OPTIONS).optional(),
  expiryDate: dateStringSchema,
  isExpiryEstimated: z.boolean().optional().default(false),
});

export const inventoryBatchSchema = z.object({
  items: z
    .array(inventoryItemSchema)
    .min(1, "Add at least one item.")
    .max(50, "You can add up to 50 items at once."),
});

export const inventoryUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Item name is required.")
      .max(80, "Item name must be 80 characters or fewer.")
      .optional(),
    quantity: z.coerce
      .number({ message: "Quantity must be a number." })
      .positive("Quantity must be greater than 0.")
      .max(10000, "Quantity must be 10,000 or less.")
      .optional(),
    unit: z.enum(INVENTORY_UNITS).optional(),
    category: z.enum(INVENTORY_CATEGORIES).optional(),
    storage: z.enum(STORAGE_OPTIONS).optional(),
    expiryDate: dateStringSchema.optional(),
    isExpiryEstimated: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update."
  );

export const inventoryRemoveSchema = z.object({
  outcome: z.enum(["consumed", "wasted", "delete"]).default("delete"),
  reason: z.string().trim().max(100).optional().default(""),
});

export const aiExtractedItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  quantity: z.coerce.number().positive().max(10000),
  unit: z.enum(INVENTORY_UNITS).catch("pcs"),
  category: z.enum(INVENTORY_CATEGORIES).catch("Other"),
  estimatedExpiryDays: z.coerce.number().int().min(1).max(365),
});

export const aiScanResponseSchema = z.object({
  items: z.array(aiExtractedItemSchema).max(40),
});

export const scanCorrectionItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  quantity: z.coerce.number().positive().max(10000),
  unit: z.enum(INVENTORY_UNITS),
  category: z.enum(INVENTORY_CATEGORIES),
  expiryDate: dateStringSchema,
});

export const scanUpdateSchema = z
  .object({
    isCorrect: z.boolean().optional(),
    userCorrections: z.array(scanCorrectionItemSchema).max(50).optional(),
  })
  .refine(
    (data) =>
      data.isCorrect !== undefined || data.userCorrections !== undefined,
    "Provide isCorrect or userCorrections to update this scan."
  );

export const recipeIdSchema = z.object({
  recipeId: z.string().trim().min(1, "Recipe ID is required."),
});

export const aiRecipeExplainSchema = z.object({
  whyItFits: z.string().trim().min(5).max(500),
  substitutions: z
    .array(
      z.object({
        missing: z.string().trim().min(1).max(80),
        substitute: z.string().trim().min(1).max(100),
        note: z.string().trim().min(1).max(200),
      })
    )
    .max(8),
  hostelTip: z.string().trim().min(5).max(300),
});

export const shoppingItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Item name is required.")
    .max(80, "Item name must be 80 characters or fewer."),
  quantity: z.coerce
    .number({ message: "Quantity must be a number." })
    .positive("Quantity must be greater than 0.")
    .max(10000)
    .optional()
    .default(1),
  unit: z.enum(INVENTORY_UNITS).optional().default("pcs"),
  category: z.enum(INVENTORY_CATEGORIES).optional().default("Other"),
  sourceRecipeTitle: z.string().trim().max(120).optional().default(""),
});

export const shoppingBatchSchema = z.object({
  items: z
    .array(shoppingItemSchema)
    .min(1, "Provide at least one shopping item.")
    .max(40, "You can add up to 40 items at once."),
});

export const shoppingUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Item name is required.")
      .max(80, "Item name must be 80 characters or fewer.")
      .optional(),
    quantity: z.coerce
      .number({ message: "Quantity must be a number." })
      .positive("Quantity must be greater than 0.")
      .max(10000)
      .optional(),
    unit: z.enum(INVENTORY_UNITS).optional(),
    category: z.enum(INVENTORY_CATEGORIES).optional(),
    isBought: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update."
  );

export const moveToInventorySchema = z.object({
  items: z
    .array(
      z.object({
        shoppingItemId: z.string().trim().min(1, "Shopping item ID is required."),
        name: z
          .string()
          .trim()
          .min(1, "Item name is required.")
          .max(80, "Item name must be 80 characters or fewer.")
          .optional(),
        quantity: z.coerce
          .number({ message: "Quantity must be a number." })
          .positive("Quantity must be greater than 0.")
          .max(10000),
        unit: z.enum(INVENTORY_UNITS).default("pcs"),
        category: z.enum(INVENTORY_CATEGORIES).default("Other"),
        storage: z.enum(STORAGE_OPTIONS).optional(),
        expiryDate: dateStringSchema,
      })
    )
    .min(1, "Select at least one bought item to move.")
    .max(50, "You can move up to 50 items at once."),
});

export const mealPlanEntrySchema = z
  .object({
    weekStart: dateStringSchema,
    day: z.enum(MEAL_DAYS),
    slot: z.enum(MEAL_SLOTS),
    entryType: z.enum(MEAL_ENTRY_TYPES).optional().default("recipe"),
    recipeId: z.string().trim().optional(),
    label: z.string().trim().max(100).optional(),
  })
  .refine(
    (data) => data.entryType !== "recipe" || Boolean(data.recipeId),
    "Recipe ID is required when adding a recipe."
  );

export const mealPlanRemoveSchema = z.object({
  weekStart: dateStringSchema,
  entryId: z.string().trim().min(1, "Entry ID is required."),
});

export const mealPlanToShoppingSchema = z.object({
  weekStart: dateStringSchema,
  overrides: z
    .record(z.string(), z.string().trim().min(1).max(80))
    .optional()
    .default({}),
});

export function formatZodError(error) {
  return error?.issues?.[0]?.message || "Please check your input and try again.";
}
