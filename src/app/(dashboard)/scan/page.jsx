import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { dbConnect } from "@/lib/db";
import { getAiQuotaStatus } from "@/lib/rateLimit";
import ScanClient from "@/components/ScanClient";

export const metadata = {
  title: "Grocery Photo Scanner — FoodWise",
};

export default async function ScanPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/scan");
  }

  await dbConnect();
  const initialQuota = await getAiQuotaStatus(user.id);

  return <ScanClient initialQuota={initialQuota} />;
}
