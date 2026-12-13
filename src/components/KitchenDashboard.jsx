"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ExpiryBadge from "@/components/ExpiryBadge";
import {
  FoodCategoryDoodle,
  GroceryBasketDoodle,
  HangingUtensilsDoodle,
  HerbPotDoodle,
  KettleDoodle,
  KitchenNotebookDoodle,
  PantryJarDoodle,
  RecipeBookDoodle,
  ScanLogbookDoodle,
  TeacupDoodle,
  VintageCameraDoodle,
  WallCalendarDoodle,
  WasteJournalDoodle,
} from "@/components/KitchenDoodles";

export default function KitchenDashboard({ user, previewItems, counts }) {
  const [fridgeOpen, setFridgeOpen] = useState(false);
  const [justEntered, setJustEntered] = useState(false);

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

  const alertTotal = counts.expired + counts.expiringSoon;
  const dietaryLabel =
    user?.preferences?.dietary && user.preferences.dietary !== "none"
      ? user.preferences.dietary
      : "No restriction";

  return (
    <div
      className={`space-y-7 ${
        justEntered ? "animate-kitchen-settle" : "animate-doodle-in"
      }`}
    >
      {/* Gentle cream veil fading away when arriving through the entrance doors */}
      {justEntered && (
        <div
          aria-hidden="true"
          className="animate-kitchen-veil pointer-events-none fixed inset-0 z-50 bg-cream"
        />
      )}
      {/* Cozy Kitchen Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-hand text-xl font-semibold text-rust">
            Welcome inside, {user?.name}
          </p>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Your Little Kitchen
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Click the vintage fridge to peek inside, check the wall calendar for
            expiring food, or open a cabinet below.
          </p>
        </div>

        <div className="hidden items-end gap-2 sm:flex">
          <PantryJarDoodle className="h-11 w-9" />
          <KettleDoodle className="h-14 w-14" />
          <HerbPotDoodle className="h-14 w-12" />
        </div>
      </header>

      {/* Main Illustrated Kitchen Wall Scene */}
      <section
        aria-label="Interactive illustrated kitchen"
        className="sketch-card relative overflow-hidden rounded-3xl p-5 sm:p-8"
      >
        {/* Decorative top kitchen shelf */}
        <div className="mb-6 flex items-end justify-between border-b-2 border-ink/75 pb-2">
          <div className="flex items-end gap-2">
            <TeacupDoodle className="h-10 w-10" />
            <PantryJarDoodle className="h-11 w-9" />
            <span className="hidden font-hand text-base text-ink-muted sm:inline">
              ~ top shelf ~
            </span>
          </div>
          <HangingUtensilsDoodle className="h-11 w-24 sm:h-12 sm:w-28" />
        </div>

        {/* 3-column kitchen wall on desktop: Left cabinet | Center Vintage Fridge | Right wall planner & notebook */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* LEFT: Grocery Basket -> Shopping List */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-4">
            <Link
              href="/shopping"
              className="sketch-card-light sketch-interactive group flex flex-1 flex-col justify-between rounded-2xl p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-hand text-lg font-semibold text-rust">
                    Grocery Basket
                  </span>
                  <h2 className="font-serif text-xl font-medium text-ink">
                    Shopping List
                  </h2>
                </div>
                <span className="rounded-full border border-ink/30 bg-sage-muted px-2.5 py-0.5 text-xs font-medium text-ink">
                  Market
                </span>
              </div>

              <div className="my-4 flex justify-center">
                <GroceryBasketDoodle className="h-24 w-28 transition-transform duration-300 group-hover:-translate-y-1" />
              </div>

              {/* Illustrated cabinet drawer */}
              <div className="drawer-slide rounded-xl border border-ink/75 bg-paper px-3.5 py-2.5 text-center">
                <span className="mx-auto mb-1.5 block h-1.5 w-10 rounded-full border border-ink bg-rust/80" />
                <p className="text-xs font-medium text-ink">
                  Manage list &amp; unpack into kitchen →
                </p>
              </div>
            </Link>

            {/* Kitchen Notebook -> Food Preferences */}
            <Link
              href="/profile"
              className="sketch-card-light sketch-interactive group flex flex-col justify-between rounded-2xl p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="font-hand text-lg font-semibold text-sage">
                    Kitchen Notebook
                  </span>
                  <h2 className="font-serif text-lg font-medium text-ink">
                    Food Preferences
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted capitalize">
                    Diet: {dietaryLabel} · Spice:{" "}
                    {user?.preferences?.spiceLevel || "medium"}
                  </p>
                </div>
                <KitchenNotebookDoodle className="h-16 w-16 shrink-0 transition-transform duration-300 group-hover:rotate-3" />
              </div>
            </Link>
          </div>

          {/* CENTER: Large Interactive Vintage Refrigerator -> My Inventory */}
          <div className="fridge-stage flex flex-col items-center justify-center lg:col-span-4">
            <div
              className={`relative w-full max-w-[310px] ${
                fridgeOpen ? "fridge-open" : ""
              }`}
            >
              {/* Fridge outer retro rounded body */}
              <div className="relative min-h-[400px] w-full rounded-[32px] border-2 border-ink bg-[#EFE9DB] p-3 shadow-[5px_5px_0_rgba(28,26,23,0.18)]">
                {/* INSIDE THE FRIDGE (revealed when door swings open) */}
                <div className="flex min-h-[372px] flex-col justify-between rounded-[22px] border border-ink/70 bg-[#FFFDF8] p-3.5">
                  <div>
                    <div className="flex items-center justify-between border-b border-dashed border-ink/35 pb-2">
                      <span className="font-hand text-lg font-semibold text-ink">
                        Inside the Fridge
                      </span>
                      <button
                        type="button"
                        onClick={() => setFridgeOpen(false)}
                        className="rounded-full border border-ink/30 bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink hover:border-ink"
                      >
                        Close
                      </button>
                    </div>

                    {previewItems.length === 0 ? (
                      <div className="py-10 text-center">
                        <p className="font-serif text-base text-ink">
                          Shelves are empty
                        </p>
                        <p className="mt-1 text-xs text-ink-muted">
                          Add groceries to see them chilled here.
                        </p>
                      </div>
                    ) : (
                      <ul className="mt-2.5 space-y-2">
                        {previewItems.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-ink/25 bg-cream px-2.5 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <FoodCategoryDoodle
                                category={item.category}
                                className="h-7 w-7 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-ink">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-ink-muted">
                                  {item.quantity} {item.unit}
                                </p>
                              </div>
                            </div>
                            <ExpiryBadge
                              status={item.expiryStatus}
                              label={
                                item.daysLeft < 0
                                  ? "Past"
                                  : item.daysLeft === 0
                                    ? "Today"
                                    : `${item.daysLeft}d`
                              }
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-3 pt-2 border-t border-dashed border-ink/35">
                    <Link
                      href="/inventory"
                      className="sketch-pill flex w-full items-center justify-center rounded-full bg-rust px-4 py-2 text-xs font-semibold text-cream transition hover:bg-rust-dark"
                    >
                      Open Full Inventory ({counts.total}) →
                    </Link>
                  </div>
                </div>

                {/* FRIDGE DOOR OVERLAY (swings open on click) */}
                <button
                  type="button"
                  onClick={() => setFridgeOpen(true)}
                  aria-expanded={fridgeOpen}
                  aria-label="Open vintage refrigerator door to peek at your inventory"
                  className={`fridge-door absolute inset-3 flex flex-col justify-between rounded-[24px] border-2 border-ink bg-sage-muted p-4 text-left ${
                    fridgeOpen ? "pointer-events-none" : "cursor-pointer"
                  }`}
                >
                  {/* Top freezer section */}
                  <div className="flex items-start justify-between border-b-2 border-ink/70 pb-4">
                    <div>
                      <span className="rounded-full border border-ink/50 bg-cream px-2.5 py-0.5 font-serif text-[11px] font-semibold tracking-[0.18em] text-ink">
                        FOODWISE
                      </span>
                      <p className="mt-2 font-hand text-xl font-semibold text-ink">
                        My Inventory
                      </p>
                    </div>
                    {/* Vintage chrome/rust freezer handle */}
                    <span className="mt-2 h-12 w-3 rounded-full border-2 border-ink bg-rust" />
                  </div>

                  {/* Middle fridge door with handwritten magnet note */}
                  <div className="my-auto flex flex-col items-center py-4">
                    <div className="w-full -rotate-1 rounded-xl border-2 border-ink bg-cream p-3.5 shadow-[3px_3px_0_rgba(28,26,23,0.12)]">
                      <span className="mx-auto mb-1 block h-2.5 w-2.5 rounded-full border border-ink bg-rust" />
                      <p className="text-center font-serif text-2xl font-medium text-ink">
                        {counts.total}{" "}
                        <span className="text-base font-normal text-ink-muted">
                          item{counts.total === 1 ? "" : "s"}
                        </span>
                      </p>
                      <p className="mt-1 text-center font-hand text-base text-ink-muted">
                        {counts.total === 0
                          ? "Ready to stock!"
                          : "Tap door to peek inside"}
                      </p>
                    </div>
                  </div>

                  {/* Lower handle & prompt */}
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-hand text-base font-semibold text-rust">
                      Click to open →
                    </span>
                    <span className="h-14 w-3 rounded-full border-2 border-ink bg-rust" />
                  </div>
                </button>
              </div>

              {/* Little retro fridge feet */}
              <div className="mx-8 flex justify-between">
                <span className="h-2.5 w-7 rounded-b-md border-x-2 border-b-2 border-ink bg-ink" />
                <span className="h-2.5 w-7 rounded-b-md border-x-2 border-b-2 border-ink bg-ink" />
              </div>
            </div>
          </div>

          {/* RIGHT: Wall Calendar (Expiry Alerts) + Cozy Shelf Note */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-4">
            <Link
              href="/alerts"
              className="sketch-card-light sketch-interactive group flex flex-1 flex-col justify-between rounded-2xl p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-hand text-lg font-semibold text-rust">
                    Wall Planner
                  </span>
                  <h2 className="font-serif text-xl font-medium text-ink">
                    Expiry Alerts
                  </h2>
                </div>
                <span
                  className={`rounded-full border border-ink px-2.5 py-0.5 text-xs font-semibold ${
                    alertTotal > 0
                      ? "bg-rust text-cream"
                      : "bg-sage-soft text-ink"
                  }`}
                >
                  {alertTotal > 0 ? `${alertTotal} due` : "All fresh"}
                </span>
              </div>

              <div className="my-4 flex justify-center">
                <WallCalendarDoodle className="h-24 w-24 transition-transform duration-300 group-hover:rotate-2" />
              </div>

              <div className="rounded-xl border border-dashed border-ink/45 bg-cream p-3 text-xs text-ink-muted">
                {alertTotal > 0 ? (
                  <span>
                    <strong className="text-ink">{counts.expired}</strong> past
                    date ·{" "}
                    <strong className="text-ink">{counts.expiringSoon}</strong>{" "}
                    within 3 days. Check board →
                  </span>
                ) : (
                  <span>
                    No items expiring in the next 3 days. Open planner →
                  </span>
                )}
              </div>
            </Link>

            {/* Quick direct link card to full shelf */}
            <Link
              href="/inventory"
              className="sketch-card-light sketch-interactive flex items-center justify-between rounded-2xl p-4"
            >
              <div>
                <p className="font-hand text-base font-semibold text-sage">
                  Full Shelf View
                </p>
                <p className="text-sm font-medium text-ink">
                  Search, filter & edit inventory
                </p>
              </div>
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ink bg-paper text-sm font-semibold text-ink"
              >
                →
              </span>
            </Link>
          </div>
        </div>

        {/* Lower Countertop: Recipes, AI Photo Scanner, Scan History & Waste Ledger */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t-2 border-ink/75 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/recipes"
            className="sketch-card-light sketch-interactive group flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <span className="font-hand text-base font-semibold text-rust">
                Recipe Book
              </span>
              <h2 className="font-serif text-lg font-medium text-ink">
                Cook What&apos;s Fresh
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Ranked meals &amp; swaps →
              </p>
            </div>
            <RecipeBookDoodle className="h-14 w-14 shrink-0 transition-transform duration-300 group-hover:-rotate-3" />
          </Link>

          <Link
            href="/scan"
            className="sketch-card-light sketch-interactive group flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <span className="font-hand text-base font-semibold text-rust">
                AI Scanner
              </span>
              <h2 className="font-serif text-lg font-medium text-ink">
                Scan Photo
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Snap &amp; confirm dates →
              </p>
            </div>
            <VintageCameraDoodle className="h-14 w-14 shrink-0 transition-transform duration-300 group-hover:-rotate-3" />
          </Link>

          <Link
            href="/scan/history"
            className="sketch-card-light sketch-interactive group flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <span className="font-hand text-base font-semibold text-sage">
                Scan Logbook
              </span>
              <h2 className="font-serif text-lg font-medium text-ink">
                Past Scans
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Review &amp; rate accuracy →
              </p>
            </div>
            <ScanLogbookDoodle className="h-14 w-14 shrink-0 transition-transform duration-300 group-hover:rotate-3" />
          </Link>

          <Link
            href="/waste"
            className="sketch-card-light sketch-interactive group flex items-center justify-between gap-3 rounded-2xl p-4"
          >
            <div>
              <span className="font-hand text-base font-semibold text-sage">
                Kitchen Ledger
              </span>
              <h2 className="font-serif text-lg font-medium text-ink">
                Waste Stats
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Used vs. wasted trends →
              </p>
            </div>
            <WasteJournalDoodle className="h-14 w-14 shrink-0 transition-transform duration-300 group-hover:rotate-3" />
          </Link>
        </div>
      </section>
    </div>
  );
}
