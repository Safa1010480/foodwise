import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { InventoryItem } from "@/models/InventoryItem";
import {
  getExpiryStatus,
  getTodayInPakistan,
  toDateString,
} from "@/lib/dates";

function serializeAlertItem(doc, expiryInfo) {
  return {
    id: String(doc._id),
    name: doc.name,
    quantity: doc.quantity,
    unit: doc.unit,
    category: doc.category,
    expiryDate: toDateString(doc.expiryDate),
    isExpiryEstimated: Boolean(doc.isExpiryEstimated),
    expiryStatus: expiryInfo.status,
    daysLeft: expiryInfo.daysLeft,
    expiryLabel: expiryInfo.label,
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await dbConnect();
    const todayStr = getTodayInPakistan();

    const docs = await InventoryItem.find({ userId: user.id })
      .sort({ expiryDate: 1, createdAt: -1 })
      .lean();

    const expired = [];
    const expiringSoon = [];

    for (const doc of docs) {
      const expiryInfo = getExpiryStatus(doc.expiryDate, todayStr);
      if (expiryInfo.status === "expired") {
        expired.push(serializeAlertItem(doc, expiryInfo));
      } else if (expiryInfo.status === "expiring_soon") {
        expiringSoon.push(serializeAlertItem(doc, expiryInfo));
      }
    }

    return NextResponse.json(
      {
        expired,
        expiringSoon,
        counts: {
          expired: expired.length,
          expiringSoon: expiringSoon.length,
          total: expired.length + expiringSoon.length,
        },
        todayInPakistan: todayStr,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load expiry alerts. Please try again." },
      { status: 500 }
    );
  }
}
