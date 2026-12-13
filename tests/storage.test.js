import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_OPTIONS,
  analyzeProductPlacement,
  resolveStorage,
  suggestStorageFromCategory,
} from "../src/lib/storage.js";

test("suggestStorageFromCategory maps each category to fridge, pantry, or spices", () => {
  assert.equal(suggestStorageFromCategory("Produce"), "fridge");
  assert.equal(suggestStorageFromCategory("Dairy"), "fridge");
  assert.equal(suggestStorageFromCategory("Protein"), "fridge");
  assert.equal(suggestStorageFromCategory("Beverages"), "fridge");

  assert.equal(suggestStorageFromCategory("Grains"), "pantry");
  assert.equal(suggestStorageFromCategory("Pantry"), "pantry");
  assert.equal(suggestStorageFromCategory("Other"), "pantry");

  assert.equal(suggestStorageFromCategory("Spices"), "spices");

  assert.equal(suggestStorageFromCategory(undefined), "pantry");
  assert.equal(suggestStorageFromCategory("Unknown"), "pantry");
});

test("analyzeProductPlacement automatically classifies products into the right category and storage", () => {
  // Dairy -> fridge
  assert.deepEqual(analyzeProductPlacement("Milk"), {
    category: "Dairy",
    storage: "fridge",
    matched: true,
  });
  assert.deepEqual(analyzeProductPlacement("Dahi"), {
    category: "Dairy",
    storage: "fridge",
    matched: true,
  });

  // Spices -> spices
  assert.deepEqual(analyzeProductPlacement("Salt"), {
    category: "Spices",
    storage: "spices",
    matched: true,
  });
  assert.deepEqual(analyzeProductPlacement("Black pepper"), {
    category: "Spices",
    storage: "spices",
    matched: true,
  });
  assert.deepEqual(analyzeProductPlacement("Turmeric"), {
    category: "Spices",
    storage: "spices",
    matched: true,
  });

  // Tricky multi-word exceptions
  assert.deepEqual(analyzeProductPlacement("Bell pepper"), {
    category: "Produce",
    storage: "fridge",
    matched: true,
  });
  assert.deepEqual(analyzeProductPlacement("Peanut butter"), {
    category: "Pantry",
    storage: "pantry",
    matched: true,
  });

  // Dry produce vs fresh produce
  assert.deepEqual(analyzeProductPlacement("Potatoes"), {
    category: "Produce",
    storage: "pantry",
    matched: true,
  });
  assert.deepEqual(analyzeProductPlacement("Tomatoes"), {
    category: "Produce",
    storage: "fridge",
    matched: true,
  });

  // Protein & Grains
  assert.deepEqual(analyzeProductPlacement("Chicken"), {
    category: "Protein",
    storage: "fridge",
    matched: true,
  });
  assert.deepEqual(analyzeProductPlacement("Basmati rice"), {
    category: "Grains",
    storage: "pantry",
    matched: true,
  });
});

test("resolveStorage respects explicit storage override and falls back smartly for legacy items", () => {
  // Explicit user override is always respected
  assert.equal(
    resolveStorage({ name: "Milk", category: "Dairy", storage: "pantry" }),
    "pantry"
  );

  // Legacy items without storage field use product/category analysis
  assert.equal(resolveStorage({ category: "Dairy" }), "fridge");
  assert.equal(resolveStorage({ name: "Salt", category: "Other" }), "spices");
  assert.equal(resolveStorage({ category: "Spices", storage: null }), "spices");
  assert.equal(resolveStorage({ category: "Grains", storage: "" }), "pantry");

  assert.deepEqual(STORAGE_OPTIONS, ["fridge", "pantry", "spices"]);
});
