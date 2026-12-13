"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { compressGroceryImage, formatBytes } from "@/lib/imageCompress";
import { INVENTORY_CATEGORIES, INVENTORY_UNITS } from "@/lib/validators";
import { addDaysToDateString, getTodayInPakistan } from "@/lib/dates";
import {
  STORAGE_LABELS,
  STORAGE_OPTIONS,
  suggestStorageFromCategory,
} from "@/lib/storage";
import { VintageCameraDoodle } from "@/components/KitchenDoodles";

export default function ScanClient({ initialQuota }) {
  const [quota, setQuota] = useState(
    initialQuota || { used: 0, limit: 20, remaining: 20 }
  );

  const [compressedFile, setCompressedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [compressionInfo, setCompressionInfo] = useState(null);

  const [compressing, setCompressing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  // Draft scan state returned by POST /api/scan (NOT yet saved to inventory)
  const [scanId, setScanId] = useState(null);
  const [scanModel, setScanModel] = useState("");
  const [draftItems, setDraftItems] = useState([]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleFileChange(event) {
    const rawFile = event.target.files?.[0];
    if (!rawFile) return;

    setError("");
    setSavedMessage("");
    setScanId(null);
    setDraftItems([]);
    setCompressing(true);

    try {
      const result = await compressGroceryImage(rawFile);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setCompressedFile(result.file);
      setPreviewUrl(URL.createObjectURL(result.file));
      setCompressionInfo({
        original: result.originalSize,
        compressed: result.compressedSize,
      });
    } catch (err) {
      setCompressedFile(null);
      setCompressionInfo(null);
      setError(err?.message || "Could not prepare that image.");
    } finally {
      setCompressing(false);
    }
  }

  async function handleScan() {
    if (!compressedFile || scanning) return;
    setError("");
    setSavedMessage("");
    setScanning(true);

    try {
      const formData = new FormData();
      formData.append("image", compressedFile);

      const res = await fetch("/api/scan", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.quota) {
        setQuota(data.quota);
      }

      if (!res.ok) {
        setError(data.error || "Could not scan that photo. Please try again.");
        return;
      }

      setScanId(data.scanId);
      setScanModel(data.modelName || "");
      setDraftItems(
        (data.items || []).map((item, idx) => ({
          tempId: `${Date.now()}-${idx}`,
          name: item.name,
          quantity: String(item.quantity),
          unit: item.unit,
          category: item.category,
          storage: suggestStorageFromCategory(item.category),
          expiryDate: item.expiryDate,
          isExpiryEstimated: true,
          confirmed: false,
        }))
      );
    } catch {
      setError("Network error while scanning. Please check your connection.");
    } finally {
      setScanning(false);
    }
  }

  function updateDraftItem(tempId, patch) {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.tempId === tempId ? { ...item, ...patch } : item
      )
    );
  }

  function removeDraftItem(tempId) {
    setDraftItems((prev) => prev.filter((item) => item.tempId !== tempId));
  }

  function addManualDraftItem() {
    const defaultExpiry = addDaysToDateString(getTodayInPakistan(), 3);
    setDraftItems((prev) => [
      ...prev,
      {
        tempId: `manual-${Date.now()}`,
        name: "",
        quantity: "1",
        unit: "pcs",
        category: "Produce",
        storage: suggestStorageFromCategory("Produce"),
        expiryDate: defaultExpiry,
        isExpiryEstimated: false,
        confirmed: true,
      },
    ]);
  }

  function confirmAllDates() {
    setDraftItems((prev) => prev.map((item) => ({ ...item, confirmed: true })));
  }

  const unconfirmedCount = draftItems.filter((item) => !item.confirmed).length;

  async function handleSaveToInventory(event) {
    event.preventDefault();
    if (draftItems.length === 0) {
      setError("Add at least one item before saving.");
      return;
    }
    if (unconfirmedCount > 0) {
      setError(
        "Please confirm or update every AI-estimated expiry date before saving."
      );
      return;
    }

    setError("");
    setSaving(true);

    const cleanedItems = draftItems.map((item) => ({
      name: item.name.trim(),
      quantity: Number(item.quantity),
      unit: item.unit,
      category: item.category,
      storage: item.storage || suggestStorageFromCategory(item.category),
      expiryDate: item.expiryDate,
      isExpiryEstimated: item.isExpiryEstimated,
    }));

    try {
      const invRes = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cleanedItems }),
      });
      const invData = await invRes.json();

      if (!invRes.ok) {
        setError(invData.error || "Could not save items to your inventory.");
        return;
      }

      // Record the user's confirmed corrections on the Scan document
      if (scanId) {
        await fetch(`/api/scan/${scanId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userCorrections: cleanedItems.map(
              ({ name, quantity, unit, category, expiryDate }) => ({
                name,
                quantity,
                unit,
                category,
                expiryDate,
              })
            ),
          }),
        });
      }

      window.dispatchEvent(new Event("foodwise:inventory-changed"));
      setSavedMessage(
        `Saved ${cleanedItems.length} item${cleanedItems.length === 1 ? "" : "s"} to your kitchen shelves!`
      );
      setDraftItems([]);
      setScanId(null);
      setCompressedFile(null);
      setCompressionInfo(null);
    } catch {
      setError("Network error while saving items. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 animate-doodle-in">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <VintageCameraDoodle className="mt-1 hidden h-16 w-16 shrink-0 sm:block" />
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Snap & Stock · Gemini Vision
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Grocery Photo Scanner
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Snap a photo of groceries or a receipt. Review every AI-estimated
              expiry date before saving.
            </p>
          </div>
        </div>

        <Link
          href="/scan/history"
          className="sketch-pill inline-flex items-center justify-center rounded-full bg-paper px-4 py-2 text-xs font-semibold text-ink transition hover:bg-paper-deep"
        >
          View Scan History →
        </Link>
      </header>

      {/* Daily AI Quota Banner */}
      <section
        aria-label="Daily AI scan quota"
        className="sketch-card-light flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm"
      >
        <p className="text-xs text-ink-muted">
          Daily AI requests:{" "}
          <strong className="text-ink">
            {quota.remaining} of {quota.limit} remaining
          </strong>{" "}
          (resets midnight PKT)
        </p>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            quota.remaining > 0
              ? "border-sage bg-sage-soft text-ink"
              : "border-rust bg-rust-soft text-rust-dark"
          }`}
        >
          {quota.used}/{quota.limit} used today
        </span>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border-[1.5px] border-rust bg-rust-soft px-4 py-3 text-sm text-rust-dark"
        >
          {error}
        </div>
      )}

      {savedMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-sage bg-sage-muted px-4 py-3 text-sm text-ink"
        >
          <span>{savedMessage}</span>
          <div className="flex items-center gap-2">
            <Link
              href="/inventory"
              className="rounded-full border border-ink bg-rust px-3.5 py-1 text-xs font-semibold text-cream hover:bg-rust-dark"
            >
              Open Shelves
            </Link>
            <Link
              href="/scan/history"
              className="rounded-full border border-ink/40 bg-cream px-3.5 py-1 text-xs font-semibold text-ink hover:border-ink"
            >
              Scan History
            </Link>
          </div>
        </div>
      )}

      {/* Step 1: Upload & Compress Photo */}
      <section className="sketch-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-dashed border-ink/35 pb-2">
          <span className="font-hand text-lg font-semibold text-ink">
            1. Choose or snap a grocery photo
          </span>
          {compressionInfo && (
            <span className="text-xs text-ink-muted">
              Compressed: {formatBytes(compressionInfo.original)} →{" "}
              <strong className="text-ink">
                {formatBytes(compressionInfo.compressed)}
              </strong>
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-col items-center gap-4">
          <label
            htmlFor="grocery-photo-input"
            className="flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink/45 bg-cream px-4 py-8 text-center transition hover:border-ink hover:bg-paper-deep/40"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Compressed grocery preview"
                className="max-h-64 rounded-xl border border-ink/40 object-contain"
              />
            ) : (
              <>
                <VintageCameraDoodle className="h-20 w-20" />
                <p className="mt-2 font-serif text-lg font-medium text-ink">
                  Tap to take a photo or choose an image
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  JPG, PNG, or WebP · automatically compressed before upload
                </p>
              </>
            )}
            <input
              id="grocery-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {compressedFile && (
              <button
                type="button"
                onClick={handleScan}
                disabled={scanning || compressing || quota.remaining <= 0}
                className="sketch-pill sketch-interactive rounded-full bg-rust px-6 py-3 text-sm font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {scanning
                  ? "Scanning groceries with Gemini..."
                  : compressing
                    ? "Compressing photo..."
                    : "Scan Groceries"}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Step 2: Review & Confirm AI Estimates */}
      {scanId && (
        <form
          onSubmit={handleSaveToInventory}
          className="sketch-card space-y-5 rounded-3xl p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-ink/35 pb-3">
            <div>
              <p className="font-hand text-lg font-semibold text-rust">
                2. Review & Confirm Before Saving
              </p>
              <h2 className="font-serif text-2xl font-medium text-ink">
                Detected Groceries ({draftItems.length})
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Scanned with <span className="font-mono">{scanModel}</span>.
                Every AI-guessed expiry date is an{" "}
                <strong className="text-ink">estimate</strong> — edit or tick
                Confirm on each item before saving.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {unconfirmedCount > 0 && (
                <button
                  type="button"
                  onClick={confirmAllDates}
                  className="rounded-full border border-ink bg-sage-soft px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-sage hover:text-cream"
                >
                  Confirm all dates ({unconfirmedCount})
                </button>
              )}
              <button
                type="button"
                onClick={addManualDraftItem}
                className="rounded-full border border-ink/50 bg-cream px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-ink"
              >
                + Add missing item
              </button>
            </div>
          </div>

          {draftItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink/35 bg-cream p-6 text-center">
              <p className="font-serif text-lg text-ink">
                No food items were detected in this photo.
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                You can try a clearer photo or add items manually above.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {draftItems.map((item) => (
                <div
                  key={item.tempId}
                  className="sketch-card-light space-y-3 rounded-2xl p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.isExpiryEstimated && (
                        <span className="rounded-full border border-rust/60 bg-rust-soft px-2.5 py-0.5 text-[11px] font-semibold text-rust-dark">
                          AI expiry estimate
                        </span>
                      )}
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink">
                        <input
                          type="checkbox"
                          checked={item.confirmed}
                          onChange={(e) =>
                            updateDraftItem(item.tempId, {
                              confirmed: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-rust"
                        />
                        {item.confirmed
                          ? "Date confirmed"
                          : "Confirm or edit date"}
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeDraftItem(item.tempId)}
                      className="rounded-full border border-ink/25 bg-cream px-3 py-1 text-xs font-medium text-ink-muted hover:border-rust hover:text-rust"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={item.name}
                        onChange={(e) =>
                          updateDraftItem(item.tempId, { name: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-ink/45 bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-ink focus:bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:col-span-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                          Qty
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0.01"
                          required
                          value={item.quantity}
                          onChange={(e) =>
                            updateDraftItem(item.tempId, {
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
                          value={item.unit}
                          onChange={(e) =>
                            updateDraftItem(item.tempId, {
                              unit: e.target.value,
                            })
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
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        Category
                      </label>
                      <select
                        value={item.category}
                        onChange={(e) => {
                          const nextCat = e.target.value;
                          updateDraftItem(item.tempId, {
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

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        Storage
                      </label>
                      <select
                        value={item.storage || suggestStorageFromCategory(item.category)}
                        onChange={(e) =>
                          updateDraftItem(item.tempId, {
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

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        Expiry (Estimate · PKT)
                      </label>
                      <input
                        type="date"
                        required
                        value={item.expiryDate}
                        onChange={(e) =>
                          updateDraftItem(item.tempId, {
                            expiryDate: e.target.value,
                            isExpiryEstimated: false,
                            confirmed: true,
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-ink/45 bg-cream px-3 py-2 text-sm text-ink outline-none focus:border-ink focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {draftItems.length > 0 && (
            <div className="flex flex-col items-end gap-2 pt-2">
              {unconfirmedCount > 0 && (
                <p className="text-xs font-medium text-rust">
                  {unconfirmedCount} item{unconfirmedCount === 1 ? "" : "s"}{" "}
                  still need expiry date confirmation.
                </p>
              )}
              <button
                type="submit"
                disabled={saving || unconfirmedCount > 0}
                className="sketch-pill sketch-interactive w-full rounded-full bg-rust px-6 py-3 text-sm font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-55 sm:w-auto"
              >
                {saving
                  ? "Saving to Kitchen Shelves..."
                  : `Confirm & Save ${draftItems.length} Item${draftItems.length === 1 ? "" : "s"}`}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
