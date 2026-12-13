import test from "node:test";
import assert from "node:assert/strict";
import {
  aiRecipeExplainSchema,
  aiScanResponseSchema,
  dateStringSchema,
  inventoryItemSchema,
  loginSchema,
  moveToInventorySchema,
  profileSchema,
  registerSchema,
} from "../src/lib/validators.js";

test("registerSchema enforces strong passwords and valid emails", () => {
  const valid = registerSchema.safeParse({
    name: "Amina Khan",
    email: "AMINA@Hostel.Edu",
    password: "Password123",
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data.email, "amina@hostel.edu");

  const weakPassword = registerSchema.safeParse({
    name: "Amina",
    email: "amina@hostel.edu",
    password: "onlyletters",
  });
  assert.equal(weakPassword.success, false);
});

test("loginSchema rejects blank passwords and bad emails", () => {
  assert.equal(
    loginSchema.safeParse({ email: "not-an-email", password: "abc" }).success,
    false
  );
  assert.equal(
    loginSchema.safeParse({ email: "a@b.com", password: "" }).success,
    false
  );
});

test("dateStringSchema accepts real dates and rejects impossible calendar dates", () => {
  assert.equal(dateStringSchema.safeParse("2026-12-13").success, true);
  assert.equal(dateStringSchema.safeParse("2026-02-31").success, false);
  assert.equal(dateStringSchema.safeParse("13-12-2026").success, false);
});

test("inventoryItemSchema coerces quantity and validates category & unit", () => {
  const valid = inventoryItemSchema.safeParse({
    name: "Tomatoes",
    quantity: "1.5",
    unit: "kg",
    category: "Produce",
    expiryDate: "2026-12-20",
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data.quantity, 1.5);

  const negativeQty = inventoryItemSchema.safeParse({
    name: "Tomatoes",
    quantity: -2,
    unit: "kg",
    category: "Produce",
    expiryDate: "2026-12-20",
  });
  assert.equal(negativeQty.success, false);
});

test("aiScanResponseSchema validates Gemini output and rejects malformed objects", () => {
  const ok = aiScanResponseSchema.safeParse({
    items: [
      {
        name: "Dragon fruit",
        quantity: 2,
        unit: "pcs",
        category: "Produce",
        estimatedExpiryDays: 5,
      },
    ],
  });
  assert.equal(ok.success, true);

  const bad = aiScanResponseSchema.safeParse({
    items: [{ name: "", quantity: 0, estimatedExpiryDays: 999 }],
  });
  assert.equal(bad.success, false);
});

test("aiRecipeExplainSchema and moveToInventorySchema enforce required fields", () => {
  const explainOk = aiRecipeExplainSchema.safeParse({
    whyItFits: "Uses your expiring milk and eggs for a quick hostel breakfast.",
    substitutions: [
      {
        missing: "Butter",
        substitute: "Cooking oil",
        note: "Use 1 tsp oil to grease the pan.",
      },
    ],
    hostelTip: "Cook on low heat so the bread browns evenly without burning.",
  });
  assert.equal(explainOk.success, true);

  const moveOk = moveToInventorySchema.safeParse({
    items: [
      {
        shoppingItemId: "507f1f77bcf86cd799439011",
        quantity: 1,
        unit: "L",
        category: "Dairy",
        expiryDate: "2026-12-18",
      },
    ],
  });
  assert.equal(moveOk.success, true);

  const profileOk = profileSchema.safeParse({
    name: "Amina",
    preferences: {
      dietary: "halal",
      spiceLevel: "spicy",
      allergies: ["peanuts"],
      dislikedIngredients: ["okra"],
      cookingEquipment: ["single-burner", "kettle"],
    },
  });
  assert.equal(profileOk.success, true);
});
