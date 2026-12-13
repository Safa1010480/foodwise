import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import RecipesClient from "@/components/RecipesClient";

export const metadata = {
  title: "Recipes — FoodWise",
};

export default async function RecipesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/recipes");
  }

  return <RecipesClient />;
}
