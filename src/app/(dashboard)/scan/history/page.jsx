import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ScanHistoryClient from "@/components/ScanHistoryClient";

export const metadata = {
  title: "Scan History — FoodWise",
};

export default async function ScanHistoryPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/scan/history");
  }

  return <ScanHistoryClient />;
}
