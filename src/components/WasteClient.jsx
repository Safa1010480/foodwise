"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { WasteJournalDoodle } from "@/components/KitchenDoodles";
import { PAKISTAN_TIMEZONE } from "@/lib/dates";

function formatTimestampPKT(isoString) {
  if (!isoString) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: PAKISTAN_TIMEZONE,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString));
}

function VintageBarChart({ title, subtitle, buckets }) {
  const maxVal = Math.max(
    1,
    ...buckets.map((b) => Math.max(b.consumed || 0, b.wasted || 0))
  );

  return (
    <section className="sketch-card-light rounded-3xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-dashed border-ink/30 pb-3">
        <div>
          <h2 className="font-serif text-xl font-medium text-ink">{title}</h2>
          <p className="text-xs text-ink-muted">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-ink bg-sage-soft" />
            Used
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-ink bg-rust" />
            Wasted
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}>
        {buckets.map((bucket) => {
          const usedHeight =
            bucket.consumed > 0
              ? Math.max(10, Math.round((bucket.consumed / maxVal) * 100))
              : 0;
          const wastedHeight =
            bucket.wasted > 0
              ? Math.max(10, Math.round((bucket.wasted / maxVal) * 100))
              : 0;

          return (
            <div key={bucket.key} className="flex flex-col items-center">
              <div className="flex h-32 w-full items-end justify-center gap-1 border-b border-ink/40 pb-1">
                <div
                  title={`${bucket.label}: ${bucket.consumed} used`}
                  style={{ height: `${usedHeight}%` }}
                  className={`w-3 rounded-t-sm transition-all sm:w-4 ${
                    usedHeight > 0
                      ? "border border-ink bg-sage-soft"
                      : "bg-transparent"
                  }`}
                />
                <div
                  title={`${bucket.label}: ${bucket.wasted} wasted`}
                  style={{ height: `${wastedHeight}%` }}
                  className={`w-3 rounded-t-sm transition-all sm:w-4 ${
                    wastedHeight > 0
                      ? "border border-ink bg-rust"
                      : "bg-transparent"
                  }`}
                />
              </div>
              <span className="mt-2 text-[11px] font-medium text-ink">
                {bucket.label}
              </span>
              <span className="text-[10px] text-ink-muted">
                {bucket.consumed}/{bucket.wasted}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function WasteClient() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchWaste = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/waste", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load your waste dashboard.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading your waste dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWaste();
  }, [fetchWaste]);

  const summary = data?.summary || {
    totalConsumed: 0,
    totalWasted: 0,
    totalLogged: 0,
    wasteRatePercent: null,
  };

  return (
    <div className="space-y-6 animate-doodle-in">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <WasteJournalDoodle className="mt-1 hidden h-16 w-16 shrink-0 sm:block" />
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Kitchen Habits Ledger · Pakistan Time
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Waste Dashboard
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              100% real counts from items you marked Used or Wasted — no
              invented estimates.
            </p>
          </div>
        </div>

        <Link
          href="/inventory"
          className="sketch-pill inline-flex items-center justify-center rounded-full bg-paper px-4 py-2 text-xs font-semibold text-ink hover:bg-paper-deep"
        >
          Open Fridge Shelves →
        </Link>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-rust bg-rust-soft px-4 py-3 text-sm text-rust-dark"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchWaste}
            className="rounded-full border border-rust bg-cream px-3.5 py-1 text-xs font-semibold text-rust-dark hover:bg-rust hover:text-cream"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div aria-label="Loading waste dashboard" className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-2xl border border-ink/25 bg-paper"
              />
            ))}
          </div>
          <div className="h-52 animate-pulse rounded-3xl border border-ink/25 bg-paper" />
        </div>
      ) : summary.totalLogged === 0 ? (
        <section className="sketch-card flex flex-col items-center rounded-3xl px-6 py-12 text-center">
          <WasteJournalDoodle className="h-20 w-20" />
          <h2 className="mt-3 font-serif text-xl font-medium text-ink">
            No kitchen activity logged yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
            When you finish or throw away groceries on your{" "}
            <Link
              href="/inventory"
              className="font-semibold text-rust underline"
            >
              Fridge Shelves
            </Link>{" "}
            or{" "}
            <Link href="/alerts" className="font-semibold text-rust underline">
              Alerts Board
            </Link>
            , your real Used vs. Wasted charts will appear here.
          </p>
        </section>
      ) : (
        <>
          {/* Real Summary Cards */}
          <section
            aria-label="Used vs wasted totals"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <div className="sketch-card-light rounded-2xl p-4">
              <p className="font-hand text-lg text-sage">Items Used</p>
              <p className="font-serif text-3xl font-medium text-ink">
                {summary.totalConsumed}
              </p>
            </div>
            <div className="sketch-card-light rounded-2xl p-4">
              <p className="font-hand text-lg text-rust">Items Wasted</p>
              <p className="font-serif text-3xl font-medium text-rust">
                {summary.totalWasted}
              </p>
            </div>
            <div className="sketch-card-light rounded-2xl p-4">
              <p className="font-hand text-lg text-ink-muted">Waste Rate</p>
              <p className="font-serif text-3xl font-medium text-ink">
                {summary.wasteRatePercent !== null
                  ? `${summary.wasteRatePercent}%`
                  : "—"}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Out of {summary.totalLogged} logged item
                {summary.totalLogged === 1 ? "" : "s"}
              </p>
            </div>
          </section>

          {/* Weekly & Monthly Charts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <VintageBarChart
              title="Last 7 Days"
              subtitle="Daily Used / Wasted counts (Pakistan time)"
              buckets={data.weekly || []}
            />
            <VintageBarChart
              title="Last 6 Months"
              subtitle="Monthly Used / Wasted counts (Pakistan time)"
              buckets={data.monthly || []}
            />
          </div>

          {/* Most Wasted Items & Recent Activity */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="sketch-card-light rounded-3xl p-5">
              <h2 className="font-serif text-xl font-medium text-ink">
                Most Wasted Items
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Items you have logged as wasted most often.
              </p>

              {data.mostWasted?.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-sage bg-sage-muted px-4 py-3 text-sm text-ink">
                  Zero wasted items recorded so far — great job!
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {data.mostWasted.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-ink/20 bg-cream px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {item.name}
                        </p>
                        <p className="text-xs text-ink-muted">
                          Common reason: {item.topReason}
                        </p>
                      </div>
                      <span className="rounded-full border border-rust bg-rust-soft px-3 py-0.5 text-xs font-semibold text-rust-dark">
                        {item.count}×
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="sketch-card-light rounded-3xl p-5">
              <h2 className="font-serif text-xl font-medium text-ink">
                Recent Activity
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Latest items marked Used or Wasted.
              </p>

              <ul className="mt-4 space-y-2">
                {(data.recentLogs || []).map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        {log.itemName}{" "}
                        <span className="font-normal text-ink-muted">
                          ({log.quantity} {log.unit})
                        </span>
                      </p>
                      <p className="text-ink-muted">
                        {formatTimestampPKT(log.loggedAt)}
                        {log.reason ? ` · ${log.reason}` : ""}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-semibold ${
                        log.outcome === "consumed"
                          ? "border-sage bg-sage-soft text-ink"
                          : "border-rust bg-rust-soft text-rust-dark"
                      }`}
                    >
                      {log.outcome === "consumed" ? "Used" : "Wasted"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
