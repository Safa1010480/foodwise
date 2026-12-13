import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { InventoryItem } from "@/models/InventoryItem";
import {
  INVENTORY_CATEGORIES,
  STORAGE_OPTIONS,
  formatZodError,
  inventoryBatchSchema,
  inventoryItemSchema,
} from "@/lib/validators";
import {
  analyzeProductPlacement,
  resolveStorage,
  suggestStorageFromCategory,
} from "@/lib/storage";
import {
  getExpiryStatus,
  getTodayInPakistan,
  parseDateOnlyToUtcNoon,
  toDateString,
} from "@/lib/dates";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "").trim();
  const storage = (searchParams.get("storage") || "").trim().toLowerCase();
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const rawLimit = Number.parseInt(searchParams.get("limit") || "10", 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : 10;

  const filter = { userId: user.id };

  if (q) {
    filter.normalizedName = {
      $regex: escapeRegex(q.toLowerCase()),
      $options: "i",
    };
  }

  if (category && category !== "All" && INVENTORY_CATEGORIES.includes(category)) {
    filter.category = category;
  }

  // Include legacy items without a stored `storage` field via their category suggestion
  if (storage && STORAGE_OPTIONS.includes(storage)) {
    const impliedCategories = INVENTORY_CATEGORIES.filter(
      (cat) => suggestStorageFromCategory(cat) === storage
    );
    filter.$or = [
      { storage },
      { storage: { $exists: false }, category: { $in: impliedCategories } },
      { storage: null, category: { $in: impliedCategories } },
    ];
  }

  try {
    await dbConnect();
    const todayStr = getTodayInPakistan();

    const [total, docs, allExpiryDocs] = await Promise.all([
      InventoryItem.countDocuments(filter),
      InventoryItem.find(filter)
        .sort({ expiryDate: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      InventoryItem.find({ userId: user.id }).select("expiryDate").lean(),
    ]);

    let expiredCount = 0;
    let expiringSoonCount = 0;

    for (const item of allExpiryDocs) {
      const info = getExpiryStatus(item.expiryDate, todayStr);
      if (info.status === "expired") expiredCount += 1;
      else if (info.status === "expiring_soon") expiringSoonCount += 1;
    }

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json(
      {
        items: docs.map((doc) => serializeItem(doc, todayStr)),
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
        summary: {
          totalItems: allExpiryDocs.length,
          expiredCount,
          expiringSoonCount,
          todayInPakistan: todayStr,
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load your kitchen inventory. Please try again." },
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
    ? inventoryBatchSchema.safeParse(body)
    : inventoryItemSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const itemsToCreate = isBatch ? parsed.data.items : [parsed.data];

  try {
    await dbConnect();
    const todayStr = getTodayInPakistan();

    const docsToInsert = itemsToCreate.map((item) => {
      const analyzed = analyzeProductPlacement(item.name, item.category);
      const category =
        item.category && item.category !== "Other"
          ? item.category
          : analyzed.category;
      const storage =
        item.storage ||
        (analyzed.matched
          ? analyzed.storage
          : suggestStorageFromCategory(category));

      return {
        userId: user.id,
        name: item.name,
        normalizedName: item.name.toLowerCase(),
        quantity: item.quantity,
        unit: item.unit,
        category,
        storage,
        expiryDate: parseDateOnlyToUtcNoon(item.expiryDate),
        isExpiryEstimated: Boolean(item.isExpiryEstimated),
      };
    });

    const created = await InventoryItem.insertMany(docsToInsert);
    const serialized = created.map((doc) => serializeItem(doc, todayStr));

    return NextResponse.json(
      isBatch ? { items: serialized } : { item: serialized[0] },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not save inventory item. Please try again." },
      { status: 500 }
    );
  }
}
