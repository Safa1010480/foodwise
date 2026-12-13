export const STORAGE_OPTIONS = ["fridge", "pantry", "spices"];

export const STORAGE_LABELS = {
  fridge: "Fridge",
  pantry: "Pantry",
  spices: "Spices",
};

const FRIDGE_CATEGORIES = new Set(["Produce", "Dairy", "Protein", "Beverages"]);

/**
 * Suggests a default kitchen storage spot based on an item's category.
 */
export function suggestStorageFromCategory(category) {
  if (category === "Spices") return "spices";
  if (FRIDGE_CATEGORIES.has(category)) return "fridge";
  return "pantry";
}

/**
 * Returns an item's saved storage if valid, or falls back to the category suggestion
 * so older items created before the storage field was added still appear cleanly.
 */
export function resolveStorage(item) {
  if (item?.storage && STORAGE_OPTIONS.includes(item.storage)) {
    return item.storage;
  }
  return suggestStorageFromCategory(item?.category);
}
