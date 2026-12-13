export const STORAGE_OPTIONS = ["fridge", "pantry", "spices"];

export const STORAGE_LABELS = {
  fridge: "Fridge",
  pantry: "Pantry",
  spices: "Spices",
};

const FRIDGE_CATEGORIES = new Set(["Produce", "Dairy", "Protein", "Beverages"]);

// Ordered most-specific first so e.g. "bell pepper" matches Produce before "pepper" matches Spices,
// and "peanut butter" matches Pantry before "butter" matches Dairy.
const PRODUCT_PLACEMENT_RULES = [
  // Multi-word exceptions first
  {
    pattern:
      /\b(bell pepper|green pepper|red pepper|yellow pepper|capsicum|shimla mirch|jalapeno|green chili|green chilli|hari mirch)\b/i,
    category: "Produce",
    storage: "fridge",
  },
  {
    pattern: /\b(peanut butter|almond butter|chocolate spread|nutella|coconut milk|evaporated milk|condensed milk|powdered milk|milk powder)\b/i,
    category: "Pantry",
    storage: "pantry",
  },
  {
    pattern: /\b(garlic powder|onion powder|ginger powder|chili powder|chilli powder|red chili|red chilli|lal mirch|coriander powder|dhania powder|cumin powder|curry powder|garam masala|chaat masala|biryani masala|karahi masala|tikka masala|black pepper|white pepper|cayenne pepper|crushed red pepper|chili flakes|chilli flakes)\b/i,
    category: "Spices",
    storage: "spices",
  },

  // Spices & seasonings -> Spices cabinet
  {
    pattern:
      /\b(salt|namak|pepper|kali mirch|turmeric|haldi|cumin|jeera|zeera|coriander seeds?|cardamom|elaichi|cinnamon|dalchini|cloves?|laung|bay lea(?:f|ves)|tej patta|nutmeg|jaiphal|paprika|oregano|thyme|rosemary|basil dried|parsley dried|fenugreek|methi|mustard seeds?|rai|fennel|saunf|ajwain|carom|star anise|saffron|zafran|masala|spice|spices|seasoning|baking powder|baking soda|yeast|vanilla extract|vanilla)\b/i,
    category: "Spices",
    storage: "spices",
  },

  // Dairy -> Fridge (ghee in pantry)
  {
    pattern: /\b(ghee|desi ghee)\b/i,
    category: "Dairy",
    storage: "pantry",
  },
  {
    pattern:
      /\b(milk|doodh|yogurt|yoghurt|dahi|curd|butter|margarine|cheese|cheddar|mozzarella|cream|malai|paneer|lassi|buttermilk|raita)\b/i,
    category: "Dairy",
    storage: "fridge",
  },

  // Protein -> Fridge
  {
    pattern:
      /\b(egg|eggs|anda|anday|chicken|beef|mutton|lamb|goat|keema|qeema|mince|fish|tuna|salmon|shrimp|prawn|sausage|nuggets|kabab|kebab|tofu|meat|steak)\b/i,
    category: "Protein",
    storage: "fridge",
  },

  // Dry produce (typically kept in pantry/basket)
  {
    pattern: /\b(potato|potatoes|aloo|onion|onions|pyaz|garlic|lehson|ginger|adrak|sweet potato)\b/i,
    category: "Produce",
    storage: "pantry",
  },

  // Fresh produce -> Fridge
  {
    pattern:
      /\b(tomato|tomatoes|tamatar|spinach|palak|cauliflower|gobi|gobhi|cabbage|lettuce|cucumber|kheera|carrot|carrots|gajar|okra|bhindi|eggplant|brinjal|baingan|peas|matar|beans|broccoli|mushroom|mushrooms|corn|coriander|cilantro|dhania|mint|pudina|lemon|lemons|lime|apple|apples|banana|bananas|mango|mangoes|orange|oranges|grapes|strawberry|strawberries|berry|berries|dragon fruit|papaya|melon|watermelon|pear|peach|plum|pomegranate|anar|avocado|fruit|vegetables?|veggies?|salad)\b/i,
    category: "Produce",
    storage: "fridge",
  },

  // Grains, lentils & bread -> Pantry
  {
    pattern:
      /\b(rice|basmati|chawal|daal|dal|dhal|lentil|lentils|masoor|moong|chana|cholley|chole|chickpea|chickpeas|rajma|kidney beans|flour|atta|maida|besan|semolina|suji|bread|roti|naan|paratha|bun|buns|toast|pasta|spaghetti|macaroni|noodles|vermicelli|seviyan|oats|oatmeal|cereal|cornflakes|quinoa|couscous|rusk)\b/i,
    category: "Grains",
    storage: "pantry",
  },

  // Beverages
  {
    pattern: /\b(tea|chai|chai patti|green tea|coffee|nescafe|cocoa|milo)\b/i,
    category: "Beverages",
    storage: "pantry",
  },
  {
    pattern: /\b(juice|soda|cola|sprite|pepsi|coke|smoothie|iced tea|cold coffee|drink|water)\b/i,
    category: "Beverages",
    storage: "fridge",
  },

  // Pantry jars, oils & sauces -> Pantry
  {
    pattern:
      /\b(oil|cooking oil|olive oil|vegetable oil|mustard oil|sugar|cheeni|brown sugar|gur|jaggery|honey|syrup|maple syrup|jam|marmalade|ketchup|mayonnaise|mayo|mustard|soy sauce|chilli sauce|chili sauce|hot sauce|vinegar|pickle|achar|chutney|curry paste|tomato paste|stock|broth|biscuit|biscuits|cookies|chips|nuts|almonds|peanuts|raisins|kishmish|dates|khajoor)\b/i,
    category: "Pantry",
    storage: "pantry",
  },
];

/**
 * Suggests a default kitchen storage spot based on an item's category.
 */
export function suggestStorageFromCategory(category) {
  if (category === "Spices") return "spices";
  if (FRIDGE_CATEGORIES.has(category)) return "fridge";
  return "pantry";
}

/**
 * Analyzes a product name (e.g. "Milk", "Salt", "Chicken", "Basmati rice")
 * and automatically recommends both its Category and Storage spot.
 */
export function analyzeProductPlacement(name, fallbackCategory = null) {
  const cleaned = String(name || "").trim();
  if (cleaned) {
    for (const rule of PRODUCT_PLACEMENT_RULES) {
      if (rule.pattern.test(cleaned)) {
        return {
          category: rule.category,
          storage: rule.storage,
          matched: true,
        };
      }
    }
  }

  const category = fallbackCategory || "Other";
  return {
    category,
    storage: suggestStorageFromCategory(category),
    matched: false,
  };
}

/**
 * Returns an item's saved storage if valid, or falls back to smart product/category suggestion
 * so older items created before the storage field was added still appear cleanly.
 */
export function resolveStorage(item) {
  if (item?.storage && STORAGE_OPTIONS.includes(item.storage)) {
    return item.storage;
  }
  if (item?.name) {
    const analyzed = analyzeProductPlacement(item.name, item?.category);
    if (analyzed.matched) {
      return analyzed.storage;
    }
  }
  return suggestStorageFromCategory(item?.category);
}
