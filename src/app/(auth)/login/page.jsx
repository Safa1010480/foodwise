import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import { KettleDoodle } from "@/components/KitchenDoodles";

export const metadata = {
  title: "Sign In — FoodWise",
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const rawNext = typeof params?.next === "string" ? params.next : "";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/kitchen";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-rust"
      >
        <span aria-hidden="true">←</span> Back to Kitchen Entrance
      </Link>

      <section className="sketch-card-light rounded-3xl p-6 sm:p-8 animate-doodle-in">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Welcome back
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Sign in
            </h1>
          </div>
          <KettleDoodle className="h-14 w-14 shrink-0" />
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          Step back inside your private hostel kitchen and shelf notes.
        </p>

        <LoginForm nextPath={safeNext} />
      </section>
    </main>
  );
}
