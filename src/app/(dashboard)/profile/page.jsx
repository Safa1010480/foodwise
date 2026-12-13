import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ProfileForm from "@/components/ProfileForm";

export const metadata = {
  title: "Profile & Preferences — FoodWise",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage">
          Your Kitchen Profile
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-forest-dark">
          Food Preferences
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Personalize your diet, allergies, spice level, and hostel cooking
          setup. Only you can see and edit your account data.
        </p>
      </header>

      <ProfileForm initialUser={user} />
    </div>
  );
}
