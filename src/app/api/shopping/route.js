import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ShoppingItem } from "@/models/ShoppingItem";
import { analyzeProductPlacement } from "@/lib/storage";
import { isNonHalalText } from "@/lib/recipeRanker";
import {
  formatZodError,
  shoppingBatchSchema,
  shoppingItemSchema,
} from "@/lib/validators";

function serializeShoppingItem(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    quantity: doc.quantity,
    unit: doc.unit,
    category: doc.category || "Other",
    isBought: Boolean(doc.isBought),
    sourceRecipeTitle: doc.sourceRecipeTitle || "",
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await dbConnect();
    const docs = await ShoppingItem.find({ userId: user.id })
      .sort({ isBought: 1, createdAt: -1 })
      .lean();

    return NextResponse.json(
      { items: docs.map(serializeShoppingItem) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load your shopping list." },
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

  const isBatch = Array.isArray(body?.items);
  const parsed = isBatch
    ? shoppingBatchSchema.safeParse(body)
    : shoppingItemSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const incoming = isBatch ? parsed.data.items : [parsed.data];

  try {
    await dbConnect();

    // Avoid duplicating items already waiting on the user's unbought shopping list
    const existingUnbought = await ShoppingItem.find({
      userId: user.id,
      isBought: false,
    })
      .select("normalizedName")
      .lean();

    const isHalalUser = user.preferences?.dietary === "halal";
    const existingSet = new Set(existingUnbought.map((i) => i.normalizedName));
    const toInsert = [];
    let skippedCount = 0;

    for (const item of incoming) {
      if (isHalalUser && isNonHalalText(item.name)) {
        if (!isBatch) {
          return NextResponse.json(
            {
              error:
                "Non-halal items (such as bacon, ham, pork, or alcohol) cannot be added while Halal is selected.",
            },
            { status: 400 }
          );
        }
        skippedCount += 1;
        continue;
      }
      const normalizedName = item.name.toLowerCase();
      if (existingSet.has(normalizedName)) {
        skippedCount += 1;
        continue;
      }
      existingSet.add(normalizedName);
      const autoCategory =
        item.category && item.category !== "Other"
          ? item.category
          : analyzeProductPlacement(item.name).category;

      toInsert.push({
        userId: user.id,
        name: item.name,
        normalizedName,
        quantity: item.quantity,
        unit: item.unit,
        category: autoCategory,
        isBought: false,
        sourceRecipeTitle: item.sourceRecipeTitle || "",
      });
    }

    const created =
      toInsert.length > 0 ? await ShoppingItem.insertMany(toInsert) : [];

    return NextResponse.json(
      {
        addedCount: created.length,
        skippedCount,
        items: created.map(serializeShoppingItem),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not add items to your shopping list." },
      { status: 500 }
    );
  }
}
