"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ScanLogbookDoodle,
  VintageCameraDoodle,
} from "@/components/KitchenDoodles";
import { PAKISTAN_TIMEZONE } from "@/lib/dates";

const PAGE_LIMIT = 6;

function formatScanDate(isoString) {
  if (!isoString) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: PAKISTAN_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString));
}

export default function ScanHistoryClient() {
  const [scans, setScans] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyScanId, setBusyScanId] = useState(null);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/scan/history?page=${page}&limit=${PAGE_LIMIT}`,
        { cache: "no-store" }
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not load your scan history.");
        return;
      }

      setScans(data.scans || []);
      setPagination(
        data.pagination || { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 }
      );
    } catch {
      setError("Network error while loading scan history. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  async function handleFeedback(scanId, isCorrect) {
    setBusyScanId(scanId);
    setError("");

    try {
      const res = await fetch(`/api/scan/${scanId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCorrect }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save your feedback.");
        return;
      }

      setScans((prev) =>
        prev.map((scan) =>
          scan.id === scanId ? { ...scan, isCorrect: data.scan.isCorrect } : scan
        )
      );
    } catch {
      setError("Network error while saving feedback.");
    } finally {
      setBusyScanId(null);
    }
  }

  return (
    <div className="space-y-6 animate-doodle-in">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <ScanLogbookDoodle className="mt-1 hidden h-16 w-16 shrink-0 sm:block" />
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Kitchen Scan Logbook
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Scan History
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Review past grocery photos, AI predictions vs. your edits, and
              rate scan accuracy.
            </p>
          </div>
        </div>

        <Link
          href="/scan"
          className="sketch-pill inline-flex items-center justify-center rounded-full bg-rust px-4 py-2 text-xs font-semibold text-cream transition hover:bg-rust-dark"
        >
          + New Photo Scan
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
            onClick={fetchHistory}
            className="rounded-full border border-rust bg-cream px-3.5 py-1 text-xs font-semibold text-rust-dark hover:bg-rust hover:text-cream"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div aria-label="Loading scan history" className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-3xl border border-ink/25 bg-paper p-5"
            >
              <div className="h-5 w-40 rounded-full bg-paper-deep" />
              <div className="mt-3 h-28 w-full rounded-2xl bg-cream" />
            </div>
          ))}
        </div>
      ) : scans.length === 0 ? (
        <section className="sketch-card flex flex-col items-center rounded-3xl px-6 py-12 text-center">
          <VintageCameraDoodle className="h-20 w-20" />
          <h2 className="mt-3 font-serif text-xl font-medium text-ink">
            No grocery scans recorded yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
            Snap your first grocery or receipt photo and your scan log will
            appear here.
          </p>
          <div className="mt-5">
            <Link
              href="/scan"
              className="sketch-pill inline-flex rounded-full bg-rust px-5 py-2.5 text-sm font-semibold text-cream hover:bg-rust-dark"
            >
              Scan Your First Photo
            </Link>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {scans.map((scan) => {
            const isBusy = busyScanId === scan.id;
            return (
              <article
                key={scan.id}
                className="sketch-card-light rounded-3xl p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  <img
                    src={scan.imageUrl}
                    alt="Scanned groceries"
                    className="h-40 w-full rounded-2xl border border-ink/40 bg-paper object-cover sm:w-40 sm:shrink-0"
                  />

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-ink-muted">
                          {formatScanDate(scan.createdAt)} (PKT)
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                          Model: {scan.modelName}
                        </p>
                      </div>

                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          scan.confirmedAt
                            ? "border-sage bg-sage-soft text-ink"
                            : "border-ink/30 bg-paper text-ink-muted"
                        }`}
                      >
                        {scan.confirmedAt ? "Saved to shelves" : "Draft only"}
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-ink/20 bg-cream p-3">
                        <p className="font-hand text-base font-semibold text-ink">
                          AI Detected ({scan.aiOutput.length})
                        </p>
                        {scan.aiOutput.length === 0 ? (
                          <p className="mt-1 text-xs text-ink-muted">
                            No items detected
                          </p>
                        ) : (
                          <ul className="mt-1 space-y-1 text-xs text-ink-muted">
                            {scan.aiOutput.map((item, idx) => (
                              <li key={`${item.name}-${idx}`}>
                                <strong className="text-ink">{item.name}</strong>{" "}
                                · {item.quantity} {item.unit} (~
                                {item.estimatedExpiryDays}d est.)
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="rounded-xl border border-ink/20 bg-paper p-3">
                        <p className="font-hand text-base font-semibold text-ink">
                          Your Confirmed Items ({scan.userCorrections.length})
                        </p>
                        {scan.userCorrections.length === 0 ? (
                          <p className="mt-1 text-xs text-ink-muted">
                            Not saved to inventory yet
                          </p>
                        ) : (
                          <ul className="mt-1 space-y-1 text-xs text-ink-muted">
                            {scan.userCorrections.map((item, idx) => (
                              <li key={`${item.name}-${idx}`}>
                                <strong className="text-ink">{item.name}</strong>{" "}
                                · {item.quantity} {item.unit} ({item.expiryDate})
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    {/* "Was this correct?" feedback */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink/25 pt-3">
                      <span className="font-hand text-base font-semibold text-ink">
                        Was this correct?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleFeedback(scan.id, true)}
                          className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition disabled:opacity-60 ${
                            scan.isCorrect === true
                              ? "border-ink bg-sage-soft text-ink"
                              : "border-ink/35 bg-cream text-ink-muted hover:border-ink hover:text-ink"
                          }`}
                        >
                          Yes, accurate
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleFeedback(scan.id, false)}
                          className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition disabled:opacity-60 ${
                            scan.isCorrect === false
                              ? "border-ink bg-rust text-cream"
                              : "border-ink/35 bg-cream text-ink-muted hover:border-rust hover:text-rust"
                          }`}
                        >
                          No, needed fixes
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && pagination.total > 0 && (
        <nav
          aria-label="Scan history pagination"
          className="sketch-card-light flex items-center justify-between rounded-2xl px-4 py-3 text-sm"
        >
          <p className="text-xs text-ink-muted">
            Page{" "}
            <span className="font-semibold text-ink">{pagination.page}</span> of{" "}
            <span className="font-semibold text-ink">
              {pagination.totalPages}
            </span>{" "}
            ({pagination.total} scan{pagination.total === 1 ? "" : "s"})
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-ink/50 bg-paper px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="rounded-full border border-ink/50 bg-paper px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
