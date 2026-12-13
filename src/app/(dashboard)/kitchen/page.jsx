import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { InventoryItem } from "@/models/InventoryItem";
import { MealPlan } from "@/models/MealPlan";
import {
  getExpiryStatus,
  getTodayInPakistan,
  getWeekDays,
  getWeekStartInPakistan,
  toDateString,
} from "@/lib/dates";
import { resolveStorage } from "@/lib/storage";
import KitchenDashboard from "@/components/KitchenDashboard";

export const metadata = {
  title: "Inside Your Kitchen — FoodWise",
};

export default async function KitchenPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/kitchen");
  }

  await dbConnect();
  const todayStr = getTodayInPakistan();
  const weekStart = getWeekStartInPakistan(todayStr);
  const todayMeta = getWeekDays(weekStart).find((d) => d.dateStr === todayStr);

  const [docs, planDoc] = await Promise.all([
    InventoryItem.find({ userId: user.id })
      .sort({ expiryDate: 1, createdAt: -1 })
      .lean(),
    MealPlan.findOne({ userId: user.id, weekStart }).lean(),
  ]);

  const items = docs.map((doc) => {
    const expiryDate = toDateString(doc.expiryDate);
    const info = getExpiryStatus(expiryDate, todayStr);

    return {
      id: String(doc._id),
      name: doc.name,
      quantity: doc.quantity,
      unit: doc.unit,
      category: doc.category,
      storage: resolveStorage(doc),
      expiryDate,
      expiryStatus: info.status,
      daysLeft: info.daysLeft,
      expiryLabel: info.label,
    };
  });

  const todayEntries = (planDoc?.entries || [])
    .filter((e) => e.day === todayMeta?.key)
    .map((e) => ({
      id: String(e._id),
      slot: e.slot,
      entryType: e.entryType || "recipe",
      recipeTitle: e.recipeTitle,
    }));

  return (
    <KitchenDashboard
      user={user}
      initialItems={items}
      todayMenu={{
        dayLabel: todayMeta?.fullLabel || "Today",
        shortDate: todayMeta?.shortDate || "",
        entries: todayEntries,
      }}
    />
  );
}
