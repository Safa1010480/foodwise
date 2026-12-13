"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ExpiryBadge from "@/components/ExpiryBadge";
import {
  FoodCategoryDoodle,
  HerbPotDoodle,
  WallCalendarDoodle,
} from "@/components/KitchenDoodles";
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
        className="sketch-card-light rounded-2xl p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ink/35 bg-paper">
              <FoodCategoryDoodle category={item.category} className="h-9 w-9" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-lg font-medium text-ink">
                  {item.name}
                </h3>
                <span className="rounded-full border border-ink/25 bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                  {item.category}
                </span>
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                <span className="font-semibold text-ink">
                  {item.quantity} {item.unit}
                </span>{" "}
                · Date: {formatDisplayDate(item.expiryDate)}
                {item.isExpiryEstimated ? " (est.)" : ""}
              </p>
            </div>
          </div>

          <ExpiryBadge status={item.expiryStatus} label={item.expiryLabel} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-ink/25 pt-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleAction(item, "consumed", "Used before spoilage")}
            className="rounded-full border border-ink bg-sage-soft px-4 py-1.5 text-xs font-semibold text-ink transition hover:bg-sage hover:text-cream disabled:opacity-60"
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
            className="rounded-full border border-rust bg-cream px-4 py-1.5 text-xs font-semibold text-rust transition hover:bg-rust-soft disabled:opacity-60"
          >
            Wasted
          </button>
        </div>

        {isWasting && (
          <div className="mt-3 rounded-xl border border-rust/60 bg-paper p-3.5">
            <p className="text-xs font-semibold text-ink">
              Why was &ldquo;{item.name}&rdquo; wasted?
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WASTE_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setWasteReason(reason)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    wasteReason === reason
                      ? "border-ink bg-rust text-cream"
                      : "border-ink/30 bg-cream text-ink-muted hover:text-ink"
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
                className="rounded-full border border-ink bg-rust px-4 py-1.5 text-xs font-semibold text-cream transition hover:bg-rust-dark disabled:opacity-60"
              >
                Confirm Wasted
              </button>
              <button
                type="button"
                onClick={() => setWastingItemId(null)}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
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
    <div className="space-y-6 animate-doodle-in">
      {/* Wall Calendar Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <WallCalendarDoodle className="mt-1 hidden h-16 w-16 shrink-0 sm:block" />
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Kitchen Wall Planner · Pakistan Time
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Expiry Reminder Board
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Items past their date or expiring within the next 3 days.
            </p>
          </div>
        </div>

        <Link
          href="/inventory"
          className="sketch-pill inline-flex items-center justify-center rounded-full bg-paper px-4 py-2 text-xs font-semibold text-ink transition hover:bg-paper-deep"
        >
          Open Fridge Shelves →
        </Link>
      </header>

      {/* Pinned Summary Counts */}
      <section aria-label="Alert counts" className="grid grid-cols-2 gap-3">
        <div className="sketch-card-light rounded-2xl p-4">
          <p className="font-hand text-base font-semibold text-rust-dark">
            Past Date (Check First)
          </p>
          <p className="font-serif text-2xl font-medium text-rust-dark">
            {expired.length}
          </p>
        </div>
        <div className="sketch-card-light rounded-2xl p-4">
          <p className="font-hand text-base font-semibold text-rust">
            Within 3 Days
          </p>
          <p className="font-serif text-2xl font-medium text-rust">
            {expiringSoon.length}
          </p>
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border-[1.5px] border-sage bg-sage-muted px-4 py-3 text-sm text-ink"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-semibold text-ink underline-offset-2 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-rust bg-rust-soft px-4 py-3 text-sm text-rust-dark"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchAlerts}
            className="rounded-full border border-rust bg-cream px-3.5 py-1 text-xs font-semibold text-rust-dark transition hover:bg-rust hover:text-cream"
          >
            Retry
          </button>
        </div>
      )}

      {/* Reminder Board Frame */}
      <section className="sketch-card rounded-3xl p-4 sm:p-6">
        {loading ? (
          <div aria-label="Loading alerts" className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="animate-pulse rounded-2xl border border-ink/25 bg-cream p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="h-5 w-40 rounded-full bg-paper-deep" />
                  <div className="h-6 w-28 rounded-full bg-paper-deep" />
                </div>
                <div className="mt-3 h-4 w-52 rounded-full bg-paper" />
              </div>
            ))}
          </div>
        ) : totalAlerts === 0 ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <HerbPotDoodle className="h-24 w-20" />
            <h2 className="mt-3 font-serif text-xl font-medium text-ink">
              All clear on the reminder board
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
              None of your kitchen items are past their date or expiring within
              the next 3 days.
            </p>
            <div className="mt-5">
              <Link
                href="/inventory"
                className="sketch-pill inline-flex rounded-full bg-rust px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-rust-dark"
              >
                Visit Kitchen Shelves
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {expired.length > 0 && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif text-xl font-medium text-rust-dark">
                    Past Date ({expired.length})
                  </h2>
                  <p className="mt-2 rounded-xl border border-dashed border-rust bg-cream px-4 py-2.5 text-xs leading-relaxed text-ink-muted">
                    <strong className="text-ink">Kitchen note:</strong> A passed
                    date does not automatically mean food is unsafe. Check each
                    item&apos;s smell, appearance, and texture before deciding
                    whether it is still good to use or should be logged as
                    wasted.
                  </p>
                </div>
                <div className="space-y-3">{expired.map(renderItemCard)}</div>
              </div>
            )}

            {expiringSoon.length > 0 && (
              <div className="space-y-3">
                <div>
                  <h2 className="font-serif text-xl font-medium text-rust">
                    Expiring Within 3 Days ({expiringSoon.length})
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    Pin these to tonight&apos;s meal plan so nothing goes to
                    waste.
                  </p>
                </div>
                <div className="space-y-3">
                  {expiringSoon.map(renderItemCard)}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
