"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import MoveToKitchenModal from "@/components/MoveToKitchenModal";
import {
  FoodCategoryDoodle,
  GroceryBasketDoodle,
} from "@/components/KitchenDoodles";
import { INVENTORY_CATEGORIES, INVENTORY_UNITS } from "@/lib/validators";

export default function ShoppingClient() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Add item form state
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("pcs");
  const [category, setCategory] = useState("Produce");
  const [adding, setAdding] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    name: "",
    quantity: "1",
    unit: "pcs",
    category: "Other",
  });
  const [busyId, setBusyId] = useState(null);

  // Move bought items modal
  const [showMoveModal, setShowMoveModal] = useState(false);

  const fetchShopping = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/shopping", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load your shopping list.");
        return;
      }
      setItems(data.items || []);
    } catch {
      setError("Network error while loading your shopping list.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShopping();
  }, [fetchShopping]);

  async function handleAdd(event) {
    event.preventDefault();
    if (!name.trim() || adding) return;

    setAdding(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/shopping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          quantity: Number(quantity),
          unit,
          category,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not add item.");
        return;
      }

      setName("");
      setQuantity("1");
      if (data.addedCount === 0 && data.skippedCount > 0) {
        setNotice("That item is already on your shopping list.");
      } else {
        setNotice("Added to your shopping list.");
      }
      await fetchShopping();
    } catch {
      setError("Network error while adding item.");
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleBought(item) {
    setBusyId(item.id);
    setError("");

    try {
      const res = await fetch(`/api/shopping/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBought: !item.isBought }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not update item.");
        return;
      }

      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? data.item : x))
      );
    } catch {
      setError("Network error while updating item.");
    } finally {
      setBusyId(null);
    }
  }

  function startEditing(item) {
    setEditingId(item.id);
    setEditDraft({
      name: item.name,
      quantity: String(item.quantity),
      unit: item.unit,
      category: item.category || "Other",
    });
  }

  async function handleSaveEdit(itemId) {
    setBusyId(itemId);
    setError("");

    try {
      const res = await fetch(`/api/shopping/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editDraft.name,
          quantity: Number(editDraft.quantity),
          unit: editDraft.unit,
          category: editDraft.category,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not save changes.");
        return;
      }

      setItems((prev) => prev.map((x) => (x.id === itemId ? data.item : x)));
      setEditingId(null);
      setNotice("Shopping item updated.");
    } catch {
      setError("Network error while saving changes.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(itemId) {
    setBusyId(itemId);
    setError("");

    try {
      const res = await fetch(`/api/shopping/${itemId}`, { method: "DELETE" });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not delete item.");
        return;
      }

      setItems((prev) => prev.filter((x) => x.id !== itemId));
    } catch {
      setError("Network error while deleting item.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMovedToKitchen(movedCount) {
    setShowMoveModal(false);
    setNotice(
      movedCount > 0
        ? `Moved ${movedCount} bought item${movedCount === 1 ? "" : "s"} into your kitchen shelves!`
        : "Those items were already moved to your kitchen."
    );
    await fetchShopping();
    window.dispatchEvent(new Event("foodwise:inventory-changed"));
  }

  const toBuyItems = items.filter((i) => !i.isBought);
  const boughtItems = items.filter((i) => i.isBought);

  // Group unbought items by category in consistent order
  const groupedToBuy = INVENTORY_CATEGORIES.map((cat) => ({
    category: cat,
    items: toBuyItems.filter((item) => (item.category || "Other") === cat),
  })).filter((group) => group.items.length > 0);

  function renderItemRow(item) {
    const isBusy = busyId === item.id;
    const isEditing = editingId === item.id;

    if (isEditing) {
      return (
        <div
          key={item.id}
          className="rounded-2xl border border-ink/45 bg-cream p-3.5 space-y-2.5"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={editDraft.name}
              onChange={(e) =>
                setEditDraft((prev) => ({ ...prev, name: e.target.value }))
              }
              className="rounded-xl border border-ink/45 bg-white px-3 py-1.5 text-sm text-ink sm:col-span-5"
            />
            <input
              type="number"
              step="any"
              min="0.01"
              value={editDraft.quantity}
              onChange={(e) =>
                setEditDraft((prev) => ({ ...prev, quantity: e.target.value }))
              }
              className="rounded-xl border border-ink/45 bg-white px-3 py-1.5 text-sm text-ink sm:col-span-2"
            />
            <select
              value={editDraft.unit}
              onChange={(e) =>
                setEditDraft((prev) => ({ ...prev, unit: e.target.value }))
              }
              className="rounded-xl border border-ink/45 bg-white px-2 py-1.5 text-sm text-ink sm:col-span-2"
            >
              {INVENTORY_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
            <select
              value={editDraft.category}
              onChange={(e) =>
                setEditDraft((prev) => ({ ...prev, category: e.target.value }))
              }
              className="rounded-xl border border-ink/45 bg-white px-2 py-1.5 text-sm text-ink sm:col-span-3"
            >
              {INVENTORY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleSaveEdit(item.id)}
              className="rounded-full border border-ink bg-rust px-4 py-1 text-xs font-semibold text-cream hover:bg-rust-dark disabled:opacity-60"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="rounded-full px-3 py-1 text-xs font-medium text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        key={item.id}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/25 bg-cream px-3.5 py-3"
      >
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={item.isBought}
            disabled={isBusy}
            onChange={() => handleToggleBought(item)}
            className="h-4 w-4 shrink-0 accent-rust"
          />
          <div className="min-w-0">
            <p
              className={`truncate text-sm font-medium ${
                item.isBought ? "text-ink-muted line-through" : "text-ink"
              }`}
            >
              {item.name}
            </p>
            <p className="text-xs text-ink-muted">
              {item.quantity} {item.unit}
              {item.sourceRecipeTitle ? ` · For ${item.sourceRecipeTitle}` : ""}
            </p>
          </div>
        </label>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => startEditing(item)}
            className="rounded-full border border-ink/35 bg-paper px-3 py-1 text-xs font-medium text-ink hover:border-ink disabled:opacity-50"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleDelete(item.id)}
            className="rounded-full border border-ink/25 bg-cream px-3 py-1 text-xs font-medium text-ink-muted hover:border-rust hover:text-rust disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-doodle-in">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <GroceryBasketDoodle className="mt-1 hidden h-16 w-20 shrink-0 sm:block" />
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Market Basket &amp; Notes
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Shopping List
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Check off groceries as you buy them, then unpack them straight
              into your kitchen shelves.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={boughtItems.length === 0}
          onClick={() => setShowMoveModal(true)}
          className="sketch-pill sketch-interactive inline-flex items-center justify-center rounded-full bg-rust px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-45"
        >
          Move Bought to Kitchen ({boughtItems.length})
        </button>
      </header>

      {/* Summary Strip */}
      <section aria-label="Shopping summary" className="grid grid-cols-3 gap-3">
        <div className="sketch-card-light rounded-2xl p-3.5">
          <p className="font-hand text-base text-ink-muted">To Buy</p>
          <p className="font-serif text-2xl font-medium text-ink">
            {toBuyItems.length}
          </p>
        </div>
        <div className="sketch-card-light rounded-2xl p-3.5">
          <p className="font-hand text-base text-sage">Bought</p>
          <p className="font-serif text-2xl font-medium text-ink">
            {boughtItems.length}
          </p>
        </div>
        <div className="sketch-card-light rounded-2xl p-3.5">
          <p className="font-hand text-base text-rust">Categories</p>
          <p className="font-serif text-2xl font-medium text-ink">
            {groupedToBuy.length}
          </p>
        </div>
      </section>

      {/* Add Item Form */}
      <form
        onSubmit={handleAdd}
        className="sketch-card space-y-3 rounded-3xl p-4 sm:p-5"
      >
        <p className="font-hand text-lg font-semibold text-ink">
          + Add to Market List
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Item name (e.g. Milk, Tomatoes, Bread)"
            className="rounded-xl border-[1.5px] border-ink/55 bg-cream px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink focus:bg-white sm:col-span-5"
          />
          <input
            type="number"
            step="any"
            min="0.01"
            max="10000"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="rounded-xl border-[1.5px] border-ink/55 bg-cream px-3 py-2.5 text-sm text-ink outline-none focus:border-ink focus:bg-white sm:col-span-2"
          />
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="rounded-xl border-[1.5px] border-ink/55 bg-cream px-2.5 py-2.5 text-sm text-ink outline-none focus:border-ink focus:bg-white sm:col-span-2"
          >
            {INVENTORY_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border-[1.5px] border-ink/55 bg-cream px-2.5 py-2.5 text-sm text-ink outline-none focus:border-ink focus:bg-white sm:col-span-3"
          >
            {INVENTORY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={adding}
            className="sketch-pill rounded-full bg-ink px-5 py-2 text-xs font-semibold text-cream transition hover:bg-forest-light disabled:opacity-60"
          >
            {adding ? "Adding..." : "Add Item"}
          </button>
        </div>
      </form>

      {notice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-sage bg-sage-muted px-4 py-3 text-sm text-ink"
        >
          <span>{notice}</span>
          <div className="flex items-center gap-3">
            <Link
              href="/inventory"
              className="text-xs font-semibold text-rust underline-offset-2 hover:underline"
            >
              Open Shelves →
            </Link>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="text-xs font-semibold text-ink hover:underline"
            >
              Dismiss
            </button>
          </div>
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
            onClick={fetchShopping}
            className="rounded-full border border-rust bg-cream px-3.5 py-1 text-xs font-semibold text-rust-dark hover:bg-rust hover:text-cream"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main List: Loading / Empty / Grouped Categories + Bought */}
      {loading ? (
        <div aria-label="Loading shopping list" className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-3xl border border-ink/25 bg-paper p-5"
            >
              <div className="h-5 w-32 rounded-full bg-paper-deep" />
              <div className="mt-3 h-12 w-full rounded-2xl bg-cream" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <section className="sketch-card flex flex-col items-center rounded-3xl px-6 py-12 text-center">
          <GroceryBasketDoodle className="h-24 w-28" />
          <h2 className="mt-3 font-serif text-xl font-medium text-ink">
            Your shopping basket is empty
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
            Add groceries above, or add missing ingredients straight from your{" "}
            <Link href="/recipes" className="font-semibold text-rust underline">
              Recipes
            </Link>{" "}
            page.
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Grouped by Category */}
          {groupedToBuy.map((group) => (
            <section
              key={group.category}
              className="sketch-card-light rounded-3xl p-4 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between border-b border-dashed border-ink/30 pb-2">
                <div className="flex items-center gap-2">
                  <FoodCategoryDoodle
                    category={group.category}
                    className="h-7 w-7"
                  />
                  <h2 className="font-serif text-lg font-medium text-ink">
                    {group.category}
                  </h2>
                </div>
                <span className="rounded-full border border-ink/25 bg-paper px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                  {group.items.length}
                </span>
              </div>

              <div className="space-y-2">
                {group.items.map(renderItemRow)}
              </div>
            </section>
          ))}

          {/* Bought Section */}
          {boughtItems.length > 0 && (
            <section className="sketch-card rounded-3xl p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-ink/35 pb-2">
                <div>
                  <p className="font-hand text-lg font-semibold text-sage">
                    Checked Off · Ready to Unpack
                  </p>
                  <h2 className="font-serif text-lg font-medium text-ink">
                    Bought ({boughtItems.length})
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMoveModal(true)}
                  className="sketch-pill rounded-full bg-rust px-4 py-1.5 text-xs font-semibold text-cream hover:bg-rust-dark"
                >
                  Move bought items to kitchen →
                </button>
              </div>

              <div className="space-y-2">{boughtItems.map(renderItemRow)}</div>
            </section>
          )}
        </div>
      )}

      {/* Move Bought Items Modal */}
      {showMoveModal && boughtItems.length > 0 && (
        <MoveToKitchenModal
          boughtItems={boughtItems}
          onClose={() => setShowMoveModal(false)}
          onMoved={handleMovedToKitchen}
        />
      )}
    </div>
  );
}
