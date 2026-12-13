import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ShoppingClient from "@/components/ShoppingClient";

export const metadata = {
  title: "Shopping List — FoodWise",
};

export default async function ShoppingPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/shopping");
  }

  return <ShoppingClient />;
}
