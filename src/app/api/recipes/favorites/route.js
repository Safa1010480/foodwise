import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatZodError, recipeIdSchema } from "@/lib/validators";
import { Recipe } from "@/models/Recipe";
import { FavoriteRecipe } from "@/models/FavoriteRecipe";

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

  try {
    await dbConnect();

    const exists = await Recipe.exists({ _id: recipeId });
    if (!exists) {
      return NextResponse.json({ error: "Recipe not found." }, { status: 404 });
    }

    const removed = await FavoriteRecipe.findOneAndDelete({
      userId: user.id,
      recipeId,
    }).lean();

    if (removed) {
      return NextResponse.json(
        { recipeId, isFavorite: false },
        { status: 200 }
      );
    }

    await FavoriteRecipe.create({
      userId: user.id,
      recipeId,
    });

    return NextResponse.json(
      { recipeId, isFavorite: true },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not update favourite recipe." },
      { status: 500 }
    );
  }
}
