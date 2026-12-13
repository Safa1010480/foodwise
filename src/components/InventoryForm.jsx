"use client";

import { useState } from "react";
import { INVENTORY_CATEGORIES, INVENTORY_UNITS } from "@/lib/validators";
import { addDaysToDateString, getTodayInPakistan } from "@/lib/dates";
import {
  STORAGE_LABELS,
  STORAGE_OPTIONS,
  analyzeProductPlacement,
  resolveStorage,
  suggestStorageFromCategory,
} from "@/lib/storage";

export default function InventoryForm({ item = null, onClose, onSaved }) {
  const isEditing = Boolean(item);
  const defaultExpiry = addDaysToDateString(getTodayInPakistan(), 3);

  const [name, setName] = useState(item?.name || "");
  const [quantity, setQuantity] = useState(
    item?.quantity !== undefined ? String(item.quantity) : "1"
  );
  const [unit, setUnit] = useState(item?.unit || "pcs");
  const [category, setCategory] = useState(item?.category || "Produce");
  const [storage, setStorage] = useState(
    item ? resolveStorage(item) : suggestStorageFromCategory("Produce")
  );
  const [categoryTouched, setCategoryTouched] = useState(isEditing);
  const [storageTouched, setStorageTouched] = useState(isEditing);
  const [autoDetected, setAutoDetected] = useState(false);
  const [expiryDate, setExpiryDate] = useState(
    item?.expiryDate || defaultExpiry
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleNameChange(nextName) {
    setName(nextName);
    if (isEditing) return;

    const analyzed = analyzeProductPlacement(nextName);
    if (analyzed.matched) {
      if (!categoryTouched) setCategory(analyzed.category);
      if (!storageTouched) setStorage(analyzed.storage);
      setAutoDetected(true);
    } else {
      setAutoDetected(false);
    }
  }

  function handleCategoryChange(nextCategory) {
    setCategory(nextCategory);
    setCategoryTouched(true);
    if (!storageTouched) {
      setStorage(suggestStorageFromCategory(nextCategory));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      name,
      quantity: Number(quantity),
      unit,
      category,
      storage,
      expiryDate,
    };

    try {
      const url = isEditing ? `/api/inventory/${item.id}` : "/api/inventory";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save item. Please try again.");
        return;
      }

      onSaved(isEditing ? "Item updated on your shelf." : "Item tucked into your kitchen.");
    } catch {
      setError("Network error while saving. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-form-title"
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="sketch-card w-full max-w-lg rounded-t-3xl p-6 sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4 border-b border-dashed border-ink/35 pb-3">
          <div>
            <p className="font-hand text-lg font-semibold text-rust">
              {isEditing ? "Update Shelf Label" : "Stock the Fridge"}
            </p>
            <h2
              id="inventory-form-title"
              className="font-serif text-2xl font-medium text-ink"
            >
              {isEditing ? `Edit ${item.name}` : "Add Grocery Item"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="rounded-full border border-ink/40 bg-cream px-3 py-1 text-sm font-medium text-ink transition hover:border-ink hover:bg-paper-deep"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="item-name"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
            >
              Item Name
            </label>
            <input
              id="item-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Milk, Salt, Tomatoes, Daal Masoor, Eggs"
              className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/60 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
            />
            {autoDetected && !isEditing && (
              <p className="mt-1 text-xs text-sage">
                Auto-sorted to{" "}
                <strong className="text-ink">{category}</strong> ·{" "}
                <strong className="text-ink">{STORAGE_LABELS[storage]}</strong>
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="item-quantity"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
              >
                Quantity
              </label>
              <input
                id="item-quantity"
                type="number"
                step="any"
                min="0.01"
                max="10000"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/60 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="item-unit"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
              >
                Unit
              </label>
              <select
                id="item-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/60 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
              >
                {INVENTORY_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="item-category"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
              >
                Category
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/60 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
              >
                {INVENTORY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="item-storage"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
              >
                Storage Spot
              </label>
              <select
                id="item-storage"
                value={storage}
                onChange={(e) => {
                  setStorage(e.target.value);
                  setStorageTouched(true);
                }}
                className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/60 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
              >
                {STORAGE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {STORAGE_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="item-expiry"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
            >
              Expiry Date (PKT)
            </label>
            <input
              id="item-expiry"
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/60 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rust bg-rust-soft px-4 py-3 text-sm text-rust-dark"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-full border border-ink/50 bg-cream px-5 py-2.5 text-sm font-medium text-ink transition hover:border-ink hover:bg-paper-deep disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="sketch-pill rounded-full bg-rust px-6 py-2.5 text-sm font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add to Shelf"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
