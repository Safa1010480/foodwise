import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ProfileForm from "@/components/ProfileForm";
import { KitchenNotebookDoodle } from "@/components/KitchenDoodles";

export const metadata = {
  title: "Kitchen Notebook — FoodWise",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/profile");
  }

  return (
    <div className="space-y-6 animate-doodle-in">
      <header className="flex items-center gap-3">
        <KitchenNotebookDoodle className="hidden h-14 w-14 shrink-0 sm:block" />
        <h1 className="font-serif text-3xl font-medium text-ink">
          Food Preferences
        </h1>
      </header>

      <ProfileForm initialUser={user} />
    </div>
  );
}
