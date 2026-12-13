/**
 * Seeds recipes into MongoDB Atlas ONLY by fetching the real approved
 * Wikibooks Cookbook pages (CC BY-SA 4.0) live via the MediaWiki API.
 * If any page cannot be read or lacks an ingredient list or steps,
 * it is skipped and reported — nothing is invented from memory.
 *
 * Run with: npm.cmd run seed:recipes
 */

import fs from "node:fs";
import path from "node:path";
import dns from "node:dns";
import mongoose from "mongoose";
import { splitCompoundIngredientLine } from "../src/lib/ingredientParser.js";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore if unsupported
}

const REQUEST_DELAY_MS = 3000;
const MAX_429_RETRIES = 3;
const WIKIBOOKS_USER_AGENT =
  "FoodWise/0.1 (https://github.com/Safa1010480/foodwise; educational hostel food waste app)";

const APPROVED_WIKIBOOKS_RECIPES = [
  {
    page: "Cookbook:Chicken_Karahi_(Pakistani_Chicken_with_Tomato_and_Peppers)",
    title: "Chicken Karahi (Pakistani Chicken with Tomato and Peppers)",
    cuisine: "Pakistani",
  },
  {
    page: "Cookbook:Simple_Biryani",
    title: "Simple Biryani",
    cuisine: "South Asian",
    printClassification: true,
  },
  {
    page: "Cookbook:Traditional_Pilau_Rice",
    title: "Traditional Pilau Rice",
    cuisine: "South Asian",
  },
  {
    page: "Cookbook:Khichdi_(South_Asian_Rice_and_Lentils)",
    title: "Khichdi (South Asian Rice and Lentils)",
    cuisine: "South Asian",
  },
  {
    page: "Cookbook:Tadka_Dhal_(Spiced_Lentil_Curry)",
    title: "Tadka Dhal (Spiced Lentil Curry)",
    cuisine: "South Asian",
  },
  {
    page: "Cookbook:Cholley_(Chickpea_Curry)",
    title: "Cholley (Chickpea Curry)",
    cuisine: "South Asian",
  },
  {
    page: "Cookbook:Potato_Curry_(Aloo_Masala)",
    title: "Potato Curry (Aloo Masala)",
    cuisine: "South Asian",
  },
  {
    page: "Cookbook:Potato_and_Cauliflower_Curry_(Aloo_Gobi)",
    title: "Potato and Cauliflower Curry (Aloo Gobi)",
    cuisine: "South Asian",
  },
  {
    page: "Cookbook:Aloo_Tikki_(Spiced_Potato_Patties)",
    title: "Aloo Tikki (Spiced Potato Patties)",
    cuisine: "South Asian",
  },
  {
    page: "Cookbook:Sindhi_Raitha",
    title: "Sindhi Raitha",
    cuisine: "Pakistani (Sindhi)",
  },
  {
    page: "Cookbook:Masala_Chai_I",
    title: "Masala Chai",
    cuisine: "South Asian",
  },
  {
    page: "Cookbook:Basic_Omelet",
    title: "Basic Omelet",
    cuisine: "International",
  },
  {
    page: "Cookbook:Fried_Rice_(Vegetarian)",
    title: "Vegetarian Fried Rice",
    cuisine: "East Asian",
  },
  {
    page: "Cookbook:Spaghetti_Aglio_e_Olio",
    title: "Spaghetti Aglio e Olio",
    cuisine: "Italian",
  },
  {
    page: "Cookbook:Grilled_Cheese_Sandwich",
    title: "Grilled Cheese Sandwich",
    cuisine: "American",
  },
  {
    page: "Cookbook:French_Toast",
    title: "French Toast",
    cuisine: "International",
    printClassification: true,
  },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(retryAfterHeader, attempt) {
  if (retryAfterHeader) {
    const seconds = Number(retryAfterHeader);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.ceil(seconds * 1000);
    }
    const retryDate = Date.parse(retryAfterHeader);
    if (!Number.isNaN(retryDate)) {
      const diff = retryDate - Date.now();
      if (diff > 0) return diff;
    }
  }
  return 5000 * 2 ** (attempt - 1);
}

function loadMongoUriFromEnvLocal() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return "";

  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (trimmed.startsWith("MONGODB_URI=")) {
      return trimmed
        .slice("MONGODB_URI=".length)
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
  return "";
}

function cleanWikiMarkup(text) {
  return String(text || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/\{\{frac\|(\d+)\|(\d+)\|(\d+)\}\}/gi, "$1 $2/$3")
    .replace(/\{\{frac\|(\d+)\|(\d+)\}\}/gi, "$1/$2")
    .replace(/\{\{units\|([^|{}]+)(?:\|[^{}]*)?\}\}/gi, "$1")
    .replace(/\{\{temp\|([^|{}]+)\|([^|{}]+)\}\}/gi, "$1°$2")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts lines inside a section while preserving any subsection headings
 * (e.g. === Optional ===) so ingredient classification follows the source page.
 */
function extractSectionWithSubheadings(wikitext, headingPattern) {
  const lines = wikitext.split(/\r?\n/);
  let capturing = false;
  let captureLevel = 2;
  let currentSubheading = "";
  const captured = [];

  for (const line of lines) {
    const headingMatch = line.match(/^(={2,4})\s*([^=]+?)\s*\1\s*$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const title = headingMatch[2].trim();

      if (capturing) {
        if (level <= captureLevel) break;
        currentSubheading = title;
        continue;
      }

      if (headingPattern.test(title)) {
        capturing = true;
        captureLevel = level;
        currentSubheading = "";
      }
      continue;
    }

    if (capturing) {
      // Also recognize bold/semicolon subsection headers like "; Optional toppings" or "'''Optional'''"
      const pseudoSub = line.match(
        /^(?:;\s*|'''\s*)([^'\n:]{3,50})(?:\s*'''|\s*:)?\s*$/
      );
      if (pseudoSub && !/^\s*[*#]/.test(line)) {
        currentSubheading = cleanWikiMarkup(pseudoSub[1]);
        continue;
      }

      captured.push({ line, subheading: currentSubheading });
    }
  }
  return captured;
}

function parseRecipeWikitext(wikitext) {
  const ingEntries = extractSectionWithSubheadings(wikitext, /^ingredients/i);
  const stepEntries = extractSectionWithSubheadings(
    wikitext,
    /^(procedure|directions|preparation|method|instructions|steps)/i
  );

  const ingredients = [];
  for (const { line, subheading } of ingEntries) {
    if (!/^\s*[*#]+\s*\S/.test(line)) continue;
    const raw = cleanWikiMarkup(line.replace(/^\s*[*#]+\s*/, ""));
    if (!raw || raw.length < 2) continue;
    ingredients.push(...splitCompoundIngredientLine(raw, subheading));
  }

  const steps = [];
  for (const { line } of stepEntries) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^\s*[*#]+\s*\S/.test(trimmed)) {
      const cleaned = cleanWikiMarkup(trimmed.replace(/^\s*[*#]+\s*/, ""));
      if (cleaned.length >= 6) steps.push(cleaned);
    } else if (!trimmed.startsWith("[[File:") && !trimmed.startsWith("|")) {
      const cleaned = cleanWikiMarkup(trimmed);
      if (cleaned.length >= 15) steps.push(cleaned);
    }
  }

  return { ingredients, steps };
}

async function fetchWikibooksWikitext(page) {
  const url = `https://en.wikibooks.org/w/api.php?action=parse&page=${encodeURIComponent(
    page
  )}&prop=wikitext&format=json&redirects=1`;

  for (let attempt = 0; attempt <= MAX_429_RETRIES; attempt += 1) {
    const res = await fetch(url, {
      headers: {
        "User-Agent": WIKIBOOKS_USER_AGENT,
        Accept: "application/json",
      },
    });

    if (res.status === 429) {
      if (attempt < MAX_429_RETRIES) {
        const waitMs = parseRetryAfterMs(
          res.headers.get("retry-after"),
          attempt + 1
        );
        console.warn(
          `HTTP 429 on ${page}. Waiting ${(waitMs / 1000).toFixed(1)}s before retry ${attempt + 1}/${MAX_429_RETRIES}...`
        );
        await sleep(waitMs);
        continue;
      }
      throw new Error("HTTP 429 (rate limit persisted after 3 retries)");
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    if (data.error) {
      throw new Error(data.error.info || "Wikibooks API error");
    }

    return data?.parse?.wikitext?.["*"] || "";
  }

  throw new Error("HTTP 429");
}

const RecipeIngredientSchema = new mongoose.Schema(
  {
    raw: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, required: true, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ["required", "optional", "pantry_staple"],
      default: "required",
    },
    alternatives: { type: [String], default: [] },
  },
  { _id: false }
);

const RecipeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    cuisine: { type: String, required: true, trim: true },
    ingredients: { type: [RecipeIngredientSchema], required: true },
    steps: { type: [String], required: true },
    tags: { type: [String], default: [] },
    sourceName: { type: String, required: true, trim: true },
    sourceUrl: { type: String, required: true, unique: true, trim: true },
    license: { type: String, required: true, trim: true },
    attributionNote: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

const Recipe = mongoose.models.Recipe || mongoose.model("Recipe", RecipeSchema);

async function run() {
  const mongoUri = loadMongoUriFromEnvLocal();
  if (!mongoUri) {
    console.error("MONGODB_URI is missing. Set it in .env.local first.");
    process.exit(1);
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  console.log("Connected to MongoDB Atlas. Fetching approved Wikibooks pages...\n");

  let seeded = 0;
  const skipped = [];

  for (let i = 0; i < APPROVED_WIKIBOOKS_RECIPES.length; i += 1) {
    const entry = APPROVED_WIKIBOOKS_RECIPES[i];
    if (i > 0) {
      await sleep(REQUEST_DELAY_MS);
    }

    const sourceUrl = `https://en.wikibooks.org/wiki/${entry.page}`;
    try {
      const wikitext = await fetchWikibooksWikitext(entry.page);
      const { ingredients, steps } = parseRecipeWikitext(wikitext);

      if (ingredients.length === 0) {
        skipped.push({ title: entry.title, reason: "No ingredient list found on page" });
        console.warn(`SKIPPED: ${entry.title} — No ingredient list found on page.`);
        continue;
      }

      if (steps.length === 0) {
        skipped.push({ title: entry.title, reason: "No steps/procedure found on page" });
        console.warn(`SKIPPED: ${entry.title} — No steps/procedure found on page.`);
        continue;
      }

      const tags = [entry.cuisine.toLowerCase()];
      if (entry.cuisine.toLowerCase().includes("pakistani")) {
        tags.push("pakistani");
      }

      await Recipe.findOneAndUpdate(
        { sourceUrl },
        {
          $set: {
            title: entry.title,
            cuisine: entry.cuisine,
            ingredients,
            steps,
            tags,
            sourceName: "Wikibooks Cookbook",
            sourceUrl,
            license: "CC BY-SA 4.0",
            attributionNote:
              "Adapted from Wikibooks Cookbook (CC BY-SA 4.0).",
          },
        },
        { upsert: true, returnDocument: "after" }
      );

      seeded += 1;
      const reqCount = ingredients.filter((x) => x.role === "required").length;
      const optCount = ingredients.filter((x) => x.role === "optional").length;
      const stapleCount = ingredients.filter((x) => x.role === "pantry_staple").length;
      console.log(
        `SEEDED: ${entry.title} (${entry.cuisine}) — ${reqCount} required, ${optCount} optional, ${stapleCount} pantry staples, ${steps.length} steps`
      );

      if (entry.printClassification) {
        console.log(`  Raw fetched lines for ${entry.title}:`);
        for (const ing of ingredients) {
          console.log(`    [${ing.role}] "${ing.raw}" -> clean: "${ing.name}"`);
        }
      }
    } catch (error) {
      skipped.push({ title: entry.title, reason: error.message });
      console.warn(`SKIPPED: ${entry.title} — Could not read page (${error.message}).`);
    }
  }

  console.log(`\nDone! Seeded ${seeded} recipes. Skipped ${skipped.length}.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
