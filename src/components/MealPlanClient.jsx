"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { WallCalendarDoodle } from "@/components/KitchenDoodles";
import { addDaysToDateString, getWeekStartInPakistan } from "@/lib/dates";
import { getOrChoiceOptions } from "@/lib/ingredientParser";

const SLOTS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
];

export default function MealPlanClient() {
  const thisWeekStart = getWeekStartInPakistan();
  const [weekStart, setWeekStart] = useState(thisWeekStart);
  const [todayInPakistan, setTodayInPakistan] = useState("");
  const [days, setDays] = useState([]);
  const [entries, setEntries] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [missingForWeek, setMissingForWeek] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Recipe picker modal state
  const [pickingSlot, setPickingSlot] = useState(null); // { day, dayLabel, slot, slotLabel }
  const [recipeSearch, setRecipeSearch] = useState("");
  const [savingSlot, setSavingSlot] = useState(false);

  // "Or" picker before adding week's missing items to shopping list
  const [showOrPicker, setShowOrPicker] = useState(false);
  const [orSelections, setOrSelections] = useState({});
  const [addingToShopping, setAddingToShopping] = useState(false);

  const fetchPlan = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(
        `/api/meal-plan?weekStart=${encodeURIComponent(weekStart)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load your meal plan.");
        return;
      }

      setDays(data.days || []);
      setEntries(data.entries || []);
      setRecipes(data.recipes || []);
      setMissingForWeek(data.missingForWeek || []);
      setTodayInPakistan(data.todayInPakistan || "");
    } catch {
      setError("Network error while loading your meal plan.");
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  async function handleSaveSlot(payload) {
    if (!pickingSlot || savingSlot) return;
    setSavingSlot(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekStart,
          day: pickingSlot.day,
          slot: pickingSlot.slot,
          ...payload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update meal slot.");
        return;
      }

      setPickingSlot(null);
      setRecipeSearch("");
      await fetchPlan();
    } catch {
      setError("Network error while saving meal.");
    } finally {
      setSavingSlot(false);
    }
  }

  async function handleRemoveEntry(entryId) {
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/meal-plan", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart, entryId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not remove meal.");
        return;
      }

      await fetchPlan();
    } catch {
      setError("Network error while removing meal.");
    }
  }

  async function submitWeekToShopping(overrides = {}) {
    setAddingToShopping(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch("/api/meal-plan/to-shopping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart, overrides }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add missing items to shopping list.");
        return;
      }

      setShowOrPicker(false);
      if (data.addedCount > 0) {
        setNotice(
          `Added ${data.addedCount} missing item${data.addedCount === 1 ? "" : "s"} to your shopping list${
            data.skippedCount > 0
              ? ` (${data.skippedCount} already on list)`
              : ""
          }.`
        );
      } else {
        setNotice(
          "All missing ingredients for this week are already on your shopping list."
        );
      }
    } catch {
      setError("Network error while adding to shopping list.");
    } finally {
      setAddingToShopping(false);
    }
  }

  function handleClickAddWeekToShopping() {
    if (missingForWeek.length === 0) return;

    const orItems = missingForWeek
      .map((item) => ({
        originalName: item.name,
        options: getOrChoiceOptions(item.name),
      }))
      .filter((entry) => entry.options.length > 0);

    if (orItems.length > 0) {
      const defaults = {};
      for (const entry of orItems) {
        defaults[entry.originalName] = entry.options[0];
      }
      setOrSelections(defaults);
      setShowOrPicker(true);
      return;
    }

    submitWeekToShopping();
  }

  function findEntry(dayKey, slotKey) {
    return entries.find((e) => e.day === dayKey && e.slot === slotKey);
  }

  const weekRangeLabel =
    days.length === 7
      ? `${days[0].shortDate} – ${days[6].shortDate}`
      : weekStart;

  const filteredRecipes = recipes.filter((r) =>
    r.title.toLowerCase().includes(recipeSearch.trim().toLowerCase())
  );

  return (
    <div className="space-y-6 animate-doodle-in">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3">
          <WallCalendarDoodle className="hidden h-14 w-14 shrink-0 sm:block" />
          <div>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Weekly Meal Plan
            </h1>
            <p className="mt-0.5 text-sm text-ink-muted">{weekRangeLabel}</p>
          </div>
        </div>

        <button
          type="button"
          disabled={missingForWeek.length === 0 || addingToShopping}
          onClick={handleClickAddWeekToShopping}
          className="sketch-pill sketch-interactive inline-flex items-center justify-center rounded-full bg-rust px-5 py-2.5 text-xs font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
        >
          {addingToShopping
            ? "Adding..."
            : `Add Missing to Shopping List (${missingForWeek.length})`}
        </button>
      </header>

      {/* Week Switcher */}
      <section className="sketch-card-light flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekStart((w) => addDaysToDateString(w, -7))}
            className="rounded-full border border-ink/40 bg-paper px-3.5 py-1 text-xs font-semibold text-ink hover:border-ink"
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={() => setWeekStart(thisWeekStart)}
            className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${
              weekStart === thisWeekStart
                ? "border-ink bg-ink text-cream"
                : "border-ink/40 bg-cream text-ink hover:border-ink"
            }`}
          >
            This Week
          </button>
          <button
            type="button"
            onClick={() => setWeekStart((w) => addDaysToDateString(w, 7))}
            className="rounded-full border border-ink/40 bg-paper px-3.5 py-1 text-xs font-semibold text-ink hover:border-ink"
          >
            Next →
          </button>
        </div>

        <span className="text-xs text-ink-muted">
          {entries.length} meal{entries.length === 1 ? "" : "s"} planned
        </span>
      </section>

      {/* Inline picker for "or" missing items across the week */}
      {showOrPicker && (
        <section className="sketch-card space-y-3 rounded-3xl p-5">
          <p className="font-hand text-lg font-semibold text-rust">
            Pick the exact item(s) to add to your shopping list:
          </p>
          <div className="space-y-2.5">
            {missingForWeek
              .map((item) => ({
                originalName: item.name,
                options: getOrChoiceOptions(item.name),
              }))
              .filter((entry) => entry.options.length > 0)
              .map((entry) => (
                <div
                  key={entry.originalName}
                  className="rounded-xl border border-ink/25 bg-cream p-3"
                >
                  <p className="text-xs font-semibold text-ink">
                    {entry.originalName}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {entry.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setOrSelections((prev) => ({
                            ...prev,
                            [entry.originalName]: opt,
                          }))
                        }
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          orSelections[entry.originalName] === opt
                            ? "border-ink bg-rust text-cream"
                            : "border-ink/35 bg-paper text-ink hover:border-ink"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={addingToShopping}
              onClick={() => submitWeekToShopping(orSelections)}
              className="sketch-pill rounded-full bg-rust px-4 py-1.5 text-xs font-semibold text-cream hover:bg-rust-dark disabled:opacity-60"
            >
              {addingToShopping ? "Adding..." : "Confirm & Add to Shopping List"}
            </button>
            <button
              type="button"
              onClick={() => setShowOrPicker(false)}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {notice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-sage bg-sage-muted px-4 py-3 text-sm text-ink"
        >
          <span>{notice}</span>
          <div className="flex items-center gap-3">
            <Link
              href="/shopping"
              className="text-xs font-semibold text-rust underline-offset-2 hover:underline"
            >
              Open Shopping List →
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
            onClick={fetchPlan}
            className="rounded-full border border-rust bg-cream px-3.5 py-1 text-xs font-semibold text-rust-dark hover:bg-rust hover:text-cream"
          >
            Retry
          </button>
        </div>
      )}

      {/* 7-Day Corkboard Menu */}
      {loading ? (
        <div aria-label="Loading weekly meal plan" className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-3xl border border-ink/25 bg-paper"
            />
          ))}
        </div>
      ) : (
        <section
          aria-label="Weekly menu corkboard"
          className="corkboard-frame rounded-3xl p-4 sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink bg-cream px-3 py-1 font-hand text-base font-semibold text-ink shadow-xs">
              <span className="h-2.5 w-2.5 rounded-full border border-ink bg-rust" />
              Weekly Menu Board
            </span>
          </div>

          <div className="space-y-3.5">
            {days.map((day, dayIdx) => {
              const isToday = day.dateStr === todayInPakistan;
              const pinColor = dayIdx % 2 === 0 ? "bg-rust" : "bg-sage";

              return (
                <section
                  key={day.key}
                  className={`cork-note relative rounded-2xl p-4 pt-5 ${
                    isToday ? "ring-2 ring-rust ring-offset-2 ring-offset-[#D6B88E]" : ""
                  }`}
                >
                  {/* Decorative push-pin */}
                  <span
                    aria-hidden="true"
                    className={`absolute left-1/2 top-2 h-3 w-3 -translate-x-1/2 rounded-full border border-ink shadow-xs ${pinColor}`}
                  />

                  <div className="mb-3 flex items-center justify-between border-b border-dashed border-ink/30 pb-2">
                    <div className="flex items-center gap-2">
                      <h2 className="font-serif text-lg font-medium text-ink">
                        {day.fullLabel}
                      </h2>
                      <span className="text-xs text-ink-muted">
                        {day.shortDate}
                      </span>
                    </div>
                    {isToday && (
                      <span className="rounded-full border border-rust bg-rust-soft px-2.5 py-0.5 text-[11px] font-semibold text-rust-dark">
                        Today
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {SLOTS.map((slot) => {
                      const entry = findEntry(day.key, slot.key);

                      return (
                        <div
                          key={slot.key}
                          className="flex flex-col justify-between rounded-xl border border-ink/25 bg-paper/75 p-3"
                        >
                          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                            {slot.label}
                          </span>

                          {entry ? (
                            <div className="mt-2 flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p
                                  className={`truncate font-serif text-sm font-medium ${
                                    entry.entryType === "skip"
                                      ? "italic text-ink-muted"
                                      : "text-ink"
                                  }`}
                                >
                                  {entry.recipeTitle}
                                </p>
                                {entry.entryType === "leftovers" ? (
                                  <span className="mt-1 inline-block rounded-full border border-sage bg-sage-soft px-2 py-0.5 text-[10px] font-semibold text-ink">
                                    Leftovers / Repeat
                                  </span>
                                ) : entry.entryType === "skip" ? (
                                  <span className="mt-1 inline-block rounded-full border border-ink/25 bg-cream px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                                    No cooking
                                  </span>
                                ) : (
                                  entry.cuisine && (
                                    <span className="mt-1 inline-block rounded-full border border-ink/25 bg-cream px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                                      {entry.cuisine}
                                    </span>
                                  )
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPickingSlot({
                                      day: day.key,
                                      dayLabel: day.fullLabel,
                                      slot: slot.key,
                                      slotLabel: slot.label,
                                    })
                                  }
                                  title="Swap meal"
                                  className="rounded-full border border-ink/30 bg-cream px-2 py-0.5 text-[11px] font-medium text-ink hover:border-ink"
                                >
                                  Swap
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveEntry(entry.id)}
                                  aria-label={`Remove ${entry.recipeTitle}`}
                                  className="rounded-full border border-ink/25 bg-cream px-2 py-0.5 text-xs text-ink-muted hover:border-rust hover:text-rust"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setPickingSlot({
                                  day: day.key,
                                  dayLabel: day.fullLabel,
                                  slot: slot.key,
                                  slotLabel: slot.label,
                                })
                              }
                              className="mt-2 rounded-xl border border-dashed border-ink/40 bg-cream/80 px-3 py-2 text-xs font-medium text-ink-muted transition hover:border-ink hover:bg-cream hover:text-ink"
                            >
                              + Add meal
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </section>
      )}

      {/* Recipe Picker Modal */}
      {pickingSlot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pick-recipe-title"
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => !savingSlot && setPickingSlot(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="sketch-card flex max-h-[82vh] w-full max-w-lg flex-col rounded-t-3xl p-5 sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-dashed border-ink/35 pb-3">
              <div>
                <p className="font-hand text-lg font-semibold text-rust">
                  {pickingSlot.dayLabel} · {pickingSlot.slotLabel}
                </p>
                <h2
                  id="pick-recipe-title"
                  className="font-serif text-2xl font-medium text-ink"
                >
                  Pick a Recipe
                </h2>
              </div>
              <button
                type="button"
                disabled={savingSlot}
                onClick={() => setPickingSlot(null)}
                aria-label="Close"
                className="rounded-full border border-ink/40 bg-cream px-2.5 py-1 text-xs font-medium text-ink"
              >
                ✕
              </button>
            </div>

            {/* Quick Options: Repeat Lunch, Leftovers, or Skip */}
            <div className="mt-3 space-y-2 rounded-2xl border border-dashed border-ink/35 bg-cream p-3">
              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const sameDayLunch =
                    pickingSlot.slot === "dinner"
                      ? entries.find(
                          (e) =>
                            e.day === pickingSlot.day &&
                            e.slot === "lunch" &&
                            e.entryType === "recipe"
                        )
                      : null;

                  return sameDayLunch ? (
                    <button
                      type="button"
                      disabled={savingSlot}
                      onClick={() =>
                        handleSaveSlot({
                          entryType: "leftovers",
                          label: `Repeat Lunch: ${sameDayLunch.recipeTitle}`,
                        })
                      }
                      className="rounded-full border border-ink bg-sage-soft px-3 py-1 text-xs font-semibold text-ink hover:bg-sage hover:text-cream disabled:opacity-60"
                    >
                      Repeat Lunch ({sameDayLunch.recipeTitle})
                    </button>
                  ) : null;
                })()}

                <button
                  type="button"
                  disabled={savingSlot}
                  onClick={() =>
                    handleSaveSlot({
                      entryType: "leftovers",
                      label: "Leftovers",
                    })
                  }
                  className="rounded-full border border-sage bg-sage-muted px-3 py-1 text-xs font-semibold text-ink hover:bg-sage-soft disabled:opacity-60"
                >
                  Leftovers
                </button>

                <button
                  type="button"
                  disabled={savingSlot}
                  onClick={() => handleSaveSlot({ entryType: "skip" })}
                  className="rounded-full border border-ink/40 bg-paper px-3 py-1 text-xs font-semibold text-ink-muted hover:border-ink hover:text-ink disabled:opacity-60"
                >
                  Skip this meal
                </button>
              </div>

              {/* Repeat any already-planned cooked meal from this week as leftovers */}
              {(() => {
                const cookedThisWeek = [
                  ...new Set(
                    entries
                      .filter((e) => e.entryType === "recipe")
                      .map((e) => e.recipeTitle)
                  ),
                ];
                if (cookedThisWeek.length === 0) return null;

                return (
                  <div className="pt-1">
                    <p className="text-[11px] font-medium text-ink-muted">
                      Or repeat a cooked meal from this week:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {cookedThisWeek.map((title) => (
                        <button
                          key={title}
                          type="button"
                          disabled={savingSlot}
                          onClick={() =>
                            handleSaveSlot({
                              entryType: "leftovers",
                              label: `Leftovers: ${title}`,
                            })
                          }
                          className="rounded-full border border-ink/30 bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink hover:border-ink disabled:opacity-60"
                        >
                          Leftovers: {title}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            <input
              type="search"
              value={recipeSearch}
              onChange={(e) => setRecipeSearch(e.target.value)}
              placeholder="Or search recipes to cook..."
              className="mt-3 w-full rounded-xl border-[1.5px] border-ink/50 bg-cream px-3.5 py-2 text-sm text-ink outline-none focus:border-ink focus:bg-white"
            />

            <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
              {filteredRecipes.length === 0 ? (
                <p className="py-8 text-center text-sm text-ink-muted">
                  No matching recipes found.
                </p>
              ) : (
                filteredRecipes.map((recipe) => (
                  <button
                    key={recipe.id}
                    type="button"
                    disabled={savingSlot}
                    onClick={() =>
                      handleSaveSlot({
                        entryType: "recipe",
                        recipeId: recipe.id,
                      })
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-ink/30 bg-cream px-4 py-3 text-left transition hover:border-ink hover:bg-paper disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-serif text-base font-medium text-ink">
                        {recipe.title}
                      </p>
                      <p className="text-xs text-ink-muted">{recipe.cuisine}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded-full border border-sage bg-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                        {recipe.matchPercent}%
                      </span>
                      {recipe.urgentMatches > 0 && (
                        <span className="rounded-full border border-rust bg-rust-soft px-2 py-0.5 text-[11px] font-semibold text-rust-dark">
                          {recipe.urgentMatches} soon
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
