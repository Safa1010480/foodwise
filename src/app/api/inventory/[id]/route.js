import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { InventoryItem } from "@/models/InventoryItem";
import { WasteLog } from "@/models/WasteLog";
import {
  formatZodError,
  inventoryRemoveSchema,
  inventoryUpdateSchema,
} from "@/lib/validators";
import { resolveStorage } from "@/lib/storage";
import {
  getExpiryStatus,
  getTodayInPakistan,
  parseDateOnlyToUtcNoon,
  toDateString,
} from "@/lib/dates";

function serializeItem(doc, todayStr) {
  const expiryDate = toDateString(doc.expiryDate);
  const expiry = getExpiryStatus(expiryDate, todayStr);

  return {
    id: String(doc._id),
    name: doc.name,
    quantity: doc.quantity,
    unit: doc.unit,
    category: doc.category,
    storage: resolveStorage(doc),
    expiryDate,
    isExpiryEstimated: Boolean(doc.isExpiryEstimated),
    expiryStatus: expiry.status,
    daysLeft: expiry.daysLeft,
    expiryLabel: expiry.label,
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
    return NextResponse.json({ error: "Invalid item ID." }, { status: 400 });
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

  const parsed = inventoryUpdateSchema.safeParse(body);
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
  if (parsed.data.storage !== undefined) {
    updateFields.storage = parsed.data.storage;
  }
  if (parsed.data.expiryDate !== undefined) {
    updateFields.expiryDate = parseDateOnlyToUtcNoon(parsed.data.expiryDate);
    updateFields.isExpiryEstimated = false;
  }
  if (parsed.data.isExpiryEstimated !== undefined) {
    updateFields.isExpiryEstimated = parsed.data.isExpiryEstimated;
  }

  try {
    await dbConnect();
    const updated = await InventoryItem.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: updateFields },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Inventory item not found." },
        { status: 404 }
      );
    }

    const todayStr = getTodayInPakistan();
    return NextResponse.json(
      { item: serializeItem(updated, todayStr) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not update item. Please try again." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid item ID." }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  let payload = {
    outcome: searchParams.get("outcome") || "delete",
    reason: searchParams.get("reason") || "",
  };

  // Also allow outcome & reason in a JSON body if provided
  try {
    const text = await request.text();
    if (text) {
      const json = JSON.parse(text);
      payload = {
        outcome: json.outcome ?? payload.outcome,
        reason: json.reason ?? payload.reason,
      };
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = inventoryRemoveSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { outcome, reason } = parsed.data;

  try {
    await dbConnect();
    const deleted = await InventoryItem.findOneAndDelete({
      _id: id,
      userId: user.id,
    }).lean();

    if (!deleted) {
      return NextResponse.json(
        { error: "Inventory item not found." },
        { status: 404 }
      );
    }

    let logged = false;
    if (outcome === "consumed" || outcome === "wasted") {
      await WasteLog.create({
        userId: user.id,
        itemName: deleted.name,
        category: deleted.category || "Other",
        quantity: deleted.quantity,
        unit: deleted.unit || "pcs",
        outcome,
        reason:
          reason || (outcome === "consumed" ? "Used in meal" : "Expired"),
      });
      logged = true;
    }

    return NextResponse.json(
      {
        deletedId: id,
        outcome,
        logged,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not remove item. Please try again." },
      { status: 500 }
    );
  }
}
