import Link from "next/link";
import DatabaseStatusCard from "@/components/DatabaseStatusCard";
import { getCurrentUser } from "@/lib/auth";

const stageHighlights = [
  {
    label: "Private Student Accounts",
    detail: "Bcrypt-hashed passwords, HTTP-only JWT cookies, and MongoDB-backed login rate limiting.",
  },
  {
    label: "Two-Layer Route Security",
    detail: "src/proxy.js guards private pages, and every API route verifies the logged-in user directly.",
  },
  {
    label: "Food Preferences Profile",
    detail: "Save your dietary rules, spice level, allergies, dislikes, and hostel cooking equipment.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-between px-5 py-10 sm:px-8 sm:py-14">
      <div>
        {/* Header mark */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-ivory shadow-sm"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </span>
            <div>
              <span className="font-serif text-lg font-semibold tracking-tight text-forest-dark">
                FoodWise
              </span>
              <p className="text-xs text-ink-muted">Hostel Kitchen Companion</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <Link
                href="/profile"
                className="rounded-full bg-forest px-4 py-2 text-xs font-medium text-ivory transition hover:bg-forest-light sm:text-sm"
              >
                Open Profile
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full border border-sage-soft bg-ivory-warm px-4 py-2 text-xs font-medium text-forest transition hover:bg-sage-muted sm:text-sm"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-forest px-4 py-2 text-xs font-medium text-ivory transition hover:bg-forest-light sm:text-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </header>

        {/* Hero */}
        <section className="mt-12 sm:mt-16">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage">
            Less waste · Smarter hostel meals
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-[1.12] tracking-tight text-forest-dark sm:text-5xl">
            Keep track of what is in your shelf before it spoils.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted">
            FoodWise helps hostel students scan groceries, catch expiring
            ingredients early, and cook simple meals with what they already
            have.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {user ? (
              <Link
                href="/profile"
                className="inline-flex items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-medium text-ivory shadow-sm transition hover:bg-forest-light"
              >
                Continue as {user.name}
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-medium text-ivory shadow-sm transition hover:bg-forest-light"
                >
                  Create free account
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-full border border-sage-soft bg-white/80 px-6 py-3 text-sm font-medium text-forest transition hover:bg-sage-muted"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Live MongoDB Atlas check */}
        <div className="mt-9">
          <DatabaseStatusCard />
        </div>

        {/* Stage 2 checklist */}
        <section className="mt-8 rounded-3xl border border-sage-soft/80 bg-ivory-warm/70 p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-medium text-forest-dark">
              What is active in Stage 2
            </h2>
            <span className="rounded-full border border-sage-soft bg-ivory px-3 py-1 text-xs font-medium text-forest">
              Stage 2
            </span>
          </div>
          <ul className="mt-4 space-y-3.5">
            {stageHighlights.map((item) => (
              <li key={item.label} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-forest-light"
                />
                <div className="text-sm">
                  <span className="font-semibold text-forest-dark">
                    {item.label}:
                  </span>{" "}
                  <span className="text-ink-muted">{item.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="mt-12 border-t border-sage-soft/70 pt-6 text-xs text-ink-muted">
        Next up in Stage 3: private kitchen inventory with search, expiry
        badges, and consumed/wasted tracking.
      </footer>
    </main>
  );
}
