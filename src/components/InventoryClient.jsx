"use client";

import { useCallback, useEffect, useState } from "react";
import ExpiryBadge from "@/components/ExpiryBadge";
import InventoryForm from "@/components/InventoryForm";
import { INVENTORY_CATEGORIES, WASTE_REASONS } from "@/lib/validators";
import { formatDisplayDate } from "@/lib/dates";

const PAGE_LIMIT = 8;

export default function InventoryClient() {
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
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Inline action states (so students can pick a waste reason or confirm a delete)
  const [busyItemId, setBusyItemId] = useState(null);
  const [wastingItemId, setWastingItemId] = useState(null);
  const [wasteReason, setWasteReason] = useState(WASTE_REASONS[0]);
  const [deletingItemId, setDeletingItemId] = useState(null);

  // Debounce search typing slightly so we don't fire an API call on every keystroke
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

      // If deleting the last item on page 2+, step back one page cleanly
      if (data.items?.length === 0 && page > 1 && data.pagination?.total > 0) {
        setPage((p) => Math.max(1, p - 1));
      }
    } catch {
      setError("Network error while loading your inventory. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, selectedCategory]);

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
    setPage(1);
  }

  const hasFilters = Boolean(searchQuery) || selectedCategory !== "All";

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage">
            Your Hostel Shelf
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-forest-dark">
            Kitchen Inventory
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Sorted by soonest expiry (Pakistan time). Mark items Used or Wasted
            to track real habits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setShowAddForm(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-medium text-ivory shadow-sm transition hover:bg-forest-light"
        >
          <span aria-hidden="true" className="text-base leading-none">
            +
          </span>
          Add Item
        </button>
      </header>

      {/* Summary Strip */}
      <section
        aria-label="Inventory summary"
        className="grid grid-cols-3 gap-3"
      >
        <div className="rounded-2xl border border-sage-soft bg-white/85 p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            In Kitchen
          </p>
          <p className="mt-1 font-serif text-2xl font-medium text-forest-dark">
            {summary.totalItems}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-warn/25 bg-white/85 p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-warn">
            Expiring Soon
          </p>
          <p className="mt-1 font-serif text-2xl font-medium text-amber-warn">
            {summary.expiringSoonCount}
          </p>
        </div>
        <div className="rounded-2xl border border-terracotta/25 bg-white/85 p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
            Expired
          </p>
          <p className="mt-1 font-serif text-2xl font-medium text-terracotta">
            {summary.expiredCount}
          </p>
        </div>
      </section>

      {/* Search & Category Filters */}
      <section className="space-y-3 rounded-3xl border border-sage-soft bg-white/80 p-4 sm:p-5">
        <div className="relative">
          <label htmlFor="inventory-search" className="sr-only">
            Search inventory items
          </label>
          <input
            id="inventory-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search groceries (e.g. milk, eggs, daal)..."
            className="w-full rounded-2xl border border-sage-soft bg-ivory px-4 py-2.5 text-sm text-ink outline-none transition focus:border-forest focus:bg-white"
          />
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
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-forest text-ivory shadow-xs"
                    : "border border-sage-soft bg-ivory text-ink-muted hover:bg-sage-muted hover:text-forest-dark"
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
          className="flex items-center justify-between gap-3 rounded-2xl border border-sage bg-sage-muted px-4 py-3 text-sm text-forest-dark"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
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
            onClick={fetchInventory}
            className="rounded-full border border-terracotta/30 bg-white px-3.5 py-1 text-xs font-semibold text-terracotta transition hover:bg-terracotta hover:text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main List: Loading / Empty / Items */}
      {loading ? (
        <div aria-label="Loading inventory" className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-3xl border border-sage-soft bg-white/70 p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-36 rounded-full bg-sage-muted" />
                <div className="h-6 w-24 rounded-full bg-sage-muted" />
              </div>
              <div className="mt-3 h-4 w-48 rounded-full bg-ivory-warm" />
              <div className="mt-4 flex gap-2">
                <div className="h-8 w-16 rounded-full bg-sage-muted" />
                <div className="h-8 w-20 rounded-full bg-sage-muted" />
                <div className="h-8 w-16 rounded-full bg-sage-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-sage bg-ivory-warm/70 px-6 py-12 text-center">
          <h2 className="font-serif text-xl font-medium text-forest-dark">
            {hasFilters
              ? "No groceries match your filter"
              : "Your kitchen shelf is empty"}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink-muted">
            {hasFilters
              ? "Try a different search word or switch back to all categories."
              : "Add your first grocery item with its expiry date so FoodWise can help you use it in time."}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {hasFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-full border border-sage-soft bg-white px-5 py-2.5 text-sm font-medium text-forest-dark transition hover:bg-sage-muted"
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
                className="rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-ivory shadow-sm transition hover:bg-forest-light"
              >
                Add first item
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isBusy = busyItemId === item.id;
            const isWasting = wastingItemId === item.id;
            const isDeleting = deletingItemId === item.id;

            return (
              <article
                key={item.id}
                className="rounded-3xl border border-sage-soft bg-white/90 p-5 shadow-xs transition hover:border-sage"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-lg font-medium text-forest-dark">
                        {item.name}
                      </h2>
                      <span className="rounded-full bg-sage-muted px-2.5 py-0.5 text-[11px] font-medium text-forest">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink-muted">
                      <span className="font-medium text-ink">
                        {item.quantity} {item.unit}
                      </span>{" "}
                      · Expiry: {formatDisplayDate(item.expiryDate)}
                      {item.isExpiryEstimated ? " (est.)" : ""}
                    </p>
                  </div>

                  <ExpiryBadge
                    status={item.expiryStatus}
                    label={item.expiryLabel}
                  />
                </div>

                {/* Action buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      handleOutcome(item, "consumed", "Used in meal")
                    }
                    className="rounded-full bg-forest px-3.5 py-1.5 text-xs font-medium text-ivory transition hover:bg-forest-light disabled:opacity-60"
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
                    className="rounded-full border border-amber-warn/35 bg-ivory px-3.5 py-1.5 text-xs font-medium text-amber-warn transition hover:bg-amber-warn/10 disabled:opacity-60"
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
                    className="rounded-full border border-sage-soft bg-ivory px-3.5 py-1.5 text-xs font-medium text-forest-dark transition hover:bg-sage-muted disabled:opacity-60"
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
                    className="rounded-full border border-sage-soft bg-ivory px-3.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-terracotta/40 hover:text-terracotta disabled:opacity-60"
                  >
                    Delete
                  </button>
                </div>

                {/* Inline Wasted reason panel */}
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
                        onClick={() =>
                          handleOutcome(item, "wasted", wasteReason)
                        }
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

                {/* Inline Delete confirm panel */}
                {isDeleting && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-terracotta/30 bg-ivory-warm p-3.5">
                    <p className="text-xs text-terracotta">
                      Remove mistake without adding to waste log?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOutcome(item, "delete")}
                        className="rounded-full bg-terracotta px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingItemId(null)}
                        className="rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-forest-dark"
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

      {/* Pagination */}
      {!loading && pagination.total > 0 && (
        <nav
          aria-label="Inventory pagination"
          className="flex items-center justify-between rounded-2xl border border-sage-soft bg-white/80 px-4 py-3 text-sm"
        >
          <p className="text-xs text-ink-muted">
            Page{" "}
            <span className="font-semibold text-forest-dark">
              {pagination.page}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-forest-dark">
              {pagination.totalPages}
            </span>{" "}
            ({pagination.total} item{pagination.total === 1 ? "" : "s"})
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-sage-soft bg-ivory px-3.5 py-1.5 text-xs font-medium text-forest-dark transition hover:bg-sage-muted disabled:cursor-not-allowed disabled:opacity-45"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="rounded-full border border-sage-soft bg-ivory px-3.5 py-1.5 text-xs font-medium text-forest-dark transition hover:bg-sage-muted disabled:cursor-not-allowed disabled:opacity-45"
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
