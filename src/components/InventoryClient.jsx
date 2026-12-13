"use client";

import { useCallback, useEffect, useState } from "react";
import ExpiryBadge from "@/components/ExpiryBadge";
import InventoryForm from "@/components/InventoryForm";
import {
  FoodCategoryDoodle,
  GroceryBasketDoodle,
  PantryJarDoodle,
} from "@/components/KitchenDoodles";
import { INVENTORY_CATEGORIES, WASTE_REASONS } from "@/lib/validators";
import { STORAGE_LABELS, STORAGE_OPTIONS } from "@/lib/storage";
import { formatDisplayDate } from "@/lib/dates";

const PAGE_LIMIT = 8;

export default function InventoryClient({
  initialOpenAdd = false,
  initialStorage = "All",
}) {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [summary, setSummary] = useState({
    totalItems: 0,
    expiredCount: 0,
    expiringSoonCount: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStorage, setSelectedStorage] = useState(
    STORAGE_OPTIONS.includes(initialStorage) ? initialStorage : "All"
  );
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showAddForm, setShowAddForm] = useState(initialOpenAdd);
  const [editingItem, setEditingItem] = useState(null);

  const [busyItemId, setBusyItemId] = useState(null);
  const [wastingItemId, setWastingItemId] = useState(null);
  const [wasteReason, setWasteReason] = useState(WASTE_REASONS[0]);
  const [deletingItemId, setDeletingItemId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
      });
      if (searchQuery) params.set("q", searchQuery);
      if (selectedCategory !== "All") params.set("category", selectedCategory);
      if (selectedStorage !== "All") params.set("storage", selectedStorage);

      const res = await fetch(`/api/inventory?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not load your kitchen inventory.");
        return;
      }

      setItems(data.items || []);
      setPagination(
        data.pagination || { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 }
      );
      setSummary(
        data.summary || { totalItems: 0, expiredCount: 0, expiringSoonCount: 0 }
      );

      if (data.items?.length === 0 && page > 1 && data.pagination?.total > 0) {
        setPage((p) => Math.max(1, p - 1));
      }
    } catch {
      setError("Network error while loading your inventory. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, selectedCategory, selectedStorage]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  async function handleOutcome(item, outcome, reason = "") {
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
      setDeletingItemId(null);

      if (outcome === "consumed") {
        setNotice(`Marked "${item.name}" as used and saved to your log.`);
      } else if (outcome === "wasted") {
        setNotice(`Logged "${item.name}" as wasted (${reason || "Expired"}).`);
      } else {
        setNotice(`Deleted "${item.name}" without logging waste.`);
      }

      await fetchInventory();
      window.dispatchEvent(new Event("foodwise:inventory-changed"));
    } catch {
      setError("Network error while updating item. Please try again.");
    } finally {
      setBusyItemId(null);
    }
  }

  function handleFormSaved(message) {
    setShowAddForm(false);
    setEditingItem(null);
    setNotice(message);
    fetchInventory();
    window.dispatchEvent(new Event("foodwise:inventory-changed"));
  }

  function handleClearFilters() {
    setSearchInput("");
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedStorage("All");
    setPage(1);
  }

  const hasFilters =
    Boolean(searchQuery) ||
    selectedCategory !== "All" ||
    selectedStorage !== "All";

  return (
    <div className="space-y-6 animate-doodle-in">
      {/* Header styled like opening the refrigerator */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <PantryJarDoodle className="mt-1 hidden h-14 w-12 shrink-0 sm:block" />
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Inside the Refrigerator
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Kitchen Shelves
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Sorted by soonest expiry (Pakistan time). Mark items Used or
              Wasted as you cook.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setShowAddForm(true);
          }}
          className="sketch-pill sketch-interactive inline-flex items-center justify-center gap-2 rounded-full bg-rust px-5 py-3 text-sm font-semibold text-cream transition hover:bg-rust-dark"
        >
          <span aria-hidden="true" className="text-base leading-none">
            +
          </span>
          Add Grocery
        </button>
      </header>

      {/* Summary Strip */}
      <section aria-label="Inventory summary" className="grid grid-cols-3 gap-3">
        <div className="sketch-card-light rounded-2xl p-3.5 sm:p-4">
          <p className="font-hand text-base text-ink-muted">On Shelves</p>
          <p className="font-serif text-2xl font-medium text-ink">
            {summary.totalItems}
          </p>
        </div>
        <div className="sketch-card-light rounded-2xl p-3.5 sm:p-4">
          <p className="font-hand text-base text-rust">Within 3 Days</p>
          <p className="font-serif text-2xl font-medium text-rust">
            {summary.expiringSoonCount}
          </p>
        </div>
        <div className="sketch-card-light rounded-2xl p-3.5 sm:p-4">
          <p className="font-hand text-base text-rust-dark">Past Date</p>
          <p className="font-serif text-2xl font-medium text-rust-dark">
            {summary.expiredCount}
          </p>
        </div>
      </section>

      {/* Search & Category Filters */}
      <section className="sketch-card space-y-3 rounded-3xl p-4 sm:p-5">
        <div className="relative">
          <label htmlFor="inventory-search" className="sr-only">
            Search inventory items
          </label>
          <input
            id="inventory-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search your shelves (e.g. milk, eggs, daal)..."
            className="w-full rounded-xl border-[1.5px] border-ink/55 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {["All", ...STORAGE_OPTIONS].map((spot) => {
            const active = selectedStorage === spot;
            return (
              <button
                key={spot}
                type="button"
                onClick={() => {
                  setSelectedStorage(spot);
                  setPage(1);
                }}
                className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-ink bg-rust text-cream"
                    : "border-ink/35 bg-paper text-ink-muted hover:border-ink hover:text-ink"
                }`}
              >
                {spot === "All" ? "All Storage" : STORAGE_LABELS[spot]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", ...INVENTORY_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
                className={`rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border-ink bg-ink text-cream"
                    : "border-ink/35 bg-cream text-ink-muted hover:border-ink hover:text-ink"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Feedback banners */}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border-[1.5px] border-sage bg-sage-muted px-4 py-3 text-sm text-ink"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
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
            onClick={fetchInventory}
            className="rounded-full border border-rust bg-cream px-3.5 py-1 text-xs font-semibold text-rust-dark transition hover:bg-rust hover:text-cream"
          >
            Retry
          </button>
        </div>
      )}

      {/* Refrigerator Shelf Container */}
      <section className="sketch-card rounded-3xl p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between border-b border-dashed border-ink/35 pb-2">
          <span className="font-hand text-lg font-semibold text-ink-muted">
            ~ chilled & pantry shelves ~
          </span>
          <span className="text-xs text-ink-muted">
            {pagination.total} item{pagination.total === 1 ? "" : "s"} shown
          </span>
        </div>

        {loading ? (
          <div aria-label="Loading inventory" className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="animate-pulse rounded-2xl border border-ink/25 bg-cream p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="h-5 w-36 rounded-full bg-paper-deep" />
                  <div className="h-6 w-24 rounded-full bg-paper-deep" />
                </div>
                <div className="mt-3 h-4 w-48 rounded-full bg-paper" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-10 text-center">
            <GroceryBasketDoodle className="h-24 w-28 opacity-90" />
            <h2 className="mt-3 font-serif text-xl font-medium text-ink">
              {hasFilters
                ? "Nothing on this shelf matches"
                : "Your shelves are waiting to be stocked"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
              {hasFilters
                ? "Try a different search word or switch back to all categories."
                : "Add your first grocery item with its expiry date so FoodWise can watch over it."}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="sketch-pill rounded-full bg-cream px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-paper-deep"
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setShowAddForm(true);
                  }}
                  className="sketch-pill rounded-full bg-rust px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-rust-dark"
                >
                  Add first item
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const isBusy = busyItemId === item.id;
              const isWasting = wastingItemId === item.id;
              const isDeleting = deletingItemId === item.id;

              return (
                <article
                  key={item.id}
                  className="sketch-card-light rounded-2xl p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ink/35 bg-paper">
                        <FoodCategoryDoodle
                          category={item.category}
                          className="h-9 w-9"
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-serif text-lg font-medium text-ink">
                            {item.name}
                          </h2>
                          <span className="rounded-full border border-ink/25 bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                            {item.category}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-ink-muted">
                          <span className="font-semibold text-ink">
                            {item.quantity} {item.unit}
                          </span>{" "}
                          · Expiry: {formatDisplayDate(item.expiryDate)}
                          {item.isExpiryEstimated ? " (est.)" : ""}
                        </p>
                      </div>
                    </div>

                    <ExpiryBadge
                      status={item.expiryStatus}
                      label={item.expiryLabel}
                    />
                  </div>

                  {/* Action buttons */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-ink/25 pt-3">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleOutcome(item, "consumed", "Used in meal")
                      }
                      className="rounded-full border border-ink bg-sage-soft px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:bg-sage hover:text-cream disabled:opacity-60"
                    >
                      {isBusy ? "Saving..." : "Used"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setDeletingItemId(null);
                        setWasteReason(WASTE_REASONS[0]);
                        setWastingItemId(isWasting ? null : item.id);
                      }}
                      className="rounded-full border border-rust bg-cream px-3.5 py-1.5 text-xs font-semibold text-rust transition hover:bg-rust-soft disabled:opacity-60"
                    >
                      Wasted
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setWastingItemId(null);
                        setDeletingItemId(null);
                        setEditingItem(item);
                      }}
                      className="rounded-full border border-ink/40 bg-paper px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-ink disabled:opacity-60"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setWastingItemId(null);
                        setDeletingItemId(isDeleting ? null : item.id);
                      }}
                      className="rounded-full border border-ink/25 bg-cream px-3.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-rust hover:text-rust disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </div>

                  {/* Inline Wasted reason panel */}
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
                          onClick={() =>
                            handleOutcome(item, "wasted", wasteReason)
                          }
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

                  {/* Inline Delete confirm panel */}
                  {isDeleting && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rust bg-rust-soft p-3.5">
                      <p className="text-xs font-medium text-rust-dark">
                        Remove mistake without adding to waste log?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleOutcome(item, "delete")}
                          className="rounded-full border border-ink bg-ink px-4 py-1.5 text-xs font-semibold text-cream transition hover:opacity-90 disabled:opacity-60"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingItemId(null)}
                          className="rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Pagination */}
      {!loading && pagination.total > 0 && (
        <nav
          aria-label="Inventory pagination"
          className="sketch-card-light flex items-center justify-between rounded-2xl px-4 py-3 text-sm"
        >
          <p className="text-xs text-ink-muted">
            Page{" "}
            <span className="font-semibold text-ink">{pagination.page}</span> of{" "}
            <span className="font-semibold text-ink">
              {pagination.totalPages}
            </span>{" "}
            ({pagination.total} item{pagination.total === 1 ? "" : "s"})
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

      {/* Add / Edit Modal */}
      {(showAddForm || editingItem) && (
        <InventoryForm
          item={editingItem}
          onClose={() => {
            setShowAddForm(false);
            setEditingItem(null);
          }}
          onSaved={handleFormSaved}
        />
      )}
    </div>
  );
}
