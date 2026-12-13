"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ExpiryBadge from "@/components/ExpiryBadge";
import InventoryForm from "@/components/InventoryForm";
import {
  GroceryBasketDoodle,
  HangingUtensilsDoodle,
  HerbPotDoodle,
  KettleDoodle,
  KitchenNotebookDoodle,
  PantryJarDoodle,
  RecipeBookDoodle,
  ScanLogbookDoodle,
  StorageContainerDoodle,
  TeacupDoodle,
  VintageCameraDoodle,
  WallCalendarDoodle,
  WasteJournalDoodle,
} from "@/components/KitchenDoodles";
import { WASTE_REASONS } from "@/lib/validators";
import { STORAGE_LABELS } from "@/lib/storage";
import { formatDisplayDate } from "@/lib/dates";

const MAX_PER_CABINET = 6;

const CABINET_META = [
  {
    key: "fridge",
    title: "Refrigerator",
    handLabel: "Chilled & Fresh",
    doorBg: "bg-[#8FA387]",
    doorText: "text-cream",
    emptyTitle: "Fridge shelves are clear",
    emptyText: "Add milk, eggs, or fresh produce to chill here.",
  },
  {
    key: "pantry",
    title: "Pantry Cupboard",
    handLabel: "Dry Goods & Grains",
    doorBg: "bg-paper",
    doorText: "text-ink",
    emptyTitle: "Pantry shelves are empty",
    emptyText: "Stock rice, daal, bread, pasta, or cooking oil here.",
  },
  {
    key: "spices",
    title: "Spice Cabinet",
    handLabel: "Masalas & Herbs",
    doorBg: "bg-rust-soft",
    doorText: "text-ink",
    emptyTitle: "No spices tucked in yet",
    emptyText: "Add turmeric, cumin, garam masala, or chili powder.",
  },
];

function shortExpiryText(item) {
  if (item.daysLeft < 0) return "Past";
  if (item.daysLeft === 0) return "Today";
  return `${item.daysLeft}d left`;
}

export default function KitchenDashboard({
  user,
  initialItems = [],
  todayMenu = { dayLabel: "Today", shortDate: "", entries: [] },
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [justEntered, setJustEntered] = useState(false);

  // Track which cabinet doors are open
  const [openCabinets, setOpenCabinets] = useState({
    fridge: false,
    pantry: false,
    spices: false,
  });

  // Tapped shelf item action modal
  const [selectedItem, setSelectedItem] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [showWastePicker, setShowWastePicker] = useState(false);
  const [wasteReason, setWasteReason] = useState(WASTE_REASONS[0]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("foodwise:just-entered") === "1") {
        sessionStorage.removeItem("foodwise:just-entered");
        setJustEntered(true);
        const timer = setTimeout(() => setJustEntered(false), 620);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  function toggleCabinet(key) {
    setOpenCabinets((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleOutcome(item, outcome, reason = "") {
    setBusy(true);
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

      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setSelectedItem(null);
      setShowWastePicker(false);
      window.dispatchEvent(new Event("foodwise:inventory-changed"));

      setNotice(
        outcome === "consumed"
          ? `Marked "${item.name}" as used.`
          : `Logged "${item.name}" as wasted (${reason || "Expired"}).`
      );
    } catch {
      setError("Network error while updating item.");
    } finally {
      setBusy(false);
    }
  }

  async function handleEdited(message) {
    setEditingItem(null);
    setSelectedItem(null);
    setNotice(message);
    window.dispatchEvent(new Event("foodwise:inventory-changed"));

    // Reload fresh sorted items from server
    try {
      const res = await fetch("/api/inventory?limit=50", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } catch {
      router.refresh();
    }
  }

  const alertTotal = items.filter(
    (i) => i.expiryStatus === "expired" || i.expiryStatus === "expiring_soon"
  ).length;

  const dietaryLabel =
    user?.preferences?.dietary && user.preferences.dietary !== "none"
      ? user.preferences.dietary
      : "No restriction";

  return (
    <div
      className={`w-full max-w-full space-y-7 overflow-x-hidden ${
        justEntered ? "animate-kitchen-settle" : "animate-doodle-in"
      }`}
    >
      {justEntered && (
        <div
          aria-hidden="true"
          className="animate-kitchen-veil pointer-events-none fixed inset-0 z-50 bg-cream"
        />
      )}

      {/* Cozy Kitchen Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            {user?.name}&apos;s Kitchen
          </h1>
        </div>

        <div className="hidden items-end gap-2 sm:flex">
          <PantryJarDoodle className="h-11 w-9" />
          <KettleDoodle className="h-14 w-14" />
          <HerbPotDoodle className="h-14 w-12" />
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border-[1.5px] border-sage bg-sage-muted px-4 py-3 text-sm text-ink"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-semibold text-ink hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border-[1.5px] border-rust bg-rust-soft px-4 py-3 text-sm text-rust-dark"
        >
          {error}
        </div>
      )}

      {/* Main Illustrated Kitchen Wall: Fridge, Pantry, Spice Cabinet */}
      <section
        aria-label="Interactive kitchen storage cabinets"
        className="sketch-card relative rounded-3xl p-4 sm:p-6"
      >
        <div className="mb-5 flex items-end justify-between border-b-2 border-ink/75 pb-2">
          <div className="flex items-end gap-2">
            <TeacupDoodle className="h-9 w-9" />
            <PantryJarDoodle className="h-10 w-8" />
          </div>
          <HangingUtensilsDoodle className="h-10 w-24 sm:h-11 sm:w-28" />
        </div>

        {/* 3 Opening Storage Cabinets */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {CABINET_META.map((cabinet) => {
            const isOpen = openCabinets[cabinet.key];
            const cabinetItems = items.filter(
              (item) => item.storage === cabinet.key
            );
            const shownItems = cabinetItems.slice(0, MAX_PER_CABINET);
            const urgentCount = cabinetItems.filter(
              (i) =>
                i.expiryStatus === "expired" ||
                i.expiryStatus === "expiring_soon"
            ).length;

            return (
              <div
                key={cabinet.key}
                className={`fridge-stage relative ${isOpen ? "fridge-open" : ""}`}
              >
                <div className="relative min-h-[380px] w-full rounded-[28px] border-2 border-ink bg-[#EFE9DB] p-2.5 shadow-[4px_4px_0_rgba(28,26,23,0.16)]">
                  {/* INSIDE THE CABINET (shelves with drawn jars, boxes & bottles) */}
                  <div className="flex min-h-[356px] flex-col justify-between rounded-[20px] border border-ink/70 bg-[#FFFDF8] p-3">
                    <div>
                      <div className="flex items-center justify-between border-b border-dashed border-ink/35 pb-2">
                        <div>
                          <span className="font-serif text-base font-semibold text-ink">
                            {cabinet.title}
                          </span>
                          <span className="ml-1.5 text-xs text-ink-muted">
                            ({cabinetItems.length})
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleCabinet(cabinet.key)}
                          className="rounded-full border border-ink/40 bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink hover:border-ink"
                        >
                          Close
                        </button>
                      </div>

                      {shownItems.length === 0 ? (
                        <div className="flex flex-col items-center px-3 py-10 text-center">
                          <StorageContainerDoodle
                            storage={cabinet.key}
                            category={
                              cabinet.key === "fridge"
                                ? "Dairy"
                                : cabinet.key === "spices"
                                  ? "Spices"
                                  : "Grains"
                            }
                            className="h-14 w-12 opacity-60"
                          />
                          <p className="mt-2 font-serif text-base font-medium text-ink">
                            {cabinet.emptyTitle}
                          </p>
                          <p className="mt-1 text-xs text-ink-muted">
                            {cabinet.emptyText}
                          </p>
                          <Link
                            href="/inventory?add=1"
                            className="mt-3 rounded-full border border-ink bg-paper px-3.5 py-1 text-xs font-semibold text-ink hover:bg-paper-deep"
                          >
                            + Add item
                          </Link>
                        </div>
                      ) : (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {shownItems.map((item) => {
                            const expiryColor =
                              item.expiryStatus === "expired"
                                ? "text-rust-dark border-rust bg-rust-soft"
                                : item.expiryStatus === "expiring_soon"
                                  ? "text-rust border-rust/60 bg-cream"
                                  : "text-ink border-sage bg-sage-soft";

                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setSelectedItem(item);
                                  setShowWastePicker(false);
                                }}
                                className="flex flex-col items-center rounded-xl border border-ink/30 bg-cream p-2 text-center transition hover:-translate-y-0.5 hover:border-ink hover:bg-paper"
                              >
                                <StorageContainerDoodle
                                  category={item.category}
                                  storage={item.storage}
                                  expiryStatus={item.expiryStatus}
                                  className="h-11 w-10"
                                />
                                <span className="mt-1 line-clamp-1 w-full text-xs font-semibold text-ink">
                                  {item.name}
                                </span>
                                <span
                                  className={`mt-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${expiryColor}`}
                                >
                                  {shortExpiryText(item)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 border-t border-dashed border-ink/35 pt-2">
                      <Link
                        href={`/inventory?storage=${cabinet.key}`}
                        className="sketch-pill flex w-full items-center justify-center rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-paper-deep"
                      >
                        See all in {STORAGE_LABELS[cabinet.key]} (
                        {cabinetItems.length}) →
                      </Link>
                    </div>
                  </div>

                  {/* ANIMATED CABINET DOOR (swings open on tap, < 1s) */}
                  <button
                    type="button"
                    onClick={() => toggleCabinet(cabinet.key)}
                    aria-expanded={isOpen}
                    aria-label={`Open ${cabinet.title} door`}
                    className={`fridge-door absolute inset-2.5 flex flex-col justify-between rounded-[22px] border-2 border-ink p-4 text-left ${
                      cabinet.doorBg
                    } ${isOpen ? "pointer-events-none" : "cursor-pointer"}`}
                  >
                    <div className="flex items-start justify-between border-b border-ink/40 pb-3">
                      <div>
                        <span className="rounded-full border border-ink/60 bg-cream px-2.5 py-0.5 font-hand text-sm font-semibold text-ink">
                          {cabinet.handLabel}
                        </span>
                        <h2
                          className={`mt-2 font-serif text-2xl font-medium ${cabinet.doorText}`}
                        >
                          {cabinet.title}
                        </h2>
                      </div>
                      <span className="mt-2 h-10 w-2.5 rounded-full border-2 border-ink bg-rust" />
                    </div>

                    {/* Door note card */}
                    <div className="my-auto py-4">
                      <div className="rounded-2xl border-[1.5px] border-ink bg-cream p-3.5 text-center shadow-[2px_2px_0_rgba(28,26,23,0.12)]">
                        <p className="font-serif text-2xl font-medium text-ink">
                          {cabinetItems.length}{" "}
                          <span className="text-sm font-normal text-ink-muted">
                            item{cabinetItems.length === 1 ? "" : "s"}
                          </span>
                        </p>
                        {urgentCount > 0 ? (
                          <p className="mt-1 text-xs font-semibold text-rust">
                            {urgentCount} expiring soon or past date
                          </p>
                        ) : (
                          <p className="mt-1 font-hand text-base text-ink-muted">
                            {cabinetItems.length === 0
                              ? "Ready to stock"
                              : "All looking fresh"}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full border border-ink/60 bg-cream px-3 py-1 font-hand text-sm font-semibold text-rust`}
                      >
                        Tap to open →
                      </span>
                      <span className="h-11 w-2.5 rounded-full border-2 border-ink bg-rust" />
                    </div>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pinned Corkboard Menu of Today's Meals */}
        <div className="corkboard-frame mt-6 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 rounded-full border border-ink bg-rust shadow-xs"
              />
              <h2 className="font-serif text-xl font-semibold text-ink">
                Today&apos;s Menu Corkboard ({todayMenu.dayLabel}
                {todayMenu.shortDate ? `, ${todayMenu.shortDate}` : ""})
              </h2>
            </div>

            <Link
              href="/meal-plan"
              className="sketch-pill rounded-full bg-cream px-3.5 py-1 text-xs font-semibold text-ink transition hover:bg-paper-deep"
            >
              Open Full Menu Board →
            </Link>
          </div>

          {todayMenu.entries.length === 0 ? (
            <div className="cork-note relative rounded-xl p-5 pt-6 text-center">
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-ink bg-rust"
              />
              <p className="font-serif text-base font-medium text-ink">
                No meals pinned for {todayMenu.dayLabel} yet
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Plan breakfast, lunch, or dinner on your Weekly Menu Board.
              </p>
              <Link
                href="/meal-plan"
                className="sketch-pill mt-3 inline-flex rounded-full bg-rust px-4 py-1.5 text-xs font-semibold text-cream transition hover:bg-rust-dark"
              >
                + Pin Today&apos;s Meals
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {["breakfast", "lunch", "dinner"].map((slot, idx) => {
                const entry = todayMenu.entries.find((e) => e.slot === slot);
                const pinColor = idx === 1 ? "bg-sage" : "bg-rust";

                return (
                  <div
                    key={slot}
                    className="cork-note relative rounded-xl p-3.5 pt-4"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute left-1/2 top-1.5 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-ink ${pinColor}`}
                    />
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      {slot}
                    </p>
                    {entry ? (
                      <p
                        className={`mt-1 font-serif text-base font-medium ${
                          entry.entryType === "skip"
                            ? "italic text-ink-muted"
                            : "text-ink"
                        }`}
                      >
                        {entry.recipeTitle}
                      </p>
                    ) : (
                      <Link
                        href="/meal-plan"
                        className="mt-1 inline-block text-xs font-medium text-rust hover:underline"
                      >
                        + Pin {slot}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Lower Kitchen Wall Rooms */}
        <div className="mt-6 grid grid-cols-1 gap-3 border-t-2 border-ink/75 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/alerts"
            className="sketch-card-light sketch-interactive flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">
                Expiry Alerts ({alertTotal})
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Due within 3 days →
              </p>
            </div>
            <WallCalendarDoodle className="h-14 w-14 shrink-0" />
          </Link>

          <Link
            href="/shopping"
            className="sketch-card-light sketch-interactive flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">
                Shopping List
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Check off &amp; unpack →
              </p>
            </div>
            <GroceryBasketDoodle className="h-14 w-16 shrink-0" />
          </Link>

          <Link
            href="/recipes"
            className="sketch-card-light sketch-interactive flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">
                Recipes
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Cook what&apos;s fresh →
              </p>
            </div>
            <RecipeBookDoodle className="h-14 w-14 shrink-0" />
          </Link>

          <Link
            href="/meal-plan"
            className="sketch-card-light sketch-interactive flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">
                Meal Plan
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Plan your week →
              </p>
            </div>
            <WallCalendarDoodle className="h-14 w-14 shrink-0" />
          </Link>

          <Link
            href="/scan"
            className="sketch-card-light sketch-interactive flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">
                Scan Photo
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Add from groceries →
              </p>
            </div>
            <VintageCameraDoodle className="h-14 w-14 shrink-0" />
          </Link>

          <Link
            href="/scan/history"
            className="sketch-card-light sketch-interactive flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">
                Past Scans
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Scan history →
              </p>
            </div>
            <ScanLogbookDoodle className="h-14 w-14 shrink-0" />
          </Link>

          <Link
            href="/waste"
            className="sketch-card-light sketch-interactive flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">
                Waste Stats
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Used vs. wasted →
              </p>
            </div>
            <WasteJournalDoodle className="h-14 w-14 shrink-0" />
          </Link>
        </div>

        {/* Quiet notebook link */}
        <div className="mt-4 flex items-center justify-between rounded-2xl border border-dashed border-ink/35 bg-cream px-4 py-3">
          <div className="flex items-center gap-3">
            <KitchenNotebookDoodle className="h-10 w-10 shrink-0" />
            <div className="text-xs text-ink-muted">
              <span className="font-semibold text-ink">Food Preferences:</span>{" "}
              <span className="capitalize">
                {dietaryLabel} · {user?.preferences?.spiceLevel || "medium"} spice
              </span>
            </div>
          </div>
          <Link
            href="/profile"
            className="rounded-full border border-ink/40 bg-paper px-3 py-1 text-xs font-semibold text-ink hover:border-ink"
          >
            Edit →
          </Link>
        </div>
      </section>

      {/* Item Action Modal (tapping a jar/box/bottle opens Used, Wasted, Edit) */}
      {selectedItem && !editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shelf-item-title"
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => !busy && setSelectedItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="sketch-card w-full max-w-md rounded-t-3xl p-6 sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-dashed border-ink/35 pb-3">
              <div className="flex items-center gap-3">
                <StorageContainerDoodle
                  category={selectedItem.category}
                  storage={selectedItem.storage}
                  expiryStatus={selectedItem.expiryStatus}
                  className="h-14 w-12 shrink-0"
                />
                <div>
                  <p className="font-hand text-base font-semibold text-rust">
                    {STORAGE_LABELS[selectedItem.storage]} · {selectedItem.category}
                  </p>
                  <h2
                    id="shelf-item-title"
                    className="font-serif text-2xl font-medium text-ink"
                  >
                    {selectedItem.name}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => setSelectedItem(null)}
                aria-label="Close"
                className="rounded-full border border-ink/40 bg-cream px-2.5 py-1 text-xs font-medium text-ink"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
              <span>
                <strong className="text-ink">
                  {selectedItem.quantity} {selectedItem.unit}
                </strong>{" "}
                · {formatDisplayDate(selectedItem.expiryDate)}
              </span>
              <ExpiryBadge
                status={selectedItem.expiryStatus}
                label={selectedItem.expiryLabel}
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  handleOutcome(selectedItem, "consumed", "Used in meal")
                }
                className="flex-1 rounded-full border border-ink bg-sage-soft px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-sage hover:text-cream disabled:opacity-60"
              >
                {busy ? "Saving..." : "Used"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => setShowWastePicker((v) => !v)}
                className="flex-1 rounded-full border border-rust bg-cream px-4 py-2.5 text-xs font-semibold text-rust transition hover:bg-rust-soft disabled:opacity-60"
              >
                Wasted
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => setEditingItem(selectedItem)}
                className="flex-1 rounded-full border border-ink/50 bg-paper px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-ink disabled:opacity-60"
              >
                Edit
              </button>
            </div>

            {showWastePicker && (
              <div className="mt-4 rounded-2xl border border-rust/60 bg-cream p-3.5">
                <p className="text-xs font-semibold text-ink">
                  Why was &ldquo;{selectedItem.name}&rdquo; wasted?
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {WASTE_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setWasteReason(reason)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        wasteReason === reason
                          ? "border-ink bg-rust text-cream"
                          : "border-ink/30 bg-paper text-ink-muted"
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleOutcome(selectedItem, "wasted", wasteReason)
                  }
                  className="mt-3 rounded-full border border-ink bg-rust px-4 py-1.5 text-xs font-semibold text-cream hover:bg-rust-dark disabled:opacity-60"
                >
                  Confirm Wasted
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Modal triggered from tapping a shelf item */}
      {editingItem && (
        <InventoryForm
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSaved={handleEdited}
        />
      )}
    </div>
  );
}
