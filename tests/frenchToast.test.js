import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyIngredientLine,
  splitCompoundIngredientLine,
} from "../src/lib/ingredientParser.js";
import { isNonHalalText, rankRecipesForUser } from "../src/lib/recipeRanker.js";

function buildFrenchToastFixture() {
  return {
    id: "french-toast-1",
    title: "French Toast",
    cuisine: "International",
    sourceName: "Wikibooks Cookbook",
    sourceUrl: "https://en.wikibooks.org/wiki/Cookbook:French_Toast",
    license: "CC BY-SA 4.0",
    attributionNote: "Adapted from Wikibooks Cookbook (CC BY-SA 4.0).",
    ingredients: [
      classifyIngredientLine("1 egg", ""),
      classifyIngredientLine("About 1/4 cup milk or cream", ""),
      classifyIngredientLine("2-3 slices bread", ""),
      classifyIngredientLine("Butter, margarine, or cooking oil, for greasing the pan", ""),
      classifyIngredientLine("Salt", "Optional flavorings"),
      classifyIngredientLine("Pepper", "Optional flavorings"),
      classifyIngredientLine("Sugar or honey", "Optional flavorings"),
      classifyIngredientLine("Nutmeg, cinnamon or other spices", "Optional flavorings"),
      classifyIngredientLine("Syrup", "Optional toppings"),
      classifyIngredientLine("Cream topping", "Optional toppings"),
      classifyIngredientLine("Nuts", "Optional toppings"),
      classifyIngredientLine("Bacon", "Optional toppings"),
      classifyIngredientLine("Fresh fruit", "Optional toppings"),
    ],
    steps: [
      "Whisk eggs and milk in a shallow bowl.",
      "Dip bread slices and cook in a greased pan until golden.",
    ],
  };
}

test("classifies French Toast ingredients accurately from source lines", () => {
  const recipe = buildFrenchToastFixture();
  const byRole = (role) => recipe.ingredients.filter((i) => i.role === role);

  assert.equal(byRole("required").length, 4);
  assert.equal(byRole("pantry_staple").length, 2);
  assert.equal(byRole("optional").length, 7);

  // "milk or cream" on a required line stays required
  const milkOrCream = recipe.ingredients.find((i) => /milk or cream/i.test(i.name));
  assert.equal(milkOrCream.role, "required");
  assert.deepEqual(milkOrCream.alternatives, ["milk", "cream"]);

  // "cream topping" under optional stays optional
  const creamTopping = recipe.ingredients.find((i) => /cream topping/i.test(i.name));
  assert.equal(creamTopping.role, "optional");

  // "nutmeg, cinnamon or other spices" is 1 optional ingredient
  const spices = recipe.ingredients.find((i) => /nutmeg/i.test(i.name));
  assert.equal(spices.role, "optional");
  assert.ok(spices.alternatives.includes("nutmeg"));
  assert.ok(spices.alternatives.includes("cinnamon"));

  // "butter, margarine, or cooking oil" has clean name without measurement/prep text
  const fat = recipe.ingredients.find((i) => /butter/i.test(i.name));
  assert.equal(fat.role, "required");
  assert.ok(!/greasing/i.test(fat.name));
  assert.ok(fat.alternatives.includes("oil"));
});

test("French Toast scores 100% when user has eggs, milk, bread, and oil (ignoring optional & staples)", () => {
  const recipe = buildFrenchToastFixture();
  const { recipes } = rankRecipesForUser({
    recipes: [recipe],
    inventoryItems: [
      { id: "1", name: "Eggs", expiryDate: "2026-12-18" },
      { id: "2", name: "Milk", expiryDate: "2026-12-14" }, // expiring tomorrow (urgent)
      { id: "3", name: "Bread", expiryDate: "2026-12-20" }, // fresh (7 days left)
      { id: "4", name: "Cooking oil", expiryDate: "2027-03-01" },
    ],
    preferences: { dietary: "halal", allergies: [], dislikedIngredients: [] },
    todayStr: "2026-12-13",
  });

  assert.equal(recipes.length, 1);
  assert.equal(recipes[0].matchPercent, 100);
  assert.equal(recipes[0].missingIngredients.length, 0);
  assert.equal(recipes[0].urgentMatches, 1);
  assert.ok(
    recipes[0].reasons.some((r) => r.includes("Uses expiring soon: Milk"))
  );
});

test("missingIngredients contains required items only (never optional or pantry staples)", () => {
  const recipe = buildFrenchToastFixture();
  const { recipes } = rankRecipesForUser({
    recipes: [recipe],
    inventoryItems: [
      { id: "1", name: "Eggs", expiryDate: "2026-12-18" },
      { id: "2", name: "Milk", expiryDate: "2026-12-18" },
      { id: "3", name: "Butter", expiryDate: "2026-12-18" },
    ],
    preferences: { dietary: "none", allergies: [], dislikedIngredients: [] },
    todayStr: "2026-12-13",
  });

  assert.equal(recipes[0].matchPercent, 75);
  assert.deepEqual(
    recipes[0].missingIngredients.map((i) => i.name),
    ["Bread"]
  );
});

test("optional conflicts show warnings without hiding French Toast; required conflicts filter it out", () => {
  const recipe = buildFrenchToastFixture();

  // Halal + nuts allergy: French Toast stays visible, bacon is completely removed, nuts show allergy warning
  const halalResult = rankRecipesForUser({
    recipes: [recipe],
    inventoryItems: [],
    preferences: {
      dietary: "halal",
      allergies: ["nuts"],
      dislikedIngredients: [],
    },
    todayStr: "2026-12-13",
  });

  assert.equal(halalResult.recipes.length, 1);
  const baconOpt = halalResult.recipes[0].optionalIngredients.find((i) =>
    /bacon/i.test(i.name)
  );
  const baconInList = halalResult.recipes[0].ingredients.find((i) =>
    /bacon/i.test(i.name)
  );
  const nutsOpt = halalResult.recipes[0].optionalIngredients.find((i) =>
    /nuts/i.test(i.name)
  );
  assert.equal(baconOpt, undefined);
  assert.equal(baconInList, undefined);
  assert.equal(halalResult.recipes[0].hiddenOptionalCount, 1);
  assert.equal(halalResult.recipes[0].sourceName, "Wikibooks Cookbook");
  assert.equal(halalResult.recipes[0].license, "CC BY-SA 4.0");
  assert.equal(nutsOpt.isSafe, false);
  assert.match(nutsOpt.warning, /nuts allergy/i);

  // Direct non-halal detector covers bacon, ham, pork, and alcohol
  assert.equal(isNonHalalText("Pre-cooked bacon"), true);
  assert.equal(isNonHalalText("Smoked ham"), true);
  assert.equal(isNonHalalText("Cooking wine"), true);
  assert.equal(isNonHalalText("Chicken"), false);

  // Vegan: filtered out because eggs & milk are REQUIRED
  const veganResult = rankRecipesForUser({
    recipes: [recipe],
    inventoryItems: [],
    preferences: { dietary: "vegan", allergies: [], dislikedIngredients: [] },
    todayStr: "2026-12-13",
  });
  assert.equal(veganResult.recipes.length, 0);
  assert.equal(veganResult.filteredOutCount, 1);
});

test("splitCompoundIngredientLine splits comma+and combos while preserving or-choices", () => {
  const split = splitCompoundIngredientLine(
    "Smoked salmon, crispy potatoes and herb sour cream",
    "Optional toppings"
  );
  assert.deepEqual(
    split.map((i) => i.name),
    ["Smoked salmon", "Crispy potatoes", "Herb sour cream"]
  );
  assert.ok(split.every((i) => i.role === "optional"));

  // "or" choice stays 1 ingredient
  const orChoice = splitCompoundIngredientLine(
    "Butter, margarine, or cooking oil",
    ""
  );
  assert.equal(orChoice.length, 1);

  // Known single ingredient containing "and" stays 1 ingredient
  const single = splitCompoundIngredientLine("Half and half", "");
  assert.equal(single.length, 1);
});
