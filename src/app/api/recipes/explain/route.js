import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { consumeAiQuota, refundAiQuota } from "@/lib/rateLimit";
import { rankRecipesForUser } from "@/lib/recipeRanker";
import { explainRecipeWithGemini } from "@/lib/aiRecipeHelper";
import { formatZodError, recipeIdSchema } from "@/lib/validators";
import { Recipe } from "@/models/Recipe";
import { InventoryItem } from "@/models/InventoryItem";
import { getExpiryStatus, getTodayInPakistan } from "@/lib/dates";

export const maxDuration = 60;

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

  const parsed = recipeIdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { recipeId } = parsed.data;
  if (!mongoose.Types.ObjectId.isValid(recipeId)) {
    return NextResponse.json({ error: "Invalid recipe ID." }, { status: 400 });
  }

  let quotaConsumed = false;

  try {
    await dbConnect();

    const [recipeDoc, inventoryItems] = await Promise.all([
      Recipe.findById(recipeId).lean(),
      InventoryItem.find({ userId: user.id }).lean(),
    ]);

    if (!recipeDoc) {
      return NextResponse.json({ error: "Recipe not found." }, { status: 404 });
    }

    // Consume 1 slot from the shared 20/day AI quota
    const quota = await consumeAiQuota(user.id);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: `You have reached your daily limit of ${quota.limit} AI requests (shared across photo scan and recipe explanations). Resets midnight PKT.`,
          quota,
        },
        { status: 429 }
      );
    }
    quotaConsumed = true;

    const todayStr = getTodayInPakistan();
    const { recipes: rankedList } = rankRecipesForUser({
      recipes: [recipeDoc],
      inventoryItems,
      preferences: user.preferences || {},
      todayStr,
    });
    const ranked = rankedList[0];

    if (!ranked) {
      return NextResponse.json(
        { error: "This recipe conflicts with your saved food preferences." },
        { status: 400 }
      );
    }

    const activeInventoryNames = inventoryItems
      .filter((item) => getExpiryStatus(item.expiryDate, todayStr).status !== "expired")
      .map((item) => `${item.name} (${item.quantity} ${item.unit})`);

    const { modelName, explanation } = await explainRecipeWithGemini({
      recipe: recipeDoc,
      availableIngredients: ranked?.availableIngredients || [],
      missingIngredients: ranked?.missingIngredients || [],
      inventoryNames: activeInventoryNames,
      preferences: user.preferences || {},
    });

    return NextResponse.json(
      {
        recipeId,
        modelName,
        explanation,
        quota,
      },
      { status: 200 }
    );
  } catch (error) {
    if (quotaConsumed) {
      try {
        await refundAiQuota(user.id);
      } catch {
        // Best-effort refund
      }
    }

    if (error?.code === "AI_TIMEOUT") {
      return NextResponse.json({ error: error.message }, { status: 504 });
    }
    if (
      error?.code === "AI_INVALID_OUTPUT" ||
      error?.code === "AI_UPSTREAM_ERROR"
    ) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    if (error?.code === "AI_NOT_CONFIGURED") {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    return NextResponse.json(
      { error: "Could not generate an AI explanation right now." },
      { status: 500 }
    );
  }
}
