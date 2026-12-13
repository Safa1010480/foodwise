import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ShoppingItem } from "@/models/ShoppingItem";
import { InventoryItem } from "@/models/InventoryItem";
import { formatZodError, moveToInventorySchema } from "@/lib/validators";
import { parseDateOnlyToUtcNoon } from "@/lib/dates";
import { suggestStorageFromCategory } from "@/lib/storage";

/**
 * Moves bought shopping items into the user's Kitchen Inventory.
 * Uses atomic findOneAndDelete per item BEFORE inserting into InventoryItem,
 * so even a rapid double-click or duplicate request can NEVER create duplicate items.
 */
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

  const parsed = moveToInventorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  // Deduplicate shoppingItemId within the same payload
  const seenIds = new Set();
  const uniqueEntries = [];
  for (const entry of parsed.data.items) {
    if (!mongoose.Types.ObjectId.isValid(entry.shoppingItemId)) continue;
    if (seenIds.has(entry.shoppingItemId)) continue;
    seenIds.add(entry.shoppingItemId);
    uniqueEntries.push(entry);
  }

  if (uniqueEntries.length === 0) {
    return NextResponse.json(
      { error: "No valid shopping items selected." },
      { status: 400 }
    );
  }

  try {
    await dbConnect();

    const docsToInsert = [];

    for (const entry of uniqueEntries) {
      // Atomic claim: only one concurrent request can ever delete & claim this bought item
      const claimed = await ShoppingItem.findOneAndDelete({
        _id: entry.shoppingItemId,
        userId: user.id,
        isBought: true,
      }).lean();

      if (!claimed) {
        continue;
      }

      const finalName = entry.name || claimed.name;
      docsToInsert.push({
        userId: user.id,
        name: finalName,
        normalizedName: finalName.toLowerCase(),
        quantity: entry.quantity,
        unit: entry.unit,
        category: entry.category,
        storage: entry.storage || suggestStorageFromCategory(entry.category),
        expiryDate: parseDateOnlyToUtcNoon(entry.expiryDate),
        isExpiryEstimated: false,
      });
    }

    const created =
      docsToInsert.length > 0
        ? await InventoryItem.insertMany(docsToInsert)
        : [];

    return NextResponse.json(
      {
        movedCount: created.length,
        movedIds: created.map((doc) => String(doc._id)),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not move bought items to your kitchen. Please try again." },
      { status: 500 }
    );
  }
}
