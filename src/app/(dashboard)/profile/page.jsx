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
      <header className="flex items-start gap-3">
        <KitchenNotebookDoodle className="mt-1 hidden h-16 w-16 shrink-0 sm:block" />
        <div>
          <p className="font-hand text-xl font-semibold text-rust">
            Your Kitchen Notebook
          </p>
          <h1 className="font-serif text-3xl font-medium text-ink">
            Food Preferences
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Personalize your diet, allergies, spice level, and hostel cooking
            setup. Only you can see and edit your account data.
          </p>
        </div>
      </header>

      <ProfileForm initialUser={user} />
    </div>
  );
}
