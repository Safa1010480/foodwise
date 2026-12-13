import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import InventoryClient from "@/components/InventoryClient";

export const metadata = {
  title: "Kitchen Shelves — FoodWise",
};

export default async function InventoryPage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/inventory");
  }

  const params = await searchParams;
  const initialOpenAdd = params?.add === "1";
  const initialStorage =
    typeof params?.storage === "string" ? params.storage : "All";

  return (
    <InventoryClient
      initialOpenAdd={initialOpenAdd}
      initialStorage={initialStorage}
    />
  );
}
