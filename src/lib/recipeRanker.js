import { getExpiryStatus, getTodayInPakistan } from "./dates.js";
import {
  classifyIngredientLine,
  splitCompoundIngredientLine,
} from "./ingredientParser.js";

const NON_VEGETARIAN_WORDS = [
  "chicken",
  "beef",
  "mutton",
  "lamb",
  "goat",
  "pork",
  "bacon",
  "ham",
  "sausage",
  "turkey",
  "duck",
  "fish",
  "salmon",
  "tuna",
  "shrimp",
  "prawn",
  "crab",
  "meat",
  "keema",
  "mince",
];

const NON_VEGAN_WORDS = [
  ...NON_VEGETARIAN_WORDS,
  "egg",
  "eggs",
  "milk",
  "butter",
  "ghee",
  "cheese",
  "cream",
  "yogurt",
  "yoghurt",
  "curd",
  "dahi",
  "paneer",
  "honey",
  "mayonnaise",
];

const NON_HALAL_WORDS = [
  "pork",
  "bacon",
  "ham",
  "lard",
  "prosciutto",
  "pepperoni",
  "pancetta",
  "chorizo",
  "salami",
  "wine",
  "beer",
  "alcohol",
  "vodka",
  "rum",
  "whiskey",
  "brandy",
  "sake",
  "mirin",
];

const ALLERGY_SYNONYMS = {
  dairy: ["milk", "butter", "cheese", "cream", "yogurt", "yoghurt", "ghee", "paneer", "curd"],
  milk: ["milk", "butter", "cheese", "cream", "yogurt", "yoghurt", "ghee", "paneer"],
  egg: ["egg", "eggs", "mayonnaise"],
  eggs: ["egg", "eggs", "mayonnaise"],
  gluten: ["wheat", "flour", "bread", "pasta", "spaghetti", "noodle", "roti", "naan", "maida"],
  wheat: ["wheat", "flour", "bread", "pasta", "spaghetti", "roti", "maida"],
  peanut: ["peanut", "peanuts", "groundnut"],
  peanuts: ["peanut", "peanuts", "groundnut"],
  nut: ["nut", "nuts", "peanut", "almond", "cashew", "walnut", "pistachio", "hazelnut", "pecan"],
  nuts: ["nut", "nuts", "peanut", "almond", "cashew", "walnut", "pistachio", "hazelnut", "pecan"],
  shellfish: ["shrimp", "prawn", "crab", "lobster", "oyster", "mussel"],
  soy: ["soy", "soya", "tofu", "soy sauce"],
};

function normalizeTerm(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function singularizeWord(word) {
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("oes") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("es") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && word.length > 3) return word.slice(0, -1);
  return word;
}

function normalizeForMatch(value) {
  return normalizeTerm(value)
    .split(" ")
    .filter(Boolean)
    .map(singularizeWord)
    .join(" ");
}

function containsKeyword(haystack, keyword) {
  const normHaystack = ` ${normalizeForMatch(haystack)} `;
  const normKey = normalizeForMatch(keyword);
  if (!normKey) return false;
  return normHaystack.includes(` ${normKey} `);
}

export function isNonHalalText(text) {
  return NON_HALAL_WORDS.some((w) => containsKeyword(text, w));
}

function getConflictReasonForText(text, preferences = {}) {
  const dietary = preferences.dietary || "none";

  if (
    dietary === "vegetarian" &&
    NON_VEGETARIAN_WORDS.some((w) => containsKeyword(text, w))
  ) {
    return "your vegetarian preference";
  }
  if (
    dietary === "vegan" &&
    NON_VEGAN_WORDS.some((w) => containsKeyword(text, w))
  ) {
    return "your vegan preference";
  }
  if (
    dietary === "halal" &&
    NON_HALAL_WORDS.some((w) => containsKeyword(text, w))
  ) {
    return "your halal preference";
  }

  const allergies = Array.isArray(preferences.allergies)
    ? preferences.allergies
    : [];
  for (const allergy of allergies) {
    const key = normalizeTerm(allergy);
    if (!key) continue;
    const expanded = ALLERGY_SYNONYMS[key] || [key];
    if (expanded.some((w) => containsKeyword(text, w))) {
      return `your ${allergy} allergy`;
    }
  }

  const dislikes = Array.isArray(preferences.dislikedIngredients)
    ? preferences.dislikedIngredients
    : [];
  for (const dislike of dislikes) {
    if (containsKeyword(text, dislike)) {
      return `your disliked ingredient (${dislike})`;
    }
  }

  return null;
}

function ensureClassifiedIngredient(ing) {
  if (ing.role && Array.isArray(ing.alternatives) && ing.alternatives.length > 0) {
    return ing;
  }
  const parsed = classifyIngredientLine(ing.raw || ing.name || "");
  return {
    ...parsed,
    raw: ing.raw || parsed.raw,
    name: ing.name || parsed.name,
    role: ing.role || parsed.role,
    alternatives:
      Array.isArray(ing.alternatives) && ing.alternatives.length > 0
        ? ing.alternatives
        : parsed.alternatives,
  };
}

function findMatchingInventoryForIngredient(ing, activeInventory) {
  const candidates =
    Array.isArray(ing.alternatives) && ing.alternatives.length > 0
      ? ing.alternatives
      : [ing.normalizedName || ing.name];

  let bestMatch = null;

  for (const candidate of candidates) {
    const normCand = normalizeForMatch(candidate);
    if (!normCand) continue;

    for (const inv of activeInventory) {
      const normInv = inv.normName;
      if (!normInv) continue;

      const matched =
        normCand === normInv ||
        ` ${normCand} `.includes(` ${normInv} `) ||
        ` ${normInv} `.includes(` ${normCand} `);

      if (matched && (!bestMatch || inv.daysLeft < bestMatch.daysLeft)) {
        bestMatch = inv;
      }
    }
  }

  return bestMatch;
}

/**
 * Filters recipes by required ingredients against user diet/allergies/dislikes,
 * warns on conflicting optional ingredients without hiding the recipe, and
 * ranks strictly by required ingredient match % + expiry urgency (Pakistan time).
 */
export function rankRecipesForUser({
  recipes = [],
  inventoryItems = [],
  preferences = {},
  favoriteIds = new Set(),
  todayStr = getTodayInPakistan(),
}) {
  const activeInventory = [];
  for (const item of inventoryItems) {
    const expiry = getExpiryStatus(item.expiryDate, todayStr);
    if (expiry.status === "expired") continue;

    activeInventory.push({
      id: String(item._id || item.id),
      name: item.name,
      normName: normalizeForMatch(item.normalizedName || item.name),
      daysLeft: expiry.daysLeft,
      isUrgent: expiry.status === "expiring_soon",
      expiryLabel: expiry.label,
    });
  }

  let filteredOutCount = 0;
  const ranked = [];

  for (const recipe of recipes) {
    const classified = (recipe.ingredients || []).flatMap((ing) => {
      const ensured = ensureClassifiedIngredient(ing);
      // Split any previously-seeded compound "A, B and C" ingredient cleanly at read time too
      if (/\band\b|&/i.test(ensured.name) && !/\bor\b/i.test(ensured.name)) {
        const split = splitCompoundIngredientLine(
          ensured.name,
          ensured.role === "optional" ? "optional" : ""
        );
        if (split.length > 1) {
          return split.map((part) => ({
            ...part,
            raw: ensured.raw,
          }));
        }
      }
      return [ensured];
    });

    const requiredList = classified.filter((i) => i.role === "required");
    const optionalList = classified.filter((i) => i.role === "optional");
    const pantryList = classified.filter((i) => i.role === "pantry_staple");

    // Diet, allergy, and dislike filters apply strictly to recipe title + REQUIRED ingredients
    const titleConflict = getConflictReasonForText(recipe.title, preferences);
    const requiredConflict = requiredList.some((ing) =>
      Boolean(getConflictReasonForText(`${ing.name} ${ing.raw}`, preferences))
    );

    if (titleConflict || requiredConflict) {
      filteredOutCount += 1;
      continue;
    }

    const availableIngredients = [];
    const missingIngredients = [];
    const urgentUsed = [];

    for (const ing of requiredList) {
      const match = findMatchingInventoryForIngredient(ing, activeInventory);
      if (match) {
        availableIngredients.push({
          name: ing.name,
          raw: ing.raw,
          matchedInventoryName: match.name,
          isUrgent: match.isUrgent,
          daysLeft: match.daysLeft,
        });
        if (match.isUrgent) {
          urgentUsed.push(match);
        }
      } else {
        missingIngredients.push({
          name: ing.name,
          raw: ing.raw,
        });
      }
    }

    // Optional ingredients: when halal is selected, completely remove any non-halal
    // items (bacon, ham, pork, alcohol) so they never appear anywhere on the recipe.
    const isHalalUser = preferences?.dietary === "halal";

    const visibleOptionalList = isHalalUser
      ? optionalList.filter((ing) => !isNonHalalText(`${ing.name} ${ing.raw}`))
      : optionalList;

    const hiddenOptionalCount = optionalList.length - visibleOptionalList.length;

    const visibleIngredients = isHalalUser
      ? classified.filter((ing) => !isNonHalalText(`${ing.name} ${ing.raw}`))
      : classified;

    const safeMissingIngredients = isHalalUser
      ? missingIngredients.filter(
          (ing) => !isNonHalalText(`${ing.name} ${ing.raw}`)
        )
      : missingIngredients;

    const safeAvailableIngredients = isHalalUser
      ? availableIngredients.filter(
          (ing) =>
            !isNonHalalText(
              `${ing.name} ${ing.raw} ${ing.matchedInventoryName || ""}`
            )
        )
      : availableIngredients;

    // Remaining optional ingredients: never counted in match % or missing list; warn if conflicting
    const optionalIngredients = visibleOptionalList.map((ing) => {
      const conflict = getConflictReasonForText(
        `${ing.name} ${ing.raw}`,
        preferences
      );
      if (conflict) {
        return {
          name: ing.name,
          raw: ing.raw,
          isSafe: false,
          inKitchen: false,
          warning: `Skip — conflicts with ${conflict}`,
        };
      }
      const match = findMatchingInventoryForIngredient(ing, activeInventory);
      return {
        name: ing.name,
        raw: ing.raw,
        isSafe: true,
        inKitchen: Boolean(match),
        warning: null,
      };
    });

    const pantryStaples = pantryList.map((ing) => ({
      name: ing.name,
      raw: ing.raw,
    }));

    const requiredTotal = Math.max(1, requiredList.length);
    const matchPercent = Math.round(
      (availableIngredients.length / requiredTotal) * 100
    );
    const urgentMatches = urgentUsed.length;
    const score = matchPercent + urgentMatches * 18;

    const reasons = [];
    if (urgentUsed.length > 0) {
      const uniqueUrgent = [
        ...new Map(urgentUsed.map((u) => [u.name.toLowerCase(), u])).values(),
      ];
      const urgentText = uniqueUrgent
        .slice(0, 3)
        .map((u) =>
          u.daysLeft === 0
            ? `${u.name} (today)`
            : `${u.name} (${u.daysLeft}d left)`
        )
        .join(", ");
      reasons.push(`Uses expiring soon: ${urgentText}`);
    }

    reasons.push(
      `Matches ${matchPercent}% of required ingredients (${availableIngredients.length} of ${requiredTotal})`
    );

    if (preferences.dietary && preferences.dietary !== "none") {
      reasons.push(`Fits your ${preferences.dietary} preference`);
    }

    const id = String(recipe._id || recipe.id);
    ranked.push({
      id,
      title: recipe.title,
      cuisine: recipe.cuisine,
      ingredients: visibleIngredients,
      steps: recipe.steps || [],
      tags: recipe.tags || [],
      sourceName: recipe.sourceName,
      sourceUrl: recipe.sourceUrl,
      license: recipe.license,
      attributionNote: recipe.attributionNote,
      matchPercent,
      urgentMatches,
      score,
      availableIngredients: safeAvailableIngredients,
      missingIngredients: safeMissingIngredients,
      optionalIngredients,
      hiddenOptionalCount,
      pantryStaples,
      reasons,
      isFavorite: favoriteIds.has(id),
    });
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.urgentMatches !== a.urgentMatches) {
      return b.urgentMatches - a.urgentMatches;
    }
    if (b.matchPercent !== a.matchPercent) {
      return b.matchPercent - a.matchPercent;
    }
    return a.title.localeCompare(b.title);
  });

  return {
    recipes: ranked,
    filteredOutCount,
  };
}
