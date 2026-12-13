"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const DIETARY_CHOICES = [
  { value: "none", label: "No restriction" },
  { value: "halal", label: "Halal" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
];

const SPICE_CHOICES = [
  { value: "mild", label: "Mild" },
  { value: "medium", label: "Medium" },
  { value: "spicy", label: "Spicy" },
];

const EQUIPMENT_CHOICES = [
  { value: "single-burner", label: "Single burner" },
  { value: "frying-pan", label: "Frying pan" },
  { value: "kettle", label: "Electric kettle" },
  { value: "rice-cooker", label: "Rice cooker" },
  { value: "microwave", label: "Microwave" },
  { value: "pressure-cooker", label: "Pressure cooker" },
];

export default function ProfileForm({ initialUser }) {
  const router = useRouter();
  const [name, setName] = useState(initialUser.name || "");
  const [dietary, setDietary] = useState(
    initialUser.preferences?.dietary || "none"
  );
  const [spiceLevel, setSpiceLevel] = useState(
    initialUser.preferences?.spiceLevel || "medium"
  );
  const [cookingEquipment, setCookingEquipment] = useState(
    initialUser.preferences?.cookingEquipment || ["single-burner", "frying-pan"]
  );
  const [allergies, setAllergies] = useState(
    initialUser.preferences?.allergies || []
  );
  const [dislikedIngredients, setDislikedIngredients] = useState(
    initialUser.preferences?.dislikedIngredients || []
  );

  const [allergyInput, setAllergyInput] = useState("");
  const [dislikeInput, setDislikeInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  function toggleEquipment(value) {
    setCookingEquipment((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value]
    );
  }

  function addTag(value, list, setList, setInput) {
    const cleaned = value.trim();
    if (!cleaned) return;
    const exists = list.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (!exists) {
      setList([...list, cleaned]);
    }
    setInput("");
  }

  function removeTag(target, list, setList) {
    setList(list.filter((item) => item !== target));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFeedback({ type: "", message: "" });

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          preferences: {
            dietary,
            spiceLevel,
            allergies,
            dislikedIngredients,
            cookingEquipment,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Could not save your preferences.",
        });
        return;
      }

      setAllergies(data.user.preferences.allergies);
      setDislikedIngredients(data.user.preferences.dislikedIngredients);
      setFeedback({
        type: "success",
        message: "Saved in your kitchen notebook.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while saving. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="sketch-card-light rounded-3xl p-5 sm:p-6">
        <h2 className="font-serif text-xl font-medium text-ink">
          Account Details
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
            >
              Your Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border-[1.5px] border-ink/55 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
            >
              Email
            </label>
            <input
              id="profile-email"
              type="email"
              disabled
              value={initialUser.email}
              className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-ink/25 bg-paper px-4 py-2.5 text-sm text-ink-muted"
            />
          </div>
        </div>
      </section>

      <section className="sketch-card-light rounded-3xl p-5 sm:p-6">
        <h2 className="font-serif text-xl font-medium text-ink">
          Food Preferences
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Notes for your hostel cooking style and future recipe suggestions.
        </p>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Dietary Preference
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {DIETARY_CHOICES.map((choice) => {
              const selected = dietary === choice.value;
              return (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => setDietary(choice.value)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                    selected
                      ? "border-ink bg-rust text-cream"
                      : "border-ink/40 bg-cream text-ink hover:border-ink hover:bg-paper"
                  }`}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Spice Level
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {SPICE_CHOICES.map((choice) => {
              const selected = spiceLevel === choice.value;
              return (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => setSpiceLevel(choice.value)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                    selected
                      ? "border-ink bg-rust text-cream"
                      : "border-ink/40 bg-cream text-ink hover:border-ink hover:bg-paper"
                  }`}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Hostel Cooking Equipment
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {EQUIPMENT_CHOICES.map((choice) => {
              const selected = cookingEquipment.includes(choice.value);
              return (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => toggleEquipment(choice.value)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                    selected
                      ? "border-ink bg-sage-soft text-ink"
                      : "border-ink/35 bg-cream text-ink-muted hover:border-ink hover:text-ink"
                  }`}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="sketch-card-light rounded-3xl p-5 sm:p-6">
        <h2 className="font-serif text-xl font-medium text-ink">
          Allergies & Disliked Ingredients
        </h2>

        <div className="mt-4">
          <label
            htmlFor="allergy-input"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
          >
            Allergies (e.g. peanuts, shellfish, dairy)
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="allergy-input"
              type="text"
              value={allergyInput}
              onChange={(e) => setAllergyInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag(allergyInput, allergies, setAllergies, setAllergyInput);
                }
              }}
              placeholder="Type an allergy and press Add"
              className="flex-1 rounded-xl border-[1.5px] border-ink/55 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
            />
            <button
              type="button"
              onClick={() =>
                addTag(allergyInput, allergies, setAllergies, setAllergyInput)
              }
              className="rounded-xl border-[1.5px] border-ink bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-paper-deep"
            >
              Add
            </button>
          </div>
          {allergies.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {allergies.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rust bg-rust-soft px-3 py-1 text-xs font-medium text-rust-dark"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeTag(item, allergies, setAllergies)}
                    aria-label={`Remove ${item}`}
                    className="ml-0.5 rounded-full px-1 hover:bg-rust/15"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6">
          <label
            htmlFor="dislike-input"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
          >
            Disliked Ingredients (e.g. okra, mushrooms)
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="dislike-input"
              type="text"
              value={dislikeInput}
              onChange={(e) => setDislikeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag(
                    dislikeInput,
                    dislikedIngredients,
                    setDislikedIngredients,
                    setDislikeInput
                  );
                }
              }}
              placeholder="Type an ingredient and press Add"
              className="flex-1 rounded-xl border-[1.5px] border-ink/55 bg-cream px-4 py-2.5 text-sm text-ink outline-none transition focus:border-ink focus:bg-white"
            />
            <button
              type="button"
              onClick={() =>
                addTag(
                  dislikeInput,
                  dislikedIngredients,
                  setDislikedIngredients,
                  setDislikeInput
                )
              }
              className="rounded-xl border-[1.5px] border-ink bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-paper-deep"
            >
              Add
            </button>
          </div>
          {dislikedIngredients.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {dislikedIngredients.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/40 bg-sage-muted px-3 py-1 text-xs font-medium text-ink"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() =>
                      removeTag(
                        item,
                        dislikedIngredients,
                        setDislikedIngredients
                      )
                    }
                    aria-label={`Remove ${item}`}
                    className="ml-0.5 rounded-full px-1 hover:bg-sage-soft"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {feedback.message && (
        <div
          role="status"
          className={`rounded-2xl border-[1.5px] px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-sage bg-sage-muted text-ink"
              : "border-rust bg-rust-soft text-rust-dark"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="sketch-pill sketch-interactive w-full rounded-full bg-rust px-6 py-3 text-sm font-semibold text-cream transition hover:bg-rust-dark disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {saving ? "Saving..." : "Save Preferences"}
        </button>
      </div>
    </form>
  );
}
