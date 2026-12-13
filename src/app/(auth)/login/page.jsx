import Link from "next/link";
import LoginForm from "@/components/LoginForm";

export const metadata = {
  title: "Sign In — FoodWise",
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const rawNext = typeof params?.next === "string" ? params.next : "";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/inventory";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-forest hover:text-forest-light"
      >
        <span aria-hidden="true">←</span> Back to FoodWise
      </Link>

      <section className="rounded-3xl border border-sage-soft bg-white/90 p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage">
          Welcome back
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-forest-dark">
          Sign in
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Access your private hostel kitchen and saved food preferences.
        </p>

        <LoginForm nextPath={safeNext} />
      </section>
    </main>
  );
}
