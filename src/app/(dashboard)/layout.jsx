import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";

export default async function DashboardLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-4xl px-4 pb-24 pt-6 sm:px-8 md:ml-64 md:pb-12 md:pt-10">
        {children}
      </main>
    </div>
  );
}
