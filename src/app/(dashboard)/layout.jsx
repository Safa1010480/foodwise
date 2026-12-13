import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { InventoryItem } from "@/models/InventoryItem";
import { getExpiryStatus, getTodayInPakistan } from "@/lib/dates";
import DashboardShell from "@/components/DashboardShell";

export default async function DashboardLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  let initialAlertCount = 0;
  try {
    await dbConnect();
    const todayStr = getTodayInPakistan();
    const docs = await InventoryItem.find({ userId: user.id })
      .select("expiryDate")
      .lean();

    for (const doc of docs) {
      const { status } = getExpiryStatus(doc.expiryDate, todayStr);
      if (status === "expired" || status === "expiring_soon") {
        initialAlertCount += 1;
      }
    }
  } catch {
    initialAlertCount = 0;
  }

  return (
    <DashboardShell user={user} initialAlertCount={initialAlertCount}>
      {children}
    </DashboardShell>
  );
}
