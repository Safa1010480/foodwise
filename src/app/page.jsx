import DatabaseStatusCard from "@/components/DatabaseStatusCard";

const stageHighlights = [
  {
    label: "Palette & Mobile Shell",
    detail: "Forest green, sage, and warm ivory tokens configured for small screens first.",
  },
  {
    label: "Next.js 16 Proxy Ready",
    detail: "Uses src/proxy.js at the network boundary, ready for Stage 2 auth protection.",
  },
  {
    label: "Serverless MongoDB Helper",
    detail: "Cached Mongoose connection in src/lib/db.js with a live /api/health ping.",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-between px-5 py-10 sm:px-8 sm:py-14">
      <div>
        {/* Header mark */}
        <header className="flex items-center justify-between">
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

          <span className="rounded-full border border-sage-soft bg-ivory-warm px-3 py-1 text-xs font-medium text-forest">
            Stage 1
          </span>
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
        </section>

        {/* Live MongoDB Atlas check */}
        <div className="mt-9">
          <DatabaseStatusCard />
        </div>

        {/* Stage 1 checklist */}
        <section className="mt-8 rounded-3xl border border-sage-soft/80 bg-ivory-warm/70 p-6">
          <h2 className="font-serif text-lg font-medium text-forest-dark">
            What is active in Stage 1
          </h2>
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
        Next up in Stage 2: student accounts, login rate limiting, and your food
        preferences profile.
      </footer>
    </main>
  );
}
