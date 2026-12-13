/**
 * Classifies and cleans ingredient lines parsed directly from Wikibooks Cookbook
 * without modifying the original source text (stored separately as `raw`).
 */

const OPTIONAL_SUBHEADING_RE =
  /\b(optional|toppings?|garnish(?:es)?|serving|to serve|flavour?ings?|seasonings?|variations?|accompaniments?|extras?)\b/i;

const OPTIONAL_LINE_RE =
  /\b(optional|to serve|for serving|for garnish|to garnish|if desired|as desired|for topping|to top)\b/i;

// Exact plain pantry staples (salt, pepper, water) — excludes bell pepper, chili pepper, rose water, etc.
const PANTRY_STAPLE_RE =
  /^(?:(?:table|sea|kosher|fine|coarse|pinch of)\s+)?salt$|^(?:(?:freshly\s+)?(?:ground|cracked)\s+)?(?:black\s+|white\s+)?pepper$|^(?:warm|cold|hot|boiling|lukewarm|iced|plain|tap|filtered)?\s*water$|^salt\s+(?:and|&|or)\s+(?:black\s+)?pepper$/i;

function capitalizeFirst(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Strips leading measurements, fractions, units, parentheticals, and trailing
 * prep instructions to produce a clean, readable ingredient name.
 */
export function extractCleanIngredientName(rawLine) {
  let cleaned = String(rawLine || "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/^about\s+/i, "")
    .replace(/^a\s+(?:splash|dash|pinch|handful|little|bit|knob|sprig|slice|clove|piece|bunch)\s+of\s+/i, "")
    .replace(
      /^[\d\s/.,¼½¾⅓⅔⅛–-]+(?:cups?|tbsp\.?|tablespoons?|tsp\.?|teaspoons?|grams?|g\b|kg\b|ml\b|l\b|liters?|litres?|oz\b|ounces?|lbs?\.?|pounds?|pinch(?:es)?|cloves?|slices?|pieces?|cans?|tins?|bunches?|sprigs?|stalks?|heads?|sticks?|pods?|leaves?|leaf|large|medium|small|fresh|dried|finely|coarsely|lightly|melted|softened|beaten|whisked|chopped|diced|minced|grated|sliced|ground|warm|cold|hot|of\b|\s)*/gi,
      ""
    )
    .replace(
      /\s*,\s*(?:cut|chopped|diced|minced|sliced|grated|soaked|peeled|crushed|beaten|whisked|melted|softened|drained|rinsed|washed|seeded|halved|quartered|toasted|roasted|ground|divided|plus more|at room temperature|for greasing|for frying|for cooking|for garnish|to garnish|to serve|for serving|to taste|optional|if desired|as needed).*$/i,
      ""
    )
    .replace(
      /\s+(?:for greasing.*|for frying.*|for cooking.*|for garnish.*|to garnish.*|to serve.*|for serving.*|to taste.*|if desired.*|as needed.*|as desired.*|\(?optional\)?.*)$/i,
      ""
    )
    .replace(/\s+/g, " ")
    .replace(/^[,;:\-–\s]+|[,;:\-–\s]+$/g, "")
    .trim();

  if (!cleaned || cleaned.length < 2) {
    cleaned = String(rawLine || "").split(",")[0].trim();
  }

  return capitalizeFirst(cleaned.slice(0, 80));
}

/**
 * Splits "or" choices (e.g. "butter, margarine, or cooking oil" or "sugar or honey")
 * into normalized alternative names so having ANY one matches as 1 ingredient.
 */
export function extractAlternatives(cleanName) {
  const lower = String(cleanName || "").toLowerCase().trim();
  if (!lower) return [];

  const hasOr = /\bor\b/i.test(lower);
  const parts = hasOr
    ? lower
        .split(/\s*,\s*|\s+or\s+/i)
        .map((p) => p.replace(/^or\s+/i, "").trim())
        .filter(Boolean)
    : [lower];

  const alternatives = new Set();
  for (const part of parts) {
    // Skip vague trailing phrases like "other spices" or "similar"
    if (/^(?:other|any other|similar)\b/i.test(part)) {
      const noun = part.replace(/^(?:other|any other|similar)\s+/i, "").trim();
      if (noun && noun.length >= 3) alternatives.add(noun);
      continue;
    }
    alternatives.add(part);

    // Helpful alias: "cooking oil" / "vegetable oil" also matches "oil"
    if (/\b(?:cooking|vegetable|canola|sunflower|olive)\s+oil\b/.test(part)) {
      alternatives.add("oil");
    }
  }

  return [...alternatives];
}

/**
 * Returns capitalized clickable choice labels when an ingredient name contains
 * an "or" choice (e.g. "Milk or cream" -> ["Milk", "Cream"]).
 * Returns [] for single ingredients.
 */
export function getOrChoiceOptions(name) {
  const raw = String(name || "").trim();
  if (!/\bor\b/i.test(raw)) return [];

  const parts = raw
    .split(/\s*,\s*|\s+or\s+/i)
    .map((p) =>
      p
        .replace(/^or\s+/i, "")
        .replace(/^(?:other|any other|similar)\s+/i, "")
        .trim()
    )
    .filter((p) => p.length >= 2);

  const unique = [];
  const seen = new Set();
  for (const part of parts) {
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(capitalizeFirst(part));
  }

  return unique.length > 1 ? unique : [];
}

/**
 * Classifies a single fetched Wikibooks ingredient line into:
 * - "pantry_staple" (salt, pepper, water)
 * - "optional" (under an optional/topping/flavoring subheading OR explicitly marked optional/garnish/to serve)
 * - "required" (everything else)
 */
export function classifyIngredientLine(rawLine, subheading = "") {
  const raw = String(rawLine || "").trim();
  const name = extractCleanIngredientName(raw);
  const normalizedName = name.toLowerCase();
  const alternatives = extractAlternatives(name);

  let role = "required";

  if (PANTRY_STAPLE_RE.test(normalizedName)) {
    role = "pantry_staple";
  } else if (
    OPTIONAL_SUBHEADING_RE.test(subheading || "") ||
    OPTIONAL_LINE_RE.test(raw)
  ) {
    role = "optional";
  }

  return {
    raw,
    name,
    normalizedName,
    role,
    alternatives: alternatives.length > 0 ? alternatives : [normalizedName],
  };
}

const DO_NOT_SPLIT_AND_RE = /\b(half and half|macaroni and cheese|mac and cheese|peanut butter and jelly|sweet and sour|hot and sour)\b/i;

/**
 * Splits compound "A, B and C" lines (e.g. "Smoked salmon, crispy potatoes and herb sour cream")
 * into separate classified ingredients, while keeping "or" choices (e.g. "Milk or cream",
 * "Butter, margarine, or cooking oil") together as a single ingredient.
 */
export function splitCompoundIngredientLine(rawLine, subheading = "") {
  const base = classifyIngredientLine(rawLine, subheading);
  const name = base.name;

  // Never split "or" choices or well-known single dishes containing "and"
  if (!/\band\b|&/i.test(name) || /\bor\b/i.test(name) || DO_NOT_SPLIT_AND_RE.test(name)) {
    return [base];
  }

  const parts = name
    .split(/\s*,\s*|\s+and\s+|\s*&\s*/i)
    .map((p) => p.replace(/^and\s+/i, "").trim())
    .filter((p) => p.length >= 3);

  if (parts.length <= 1) {
    return [base];
  }

  return parts.map((part) => {
    const partClassified = classifyIngredientLine(part, subheading);
    return {
      ...partClassified,
      // Preserve the original Wikibooks line and optional status if the parent line was optional
      raw: base.raw,
      role:
        partClassified.role === "pantry_staple"
          ? "pantry_staple"
          : base.role === "optional"
            ? "optional"
            : partClassified.role,
    };
  });
}
