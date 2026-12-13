import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { MealPlan } from "@/models/MealPlan";
import { Recipe } from "@/models/Recipe";
import { InventoryItem } from "@/models/InventoryItem";
import { ShoppingItem } from "@/models/ShoppingItem";
import { analyzeProductPlacement } from "@/lib/storage";
import { isNonHalalText, rankRecipesForUser } from "@/lib/recipeRanker";
import { formatZodError, mealPlanToShoppingSchema } from "@/lib/validators";
import { getTodayInPakistan, getWeekStartInPakistan } from "@/lib/dates";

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

  const parsed = mealPlanToShoppingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const weekStart = getWeekStartInPakistan(parsed.data.weekStart);
  const overrides = parsed.data.overrides || {};

  try {
    await dbConnect();
    const todayStr = getTodayInPakistan();

    const plan = await MealPlan.findOne({ userId: user.id, weekStart }).lean();
    if (!plan || !plan.entries?.length) {
      return NextResponse.json(
        { error: "No meals planned for this week yet." },
        { status: 400 }
      );
    }

    const plannedRecipeIds = [
      ...new Set(
        plan.entries
          .filter((e) => (e.entryType || "recipe") === "recipe" && e.recipeId)
          .map((e) => String(e.recipeId))
      ),
    ];

    if (plannedRecipeIds.length === 0) {
      return NextResponse.json(
        { addedCount: 0, skippedCount: 0 },
        { status: 200 }
      );
    }

    const [recipes, inventoryItems, existingUnbought] = await Promise.all([
      Recipe.find({ _id: { $in: plannedRecipeIds } }).lean(),
      InventoryItem.find({ userId: user.id }).lean(),
      ShoppingItem.find({ userId: user.id, isBought: false })
        .select("normalizedName")
        .lean(),
    ]);

    const { recipes: ranked } = rankRecipesForUser({
      recipes,
      inventoryItems,
      preferences: user.preferences || {},
      todayStr,
    });

    const isHalalUser = user.preferences?.dietary === "halal";
    const existingSet = new Set(existingUnbought.map((i) => i.normalizedName));
    const toInsert = [];
    let skippedCount = 0;

    for (const r of ranked) {
      for (const ing of r.missingIngredients || []) {
        const finalName = (overrides[ing.name] || ing.name).trim();
        if (isHalalUser && isNonHalalText(finalName)) {
          skippedCount += 1;
          continue;
        }
        const normalizedName = finalName.toLowerCase();
        if (existingSet.has(normalizedName)) {
          skippedCount += 1;
          continue;
        }
        existingSet.add(normalizedName);
        toInsert.push({
          userId: user.id,
          name: finalName,
          normalizedName,
          quantity: 1,
          unit: "pcs",
          category: analyzeProductPlacement(finalName).category,
          isBought: false,
          sourceRecipeTitle: `Week of ${weekStart}`,
        });
      }
    }

    const created =
      toInsert.length > 0 ? await ShoppingItem.insertMany(toInsert) : [];

    return NextResponse.json(
      {
        addedCount: created.length,
        skippedCount,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not add missing ingredients to your shopping list." },
      { status: 500 }
    );
  }
}
