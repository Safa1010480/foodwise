import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { InventoryItem } from "@/models/InventoryItem";
import {
  getExpiryStatus,
  getTodayInPakistan,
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

  const docs = await InventoryItem.find({ userId: user.id })
    .sort({ expiryDate: 1, createdAt: -1 })
    .lean();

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

  return <KitchenDashboard user={user} initialItems={items} />;
}
