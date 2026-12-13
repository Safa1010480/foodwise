import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { WasteLog } from "@/models/WasteLog";
import {
  PAKISTAN_TIMEZONE,
  addDaysToDateString,
  getTodayInPakistan,
} from "@/lib/dates";

function toPakistanDateKey(dateValue) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PAKISTAN_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(dateValue));
}

function getLastNMonthKeys(todayStr, count = 6) {
  const [year, month] = todayStr.split("-").map(Number);
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(year, month - 1 - i, 1));
    const key = d.toISOString().slice(0, 7); // "YYYY-MM"
    const label = new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      month: "short",
    }).format(d);
    months.push({ key, label, consumed: 0, wasted: 0 });
  }
  return months;
}

function getLast7DayKeys(todayStr) {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const key = addDaysToDateString(todayStr, -i);
    const [y, m, d] = key.split("-").map(Number);
    const label = new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      weekday: "short",
    }).format(new Date(Date.UTC(y, m - 1, d)));
    days.push({ key, label, consumed: 0, wasted: 0 });
  }
  return days;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await dbConnect();
    const todayStr = getTodayInPakistan();

    const logs = await WasteLog.find({ userId: user.id })
      .sort({ loggedAt: -1 })
      .lean();

    let totalConsumed = 0;
    let totalWasted = 0;

    const weekly = getLast7DayKeys(todayStr);
    const weeklyMap = new Map(weekly.map((d) => [d.key, d]));

    const monthly = getLastNMonthKeys(todayStr, 6);
    const monthlyMap = new Map(monthly.map((m) => [m.key, m]));

    // Track most wasted items by normalized name
    const wastedByItem = new Map();

    for (const log of logs) {
      const outcome = log.outcome;
      if (outcome === "consumed") totalConsumed += 1;
      else if (outcome === "wasted") totalWasted += 1;

      const dateKey = toPakistanDateKey(log.loggedAt);
      const monthKey = dateKey.slice(0, 7);

      const dayBucket = weeklyMap.get(dateKey);
      if (dayBucket) {
        if (outcome === "consumed") dayBucket.consumed += 1;
        else if (outcome === "wasted") dayBucket.wasted += 1;
      }

      const monthBucket = monthlyMap.get(monthKey);
      if (monthBucket) {
        if (outcome === "consumed") monthBucket.consumed += 1;
        else if (outcome === "wasted") monthBucket.wasted += 1;
      }

      if (outcome === "wasted") {
        const key = (log.itemName || "Unknown").trim().toLowerCase();
        const existing = wastedByItem.get(key) || {
          name: log.itemName,
          count: 0,
          reasons: {},
        };
        existing.count += 1;
        const reason = (log.reason || "Unspecified").trim();
        existing.reasons[reason] = (existing.reasons[reason] || 0) + 1;
        wastedByItem.set(key, existing);
      }
    }

    const totalLogged = totalConsumed + totalWasted;
    const wasteRatePercent =
      totalLogged > 0 ? Math.round((totalWasted / totalLogged) * 100) : null;

    const mostWasted = [...wastedByItem.values()]
      .map((entry) => {
        const topReason =
          Object.entries(entry.reasons).sort((a, b) => b[1] - a[1])[0]?.[0] ||
          "Unspecified";
        return {
          name: entry.name,
          count: entry.count,
          topReason,
        };
      })
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 8);

    const recentLogs = logs.slice(0, 12).map((log) => ({
      id: String(log._id),
      itemName: log.itemName,
      category: log.category || "Other",
      quantity: log.quantity,
      unit: log.unit || "pcs",
      outcome: log.outcome,
      reason: log.reason || "",
      loggedAt: log.loggedAt ? new Date(log.loggedAt).toISOString() : null,
    }));

    return NextResponse.json(
      {
        summary: {
          totalConsumed,
          totalWasted,
          totalLogged,
          wasteRatePercent,
        },
        weekly,
        monthly,
        mostWasted,
        recentLogs,
        todayInPakistan: todayStr,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load your waste dashboard. Please try again." },
      { status: 500 }
    );
  }
}
