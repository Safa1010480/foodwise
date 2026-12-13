import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { MealPlan } from "@/models/MealPlan";
import { Recipe } from "@/models/Recipe";
import { InventoryItem } from "@/models/InventoryItem";
import { isNonHalalText, rankRecipesForUser } from "@/lib/recipeRanker";
import {
  dateStringSchema,
  formatZodError,
  mealPlanEntrySchema,
  mealPlanRemoveSchema,
} from "@/lib/validators";
import {
  getTodayInPakistan,
  getWeekDays,
  getWeekStartInPakistan,
} from "@/lib/dates";

function serializeEntries(entries = []) {
  return entries.map((e) => ({
    id: String(e._id),
    day: e.day,
    slot: e.slot,
    entryType: e.entryType || "recipe",
    recipeId: e.recipeId ? String(e.recipeId) : null,
    recipeTitle: e.recipeTitle,
    cuisine: e.cuisine || "",
  }));
}

function collectMissingForWeek(entries, rankedRecipesById) {
  const missingMap = new Map();

  for (const entry of entries) {
    // Skipped meals and leftovers do not require buying new ingredients
    if ((entry.entryType || "recipe") !== "recipe" || !entry.recipeId) {
      continue;
    }
    const ranked = rankedRecipesById.get(String(entry.recipeId));
    if (!ranked) continue;

    for (const ing of ranked.missingIngredients || []) {
      const key = ing.name.toLowerCase();
      if (!missingMap.has(key)) {
        missingMap.set(key, {
          name: ing.name,
          forRecipes: [ranked.title],
        });
      } else {
        const existing = missingMap.get(key);
        if (!existing.forRecipes.includes(ranked.title)) {
          existing.forRecipes.push(ranked.title);
        }
      }
    }
  }

  return [...missingMap.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawWeekStart = (searchParams.get("weekStart") || "").trim();
  const todayStr = getTodayInPakistan();

  let weekStart = getWeekStartInPakistan(todayStr);
  if (rawWeekStart && dateStringSchema.safeParse(rawWeekStart).success) {
    weekStart = getWeekStartInPakistan(rawWeekStart);
  }

  try {
    await dbConnect();

    const [planDoc, recipes, inventoryItems] = await Promise.all([
      MealPlan.findOne({ userId: user.id, weekStart }).lean(),
      Recipe.find({}).lean(),
      InventoryItem.find({ userId: user.id }).lean(),
    ]);

    const { recipes: ranked } = rankRecipesForUser({
      recipes,
      inventoryItems,
      preferences: user.preferences || {},
      todayStr,
    });

    const { recipes: allRanked } = rankRecipesForUser({
      recipes,
      inventoryItems,
      preferences: user.preferences || {},
      todayStr,
    });
    const allRankedById = new Map(allRanked.map((r) => [r.id, r]));

    const entries = serializeEntries(planDoc?.entries || []);
    const missingForWeek = collectMissingForWeek(entries, allRankedById);

    return NextResponse.json(
      {
        weekStart,
        todayInPakistan: todayStr,
        days: getWeekDays(weekStart),
        entries,
        missingForWeek,
        recipes: ranked.map((r) => ({
          id: r.id,
          title: r.title,
          cuisine: r.cuisine,
          matchPercent: r.matchPercent,
          urgentMatches: r.urgentMatches,
        })),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load your weekly meal plan. Please try again." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = mealPlanEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { day, slot, entryType, recipeId, label } = parsed.data;
  const weekStart = getWeekStartInPakistan(parsed.data.weekStart);

  if (entryType === "recipe" && !mongoose.Types.ObjectId.isValid(recipeId)) {
    return NextResponse.json({ error: "Invalid recipe ID." }, { status: 400 });
  }

  try {
    await dbConnect();

    let newEntry;
    if (entryType === "skip") {
      newEntry = {
        day,
        slot,
        entryType: "skip",
        recipeId: null,
        recipeTitle: "Skipped",
        cuisine: "",
      };
    } else if (entryType === "leftovers") {
      newEntry = {
        day,
        slot,
        entryType: "leftovers",
        recipeId: null,
        recipeTitle: label || "Leftovers",
        cuisine: "Leftovers",
      };
    } else {
      const recipe = await Recipe.findById(recipeId)
        .select("title cuisine ingredients")
        .lean();
      if (!recipe) {
        return NextResponse.json(
          { error: "Recipe not found." },
          { status: 404 }
        );
      }

      if (user.preferences?.dietary === "halal") {
        const hasNonHalalRequired =
          isNonHalalText(recipe.title) ||
          (recipe.ingredients || []).some(
            (ing) =>
              (ing.role || "required") === "required" &&
              isNonHalalText(`${ing.name} ${ing.raw}`)
          );
        if (hasNonHalalRequired) {
          return NextResponse.json(
            {
              error:
                "This recipe contains non-halal ingredients and cannot be added while Halal is selected.",
            },
            { status: 400 }
          );
        }
      }
      newEntry = {
        day,
        slot,
        entryType: "recipe",
        recipeId: recipe._id,
        recipeTitle: recipe.title,
        cuisine: recipe.cuisine || "",
      };
    }

    let plan = await MealPlan.findOne({ userId: user.id, weekStart });
    if (!plan) {
      plan = await MealPlan.create({
        userId: user.id,
        weekStart,
        entries: [newEntry],
      });
    } else {
      // Replace any existing meal in the same day + slot
      plan.entries = plan.entries.filter(
        (e) => !(e.day === day && e.slot === slot)
      );
      plan.entries.push(newEntry);
      await plan.save();
    }

    return NextResponse.json(
      { weekStart, entries: serializeEntries(plan.entries) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not save meal to your plan. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = mealPlanRemoveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { entryId } = parsed.data;
  const weekStart = getWeekStartInPakistan(parsed.data.weekStart);

  if (!mongoose.Types.ObjectId.isValid(entryId)) {
    return NextResponse.json({ error: "Invalid entry ID." }, { status: 400 });
  }

  try {
    await dbConnect();

    const updated = await MealPlan.findOneAndUpdate(
      { userId: user.id, weekStart },
      { $pull: { entries: { _id: entryId } } },
      { returnDocument: "after" }
    ).lean();

    return NextResponse.json(
      { weekStart, entries: serializeEntries(updated?.entries || []) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not remove meal from your plan." },
      { status: 500 }
    );
  }
}
