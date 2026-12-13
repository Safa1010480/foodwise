import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import MealPlanClient from "@/components/MealPlanClient";

export const metadata = {
  title: "Weekly Meal Plan — FoodWise",
};

export default async function MealPlanPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/meal-plan");
  }

  return <MealPlanClient />;
}
