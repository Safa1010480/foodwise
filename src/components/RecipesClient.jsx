"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RecipeBookDoodle } from "@/components/KitchenDoodles";
import { getOrChoiceOptions } from "@/lib/ingredientParser";

export default function RecipesClient() {
  const [recipes, setRecipes] = useState([]);
  const [cuisines, setCuisines] = useState([]);
  const [totalSeeded, setTotalSeeded] = useState(0);
  const [filteredOutCount, setFilteredOutCount] = useState(0);
  const [quota, setQuota] = useState({ used: 0, limit: 20, remaining: 20 });
  const [preferences, setPreferences] = useState({});

  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedCuisine, setSelectedCuisine] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Per-recipe UI states
  const [expandedId, setExpandedId] = useState(null);
  const [busyFavId, setBusyFavId] = useState(null);
  const [busyShopId, setBusyShopId] = useState(null);
  const [pickingRecipeId, setPickingRecipeId] = useState(null);
  const [orSelections, setOrSelections] = useState({});
  const [explainingId, setExplainingId] = useState(null);
  const [explanations, setExplanations] = useState({});

  const fetchRecipes = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (onlyFavorites) params.set("favorites", "1");
      if (selectedCuisine !== "All") params.set("cuisine", selectedCuisine);

      const res = await fetch(`/api/recipes?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not load recipes.");
        return;
      }

      setRecipes(data.recipes || []);
      setCuisines(data.cuisines || []);
      setTotalSeeded(data.totalSeeded || 0);
      setFilteredOutCount(data.filteredOutCount || 0);
      if (data.quota) setQuota(data.quota);
      setPreferences(data.preferences || {});
    } catch {
      setError("Network error while loading recipes. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [onlyFavorites, selectedCuisine]);

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  async function handleToggleFavorite(recipeId) {
    setBusyFavId(recipeId);
    setError("");

    try {
      const res = await fetch("/api/recipes/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not update favourite.");
        return;
      }

      setRecipes((prev) => {
        const updated = prev.map((r) =>
          r.id === recipeId ? { ...r, isFavorite: data.isFavorite } : r
        );
        return onlyFavorites ? updated.filter((r) => r.isFavorite) : updated;
      });
    } catch {
      setError("Network error while saving favourite.");
    } finally {
      setBusyFavId(null);
    }
  }

  async function submitMissingToShopping(recipe, chosenMap = {}) {
    if (!recipe.missingIngredients?.length) return;
    setBusyShopId(recipe.id);
    setError("");
    setNotice("");

    try {
      const items = recipe.missingIngredients.map((ing) => ({
        name: chosenMap[ing.name] || ing.name,
        quantity: 1,
        unit: "pcs",
        sourceRecipeTitle: recipe.title,
      }));

      const res = await fetch("/api/shopping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not add items to shopping list.");
        return;
      }

      setPickingRecipeId(null);

      if (data.addedCount > 0) {
        setNotice(
          `Added ${data.addedCount} missing item${data.addedCount === 1 ? "" : "s"} from "${recipe.title}" to your shopping list${
            data.skippedCount > 0
              ? ` (${data.skippedCount} already on list)`
              : ""
          }.`
        );
      } else {
        setNotice(
          `All missing items for "${recipe.title}" are already on your shopping list.`
        );
      }
    } catch {
      setError("Network error while adding to shopping list.");
    } finally {
      setBusyShopId(null);
    }
  }

  function handleAddMissingToShopping(recipe) {
    if (!recipe.missingIngredients?.length) return;

    const orItems = recipe.missingIngredients
      .map((ing) => ({
        originalName: ing.name,
        options: getOrChoiceOptions(ing.name),
      }))
      .filter((entry) => entry.options.length > 0);

    // If any missing ingredient is an "or" choice, let the user pick the actual item first
    if (orItems.length > 0) {
      const defaults = {};
      for (const entry of orItems) {
        defaults[entry.originalName] = entry.options[0];
      }
      setOrSelections(defaults);
      setPickingRecipeId(recipe.id);
      return;
    }

    submitMissingToShopping(recipe);
  }

  async function handleExplain(recipeId) {
    setExplainingId(recipeId);
    setError("");

    try {
      const res = await fetch("/api/recipes/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId }),
      });
      const data = await res.json();

      if (data.quota) {
        setQuota(data.quota);
      }

      if (!res.ok) {
        setError(data.error || "Could not generate an AI explanation.");
        return;
      }

      setExplanations((prev) => ({
        ...prev,
        [recipeId]: {
          ...data.explanation,
          modelName: data.modelName,
        },
      }));
    } catch {
      setError("Network error while calling Gemini.");
    } finally {
      setExplainingId(null);
    }
  }

  return (
    <div className="space-y-6 animate-doodle-in">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <RecipeBookDoodle className="mt-1 hidden h-16 w-16 shrink-0 sm:block" />
          <div>
            <p className="font-hand text-xl font-semibold text-rust">
              Vintage Kitchen Cookbook
            </p>
            <h1 className="font-serif text-3xl font-medium text-ink">
              Recipe Suggestions
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Ranked by ingredient match &amp; expiry urgency, filtered by your
              diet, allergies, and dislikes.
            </p>
          </div>
        </div>

        <Link
          href="/profile"
          className="sketch-pill inline-flex items-center justify-center rounded-full bg-paper px-4 py-2 text-xs font-semibold text-ink transition hover:bg-paper-deep"
        >
          Edit Food Preferences →
        </Link>
      </header>

      {/* Quota & Active Preference Filters */}
      <section className="sketch-card-light flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs text-ink-muted">
        <div>
          Active filters:{" "}
          <strong className="capitalize text-ink">
            {preferences.dietary && preferences.dietary !== "none"
              ? preferences.dietary
              : "All diets"}
          </strong>
          {preferences.allergies?.length > 0 && (
            <span> · No {preferences.allergies.join(", ")}</span>
          )}
          {filteredOutCount > 0 && (
            <span> ({filteredOutCount} hidden by your profile)</span>
          )}
        </div>

        <span
          className={`rounded-full border px-2.5 py-0.5 font-semibold ${
            quota.remaining > 0
              ? "border-sage bg-sage-soft text-ink"
              : "border-rust bg-rust-soft text-rust-dark"
          }`}
        >
          AI quota: {quota.remaining}/{quota.limit} left today
        </span>
      </section>

      {/* Tabs & Cuisine Filter */}
      <section className="sketch-card space-y-3 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyFavorites(false)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              !onlyFavorites
                ? "border-ink bg-rust text-cream"
                : "border-ink/35 bg-cream text-ink-muted hover:border-ink hover:text-ink"
            }`}
          >
            All Ranked Recipes
          </button>
          <button
            type="button"
            onClick={() => setOnlyFavorites(true)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              onlyFavorites
                ? "border-ink bg-rust text-cream"
                : "border-ink/35 bg-cream text-ink-muted hover:border-ink hover:text-ink"
            }`}
          >
            Favourites Only
          </button>
        </div>

        {cuisines.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {["All", ...cuisines].map((c) => {
              const active = selectedCuisine === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedCuisine(c)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-ink bg-ink text-cream"
                      : "border-ink/30 bg-cream text-ink-muted hover:border-ink hover:text-ink"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        )}
      </section>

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
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-rust bg-rust-soft px-4 py-3 text-sm text-rust-dark"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchRecipes}
            className="rounded-full border border-rust bg-cream px-3.5 py-1 text-xs font-semibold text-rust-dark hover:bg-rust hover:text-cream"
          >
            Retry
          </button>
        </div>
      )}

      {/* Recipe List */}
      {loading ? (
        <div aria-label="Loading recipes" className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="animate-pulse rounded-3xl border border-ink/25 bg-paper p-5"
            >
              <div className="h-6 w-56 rounded-full bg-paper-deep" />
              <div className="mt-3 h-4 w-72 rounded-full bg-cream" />
              <div className="mt-4 h-16 w-full rounded-2xl bg-cream" />
            </div>
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <section className="sketch-card flex flex-col items-center rounded-3xl px-6 py-12 text-center">
          <RecipeBookDoodle className="h-20 w-20" />
          <h2 className="mt-3 font-serif text-xl font-medium text-ink">
            {totalSeeded === 0
              ? "Your cookbook has not been seeded yet"
              : onlyFavorites
                ? "No favourite recipes saved yet"
                : "No recipes match your current filters"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
            {totalSeeded === 0
              ? "Run npm.cmd run seed:recipes in your project folder to load the approved Wikibooks Cookbook recipes."
              : onlyFavorites
                ? "Tap Save Favourite on any recipe card to pin it here."
                : "Try switching back to All Cuisines or adjusting your food preferences."}
          </p>
        </section>
      ) : (
        <div className="space-y-5">
          {recipes.map((recipe) => {
            const isExpanded = expandedId === recipe.id;
            const aiData = explanations[recipe.id];
            const isExplaining = explainingId === recipe.id;
            const isFavBusy = busyFavId === recipe.id;
            const isShopBusy = busyShopId === recipe.id;

            return (
              <article
                key={recipe.id}
                className="sketch-card-light rounded-3xl p-5 sm:p-6"
              >
                {/* Top row: Title, Cuisine, Match %, Favourite */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-ink/35 bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                        {recipe.cuisine}
                      </span>
                      <span className="rounded-full border border-sage bg-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                        {recipe.matchPercent}% match
                      </span>
                      {recipe.urgentMatches > 0 && (
                        <span className="rounded-full border border-rust bg-rust-soft px-2.5 py-0.5 text-[11px] font-semibold text-rust-dark">
                          Rescues {recipe.urgentMatches} expiring item
                          {recipe.urgentMatches === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2 font-serif text-2xl font-medium text-ink">
                      {recipe.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    disabled={isFavBusy}
                    onClick={() => handleToggleFavorite(recipe.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                      recipe.isFavorite
                        ? "border-ink bg-rust text-cream"
                        : "border-ink/40 bg-paper text-ink hover:border-ink"
                    }`}
                  >
                    {recipe.isFavorite ? "★ Saved" : "☆ Save Favourite"}
                  </button>
                </div>

                {/* Why this recipe was chosen */}
                <div className="mt-3 rounded-2xl border border-dashed border-ink/35 bg-cream px-4 py-2.5">
                  <p className="font-hand text-base font-semibold text-rust">
                    Why this was chosen:
                  </p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-ink-muted">
                    {recipe.reasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>

                {/* Available & Missing REQUIRED ingredients */}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-ink/20 bg-sage-muted/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                      Available Required ({recipe.availableIngredients.length})
                    </p>
                    {recipe.availableIngredients.length === 0 ? (
                      <p className="mt-1.5 text-xs text-ink-muted">
                        None matched in your current fridge
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {recipe.availableIngredients.map((ing, idx) => (
                          <span
                            key={`${ing.name}-${idx}`}
                            className={`rounded-full border px-2.5 py-0.5 text-xs ${
                              ing.isUrgent
                                ? "border-rust bg-rust-soft font-semibold text-rust-dark"
                                : "border-sage bg-cream text-ink"
                            }`}
                          >
                            {ing.name}
                            {ing.isUrgent ? " (soon)" : ""}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-ink/20 bg-paper p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
                      Missing Required ({recipe.missingIngredients.length})
                    </p>
                    {recipe.missingIngredients.length === 0 ? (
                      <p className="mt-1.5 text-xs font-medium text-ink">
                        You have every required ingredient!
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {recipe.missingIngredients.map((ing, idx) => (
                          <span
                            key={`${ing.name}-${idx}`}
                            className="rounded-full border border-ink/30 bg-cream px-2.5 py-0.5 text-xs text-ink-muted"
                          >
                            {ing.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Optional ingredients (shown separately; warnings for profile conflicts) */}
                {recipe.optionalIngredients?.length > 0 && (
                  <div className="mt-3 rounded-2xl border border-dashed border-ink/25 bg-cream p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
                      Optional Add-ins &amp; Toppings (not counted in match %)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {recipe.optionalIngredients.map((ing, idx) =>
                        ing.warning ? (
                          <span
                            key={`${ing.name}-${idx}`}
                            title={ing.warning}
                            className="rounded-full border border-rust bg-rust-soft px-2.5 py-0.5 text-xs font-medium text-rust-dark"
                          >
                            ⚠ {ing.name} ({ing.warning})
                          </span>
                        ) : (
                          <span
                            key={`${ing.name}-${idx}`}
                            className={`rounded-full border px-2.5 py-0.5 text-xs ${
                              ing.inKitchen
                                ? "border-sage bg-sage-muted text-ink"
                                : "border-ink/25 bg-paper text-ink-muted"
                            }`}
                          >
                            {ing.name}
                            {ing.inKitchen ? " ✓" : ""}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Pantry staples (salt, pepper, water) */}
                {recipe.pantryStaples?.length > 0 && (
                  <p className="mt-2 text-xs text-ink-muted">
                    Pantry staples (assumed on hand):{" "}
                    {recipe.pantryStaples.map((s) => s.name).join(", ")}
                  </p>
                )}

                {/* Action buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-ink/25 pt-4">
                  <button
                    type="button"
                    disabled={isExplaining || quota.remaining <= 0}
                    onClick={() => handleExplain(recipe.id)}
                    className="sketch-pill rounded-full bg-rust px-4 py-2 text-xs font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {isExplaining
                      ? "Asking Gemini..."
                      : "Explain & Substitute (AI)"}
                  </button>

                  {recipe.missingIngredients.length > 0 && (
                    <button
                      type="button"
                      disabled={isShopBusy}
                      onClick={() => handleAddMissingToShopping(recipe)}
                      className="rounded-full border border-ink bg-sage-soft px-4 py-2 text-xs font-semibold text-ink transition hover:bg-sage hover:text-cream disabled:opacity-60"
                    >
                      {isShopBusy
                        ? "Adding..."
                        : `Add ${recipe.missingIngredients.length} missing to shopping list`}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : recipe.id)
                    }
                    className="rounded-full border border-ink/40 bg-paper px-4 py-2 text-xs font-semibold text-ink transition hover:border-ink"
                  >
                    {isExpanded ? "Hide Steps" : "View Ingredients & Steps"}
                  </button>
                </div>

                {/* Inline picker for "or" ingredients before adding to Shopping List */}
                {pickingRecipeId === recipe.id && (
                  <div className="mt-4 space-y-3 rounded-2xl border-[1.5px] border-ink bg-paper p-4">
                    <p className="font-hand text-lg font-semibold text-rust">
                      Pick the exact item(s) to add to your shopping list:
                    </p>
                    <div className="space-y-2.5">
                      {recipe.missingIngredients
                        .map((ing) => ({
                          originalName: ing.name,
                          options: getOrChoiceOptions(ing.name),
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

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isShopBusy}
                        onClick={() =>
                          submitMissingToShopping(recipe, orSelections)
                        }
                        className="sketch-pill rounded-full bg-rust px-4 py-1.5 text-xs font-semibold text-cream hover:bg-rust-dark disabled:opacity-60"
                      >
                        {isShopBusy
                          ? "Adding..."
                          : "Confirm & Add to Shopping List"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickingRecipeId(null)}
                        className="rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* AI Explanation & Substitutions Box */}
                {aiData && (
                  <div className="mt-4 space-y-3 rounded-2xl border-[1.5px] border-ink bg-cream p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-hand text-lg font-semibold text-rust">
                        Chef&apos;s Note &amp; Substitutions
                      </p>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {aiData.modelName}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-ink">
                      {aiData.whyItFits}
                    </p>

                    {aiData.substitutions?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
                          Suggested Swaps
                        </p>
                        <ul className="mt-1.5 space-y-1.5 text-xs text-ink">
                          {aiData.substitutions.map((sub, idx) => (
                            <li
                              key={idx}
                              className="rounded-xl border border-ink/20 bg-paper px-3 py-2"
                            >
                              <strong>{sub.missing}</strong> →{" "}
                              <strong className="text-rust">
                                {sub.substitute}
                              </strong>
                              : {sub.note}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <p className="rounded-xl border border-dashed border-sage bg-sage-muted px-3 py-2 text-xs text-ink">
                      <strong>Hostel tip:</strong> {aiData.hostelTip}
                    </p>
                  </div>
                )}

                {/* Expandable Full Ingredients & Steps */}
                {isExpanded && (
                  <div className="mt-4 grid gap-4 rounded-2xl border border-ink/25 bg-paper p-4 sm:grid-cols-2">
                    <div>
                      <h3 className="font-serif text-base font-semibold text-ink">
                        Ingredients
                      </h3>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-ink-muted">
                        {recipe.ingredients.map((ing, idx) => (
                          <li key={idx}>{ing.raw}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-serif text-base font-semibold text-ink">
                        Steps
                      </h3>
                      <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-ink-muted">
                        {recipe.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}

                {/* Required Attribution */}
                <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-3 text-[11px] text-ink-muted">
                  <span>{recipe.attributionNote}</span>
                  <a
                    href={recipe.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-rust underline-offset-2 hover:underline"
                  >
                    Source: {recipe.sourceName} ({recipe.license}) ↗
                  </a>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
