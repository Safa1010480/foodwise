import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ShoppingItem } from "@/models/ShoppingItem";
import { formatZodError, shoppingUpdateSchema } from "@/lib/validators";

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

export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid shopping item ID." },
      { status: 400 }
    );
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

  const parsed = shoppingUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const updateFields = {};
  if (parsed.data.name !== undefined) {
    updateFields.name = parsed.data.name;
    updateFields.normalizedName = parsed.data.name.toLowerCase();
  }
  if (parsed.data.quantity !== undefined) {
    updateFields.quantity = parsed.data.quantity;
  }
  if (parsed.data.unit !== undefined) {
    updateFields.unit = parsed.data.unit;
  }
  if (parsed.data.category !== undefined) {
    updateFields.category = parsed.data.category;
  }
  if (parsed.data.isBought !== undefined) {
    updateFields.isBought = parsed.data.isBought;
  }

  try {
    await dbConnect();
    const updated = await ShoppingItem.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: updateFields },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Shopping item not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { item: serializeShoppingItem(updated) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not update shopping item. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: "Invalid shopping item ID." },
      { status: 400 }
    );
  }

  try {
    await dbConnect();
    const deleted = await ShoppingItem.findOneAndDelete({
      _id: id,
      userId: user.id,
    }).lean();

    if (!deleted) {
      return NextResponse.json(
        { error: "Shopping item not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deletedId: id }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Could not delete shopping item. Please try again." },
      { status: 500 }
    );
  }
}
