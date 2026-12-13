"use client";

import { useState } from "react";
import { INVENTORY_CATEGORIES, INVENTORY_UNITS } from "@/lib/validators";
import { addDaysToDateString, getTodayInPakistan } from "@/lib/dates";

export default function InventoryForm({ item = null, onClose, onSaved }) {
  const isEditing = Boolean(item);
  const defaultExpiry = addDaysToDateString(getTodayInPakistan(), 3);

  const [name, setName] = useState(item?.name || "");
  const [quantity, setQuantity] = useState(
    item?.quantity !== undefined ? String(item.quantity) : "1"
  );
  const [unit, setUnit] = useState(item?.unit || "pcs");
  const [category, setCategory] = useState(item?.category || "Produce");
  const [expiryDate, setExpiryDate] = useState(
    item?.expiryDate || defaultExpiry
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      name,
      quantity: Number(quantity),
      unit,
      category,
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

      onSaved(isEditing ? "Item updated." : "Item added to your kitchen.");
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
      className="fixed inset-0 z-40 flex items-end justify-center bg-forest-dark/40 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="w-full max-w-lg rounded-t-3xl border border-sage-soft bg-ivory p-6 shadow-xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage">
              {isEditing ? "Edit Grocery" : "Add Grocery"}
            </p>
            <h2
              id="inventory-form-title"
              className="mt-1 font-serif text-2xl font-medium text-forest-dark"
            >
              {isEditing ? `Update ${item.name}` : "Add to Kitchen"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="rounded-full border border-sage-soft bg-white px-3 py-1.5 text-sm font-medium text-ink-muted transition hover:bg-sage-muted hover:text-forest-dark"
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
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Milk, Tomatoes, Daal Masoor, Eggs"
              className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-white px-4 py-2.5 text-sm text-ink outline-none transition focus:border-forest"
            />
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
                className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-white px-4 py-2.5 text-sm text-ink outline-none transition focus:border-forest"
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
                className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-white px-4 py-2.5 text-sm text-ink outline-none transition focus:border-forest"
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
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-white px-4 py-2.5 text-sm text-ink outline-none transition focus:border-forest"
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
                className="mt-1.5 w-full rounded-2xl border border-sage-soft bg-white px-4 py-2.5 text-sm text-ink outline-none transition focus:border-forest"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-terracotta/40 bg-ivory-warm px-4 py-3 text-sm text-terracotta"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-full border border-sage-soft bg-white px-5 py-2.5 text-sm font-medium text-forest-dark transition hover:bg-sage-muted disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-forest px-6 py-2.5 text-sm font-medium text-ivory shadow-sm transition hover:bg-forest-light disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
