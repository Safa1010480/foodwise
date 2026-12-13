import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_OPTIONS,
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

  // Unknown or missing categories default safely to pantry
  assert.equal(suggestStorageFromCategory(undefined), "pantry");
  assert.equal(suggestStorageFromCategory("Unknown"), "pantry");
});

test("resolveStorage respects explicit storage override and falls back for legacy items", () => {
  // User explicitly puts Milk in pantry (e.g. UHT carton) -> respected
  assert.equal(
    resolveStorage({ category: "Dairy", storage: "pantry" }),
    "pantry"
  );

  // Legacy item created before the storage field existed -> uses category suggestion
  assert.equal(resolveStorage({ category: "Dairy" }), "fridge");
  assert.equal(resolveStorage({ category: "Spices", storage: null }), "spices");
  assert.equal(
    resolveStorage({ category: "Grains", storage: "" }),
    "pantry"
  );

  assert.deepEqual(STORAGE_OPTIONS, ["fridge", "pantry", "spices"]);
});
