import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AlertsClient from "@/components/AlertsClient";

export const metadata = {
  title: "Expiry Alerts — FoodWise",
};

export default async function AlertsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return <AlertsClient />;
}
