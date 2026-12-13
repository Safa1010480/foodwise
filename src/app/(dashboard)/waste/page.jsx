import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import WasteClient from "@/components/WasteClient";

export const metadata = {
  title: "Waste Dashboard — FoodWise",
};

export default async function WastePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/waste");
  }

  return <WasteClient />;
}
