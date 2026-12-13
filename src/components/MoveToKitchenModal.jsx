"use client";

import { useRef, useState } from "react";
import { INVENTORY_CATEGORIES, INVENTORY_UNITS } from "@/lib/validators";
import { addDaysToDateString, getTodayInPakistan } from "@/lib/dates";
import { getOrChoiceOptions } from "@/lib/ingredientParser";
import {
  STORAGE_LABELS,
  STORAGE_OPTIONS,
  analyzeProductPlacement,
  suggestStorageFromCategory,
} from "@/lib/storage";

export default function MoveToKitchenModal({ boughtItems, onClose, onMoved }) {
  const defaultExpiry = addDaysToDateString(getTodayInPakistan(), 3);
  const submitLockRef = useRef(false);

  const [rows, setRows] = useState(() =>
    boughtItems.map((item) => {
      const choices = getOrChoiceOptions(item.name);
      const pickedName = choices.length > 0 ? choices[0] : item.name;
      const analyzed = analyzeProductPlacement(
        pickedName,
        item.category && item.category !== "Other" ? item.category : null
      );
      const finalCategory =
        item.category && item.category !== "Other"
          ? item.category
          : analyzed.category;
      return {
        shoppingItemId: item.id,
        originalName: item.name,
        choices,
        name: pickedName,
        quantity: String(item.quantity || 1),
        unit: item.unit || "pcs",
        category: finalCategory,
        storage: analyzed.matched
          ? analyzed.storage
          : suggestStorageFromCategory(finalCategory),
        expiryDate: defaultExpiry,
      };
    })
  );

  const [moving, setMoving] = useState(false);
  const [error, setError] = useState("");

  function updateRow(id, patch) {
    setRows((prev) =>
      prev.map((row) =>
        row.shoppingItemId === id ? { ...row, ...patch } : row
      )
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    // Client-side double-click guard (backed by server atomic claim too)
    if (submitLockRef.current || moving) return;
    submitLockRef.current = true;
    setMoving(true);
    setError("");

    try {
      const payload = {
        items: rows.map((row) => ({
          shoppingItemId: row.shoppingItemId,
          name: row.name.trim(),
          quantity: Number(row.quantity),
          unit: row.unit,
          category: row.category,
          storage: row.storage || suggestStorageFromCategory(row.category),
          expiryDate: row.expiryDate,
        })),
      };

      const res = await fetch("/api/shopping/move-to-inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not move items to your kitchen.");
        submitLockRef.current = false;
        return;
      }

      onMoved(data.movedCount || 0);
    } catch {
      setError("Network error while moving items. Please try again.");
      submitLockRef.current = false;
    } finally {
      setMoving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-to-kitchen-title"
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="sketch-card flex max-h-[88vh] w-full max-w-2xl flex-col rounded-t-3xl p-6 sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4 border-b border-dashed border-ink/35 pb-3">
          <div>
            <p className="font-hand text-lg font-semibold text-rust">
              Unpack Your Basket
            </p>
            <h2
              id="move-to-kitchen-title"
              className="font-serif text-2xl font-medium text-ink"
            >
              Move Bought Items to Kitchen ({rows.length})
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Confirm quantity and expiry date (Pakistan time) for each bought
              item before shelving it.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={moving}
            aria-label="Close modal"
            className="rounded-full border border-ink/40 bg-cream px-3 py-1 text-sm font-medium text-ink hover:border-ink disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 flex min-h-0 flex-1 flex-col gap-4"
        >
          <div className="space-y-3 overflow-y-auto pr-1">
            {rows.map((row) => (
              <div
                key={row.shoppingItemId}
                className="sketch-card-light space-y-2.5 rounded-2xl p-4"
              >
                <div className="space-y-2">
                  <p className="font-serif text-base font-medium text-ink">
                    {row.name}
                  </p>

                  {row.choices.length > 0 && (
                    <div className="rounded-xl border border-dashed border-ink/35 bg-paper p-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-rust">
                        Which one did you buy? ({row.originalName})
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {row.choices.map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => {
                              const analyzed = analyzeProductPlacement(choice);
                              updateRow(row.shoppingItemId, {
                                name: choice,
                                ...(analyzed.matched
                                  ? {
                                      category: analyzed.category,
                                      storage: analyzed.storage,
                                    }
                                  : {}),
                              });
                            }}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                              row.name === choice
                                ? "border-ink bg-rust text-cream"
                                : "border-ink/35 bg-cream text-ink hover:border-ink"
                            }`}
                          >
                            {choice}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                      Quantity
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      max="10000"
                      required
                      value={row.quantity}
                      onChange={(e) =>
                        updateRow(row.shoppingItemId, {
                          quantity: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-ink/45 bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-ink focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                      Unit
                    </label>
                    <select
                      value={row.unit}
                      onChange={(e) =>
                        updateRow(row.shoppingItemId, { unit: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-ink/45 bg-cream px-2 py-2 text-sm text-ink outline-none focus:border-ink focus:bg-white"
                    >
                      {INVENTORY_UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                      Category
                    </label>
                    <select
                      value={row.category}
                      onChange={(e) => {
                        const nextCat = e.target.value;
                        updateRow(row.shoppingItemId, {
                          category: nextCat,
                          storage: suggestStorageFromCategory(nextCat),
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-ink/45 bg-cream px-2 py-2 text-sm text-ink outline-none focus:border-ink focus:bg-white"
                    >
                      {INVENTORY_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                      Storage
                    </label>
                    <select
                      value={row.storage}
                      onChange={(e) =>
                        updateRow(row.shoppingItemId, {
                          storage: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-ink/45 bg-cream px-2 py-2 text-sm text-ink outline-none focus:border-ink focus:bg-white"
                    >
                      {STORAGE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {STORAGE_LABELS[opt]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                      Expiry (PKT)
                    </label>
                    <input
                      type="date"
                      required
                      value={row.expiryDate}
                      onChange={(e) =>
                        updateRow(row.shoppingItemId, {
                          expiryDate: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-ink/45 bg-cream px-2.5 py-2 text-sm text-ink outline-none focus:border-ink focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rust bg-rust-soft px-4 py-3 text-sm text-rust-dark"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-dashed border-ink/35 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={moving}
              className="rounded-full border border-ink/50 bg-cream px-5 py-2.5 text-sm font-medium text-ink hover:border-ink disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={moving}
              className="sketch-pill rounded-full bg-rust px-6 py-2.5 text-sm font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {moving
                ? "Moving to Kitchen..."
                : `Move ${rows.length} Item${rows.length === 1 ? "" : "s"} to Kitchen`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
