"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ExpiryBadge from "@/components/ExpiryBadge";
import { WASTE_REASONS } from "@/lib/validators";
import { formatDisplayDate } from "@/lib/dates";

export default function AlertsClient() {
  const [expired, setExpired] = useState([]);
  const [expiringSoon, setExpiringSoon] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [busyItemId, setBusyItemId] = useState(null);
  const [wastingItemId, setWastingItemId] = useState(null);
  const [wasteReason, setWasteReason] = useState(WASTE_REASONS[0]);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/alerts", { cache: "no-store" });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not load your expiry alerts.");
        return;
      }

      setExpired(data.expired || []);
      setExpiringSoon(data.expiringSoon || []);
    } catch {
      setError("Network error while loading alerts. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  async function handleAction(item, outcome, reason = "") {
    setBusyItemId(item.id);
    setError("");
    setNotice("");

    try {
      const res = await fetch(`/api/inventory/${item.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, reason }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update that item.");
        return;
      }

      setWastingItemId(null);

      // Update local state immediately and notify Navbar to refresh live badge count
      setExpired((prev) => prev.filter((x) => x.id !== item.id));
      setExpiringSoon((prev) => prev.filter((x) => x.id !== item.id));
      window.dispatchEvent(new Event("foodwise:inventory-changed"));

      if (outcome === "consumed") {
        setNotice(`Marked "${item.name}" as used and saved to your kitchen log.`);
      } else {
        setNotice(`Logged "${item.name}" as wasted (${reason || "Expired"}).`);
      }
    } catch {
      setError("Network error while updating item. Please try again.");
    } finally {
      setBusyItemId(null);
    }
  }

  function renderItemCard(item) {
    const isBusy = busyItemId === item.id;
    const isWasting = wastingItemId === item.id;

    return (
      <article
        key={item.id}
        className="rounded-3xl border border-sage-soft bg-white/90 p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif text-lg font-medium text-forest-dark">
                {item.name}
              </h3>
              <span className="rounded-full bg-sage-muted px-2.5 py-0.5 text-[11px] font-medium text-forest">
                {item.category}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              <span className="font-medium text-ink">
                {item.quantity} {item.unit}
              </span>{" "}
              · Date: {formatDisplayDate(item.expiryDate)}
              {item.isExpiryEstimated ? " (est.)" : ""}
            </p>
          </div>

          <ExpiryBadge status={item.expiryStatus} label={item.expiryLabel} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleAction(item, "consumed", "Used before spoilage")}
            className="rounded-full bg-forest px-4 py-1.5 text-xs font-medium text-ivory transition hover:bg-forest-light disabled:opacity-60"
          >
            {isBusy ? "Saving..." : "Used"}
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setWasteReason(WASTE_REASONS[0]);
              setWastingItemId(isWasting ? null : item.id);
            }}
            className="rounded-full border border-amber-warn/35 bg-ivory px-4 py-1.5 text-xs font-medium text-amber-warn transition hover:bg-amber-warn/10 disabled:opacity-60"
          >
            Wasted
          </button>
        </div>

        {isWasting && (
          <div className="mt-3 rounded-2xl border border-amber-warn/30 bg-ivory-warm p-3.5">
            <p className="text-xs font-semibold text-forest-dark">
              Why was &ldquo;{item.name}&rdquo; wasted?
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WASTE_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setWasteReason(reason)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    wasteReason === reason
                      ? "bg-amber-warn text-white"
                      : "border border-sage-soft bg-white text-ink-muted hover:text-forest-dark"
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleAction(item, "wasted", wasteReason)}
                className="rounded-full bg-amber-warn px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-60"
              >
                Confirm Wasted
              </button>
              <button
                type="button"
                onClick={() => setWastingItemId(null)}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-forest-dark"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </article>
    );
  }

  const totalAlerts = expired.length + expiringSoon.length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage">
            Use It First · Pakistan Time
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-forest-dark">
            Expiry Alerts
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Items past their date or expiring within the next 3 days.
          </p>
        </div>

        <Link
          href="/inventory"
          className="inline-flex items-center justify-center rounded-full border border-sage-soft bg-white px-4 py-2 text-xs font-medium text-forest-dark transition hover:bg-sage-muted"
        >
          View Full Inventory
        </Link>
      </header>

      {/* Summary Counts */}
      <section aria-label="Alert counts" className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-terracotta/25 bg-white/85 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
            Past Date
          </p>
          <p className="mt-1 font-serif text-2xl font-medium text-terracotta">
            {expired.length}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-warn/25 bg-white/85 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-warn">
            Within 3 Days
          </p>
          <p className="mt-1 font-serif text-2xl font-medium text-amber-warn">
            {expiringSoon.length}
          </p>
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-sage bg-sage-muted px-4 py-3 text-sm text-forest-dark"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-semibold text-forest hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-terracotta/40 bg-ivory-warm px-4 py-3 text-sm text-terracotta"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchAlerts}
            className="rounded-full border border-terracotta/30 bg-white px-3.5 py-1 text-xs font-semibold text-terracotta transition hover:bg-terracotta hover:text-white"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div aria-label="Loading alerts" className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-3xl border border-sage-soft bg-white/70 p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-40 rounded-full bg-sage-muted" />
                <div className="h-6 w-28 rounded-full bg-sage-muted" />
              </div>
              <div className="mt-3 h-4 w-52 rounded-full bg-ivory-warm" />
            </div>
          ))}
        </div>
      ) : totalAlerts === 0 ? (
        <section className="rounded-3xl border border-dashed border-sage bg-ivory-warm/70 px-6 py-12 text-center">
          <h2 className="font-serif text-xl font-medium text-forest-dark">
            All clear — nothing needs urgent attention
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink-muted">
            None of your kitchen items are past their date or expiring within
            the next 3 days.
          </p>
          <div className="mt-5">
            <Link
              href="/inventory"
              className="inline-flex rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-ivory shadow-sm transition hover:bg-forest-light"
            >
              Go to Inventory
            </Link>
          </div>
        </section>
      ) : (
        <div className="space-y-8">
          {/* Expired / Past Date section */}
          {expired.length > 0 && (
            <section className="space-y-3">
              <div>
                <h2 className="font-serif text-xl font-medium text-terracotta">
                  Past Date ({expired.length})
                </h2>
                <p className="mt-1 rounded-2xl border border-terracotta/20 bg-ivory-warm px-4 py-2.5 text-xs leading-relaxed text-ink-muted">
                  A passed date does not automatically mean food is unsafe.
                  Check each item&apos;s smell, appearance, and texture before
                  deciding whether it is still good to use or should be logged
                  as wasted.
                </p>
              </div>
              <div className="space-y-3">{expired.map(renderItemCard)}</div>
            </section>
          )}

          {/* Expiring Within 3 Days section */}
          {expiringSoon.length > 0 && (
            <section className="space-y-3">
              <div>
                <h2 className="font-serif text-xl font-medium text-amber-warn">
                  Expiring Within 3 Days ({expiringSoon.length})
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Plan to cook or finish these first to avoid food waste.
                </p>
              </div>
              <div className="space-y-3">
                {expiringSoon.map(renderItemCard)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
