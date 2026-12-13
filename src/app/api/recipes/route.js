import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getAiQuotaStatus } from "@/lib/rateLimit";
import { rankRecipesForUser } from "@/lib/recipeRanker";
import { Recipe } from "@/models/Recipe";
import { InventoryItem } from "@/models/InventoryItem";
import { FavoriteRecipe } from "@/models/FavoriteRecipe";

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const onlyFavorites = searchParams.get("favorites") === "1";
  const cuisineFilter = (searchParams.get("cuisine") || "").trim();

  try {
    await dbConnect();

    const [recipes, inventoryItems, favoriteDocs, quota] = await Promise.all([
      Recipe.find({}).lean(),
      InventoryItem.find({ userId: user.id }).lean(),
      FavoriteRecipe.find({ userId: user.id }).select("recipeId").lean(),
      getAiQuotaStatus(user.id),
    ]);

    const favoriteIds = new Set(favoriteDocs.map((doc) => String(doc.recipeId)));

    const { recipes: ranked, filteredOutCount } = rankRecipesForUser({
      recipes,
      inventoryItems,
      preferences: user.preferences || {},
      favoriteIds,
    });

    const cuisines = [...new Set(ranked.map((r) => r.cuisine))].sort();

    let visible = ranked;
    if (onlyFavorites) {
      visible = visible.filter((r) => r.isFavorite);
    }
    if (cuisineFilter && cuisineFilter !== "All") {
      visible = visible.filter((r) => r.cuisine === cuisineFilter);
    }

    return NextResponse.json(
      {
        recipes: visible,
        cuisines,
        totalSeeded: recipes.length,
        filteredOutCount,
        quota,
        preferences: user.preferences || {},
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load recipe suggestions. Please try again." },
      { status: 500 }
    );
  }
}
