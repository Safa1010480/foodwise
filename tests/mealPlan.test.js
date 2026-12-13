import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getWeekDays, getWeekStartInPakistan } from "../src/lib/dates.js";
import { mealPlanEntrySchema } from "../src/lib/validators.js";

const ROOT = process.cwd();

test("getWeekStartInPakistan always resolves to Monday of that week", () => {
  // 2026-12-13 is a Sunday -> Monday of that week is 2026-12-07
  assert.equal(getWeekStartInPakistan("2026-12-13"), "2026-12-07");
  // 2026-12-14 is a Monday -> stays 2026-12-14
  assert.equal(getWeekStartInPakistan("2026-12-14"), "2026-12-14");
  // 2026-12-16 is a Wednesday -> Monday is 2026-12-14
  assert.equal(getWeekStartInPakistan("2026-12-16"), "2026-12-14");
});

test("getWeekDays returns 7 consecutive days Mon through Sun", () => {
  const days = getWeekDays("2026-12-14");
  assert.equal(days.length, 7);
  assert.equal(days[0].key, "mon");
  assert.equal(days[0].dateStr, "2026-12-14");
  assert.equal(days[6].key, "sun");
  assert.equal(days[6].dateStr, "2026-12-20");
});

test("meal plan API routes enforce auth and userId isolation, and proxy.js protects /meal-plan", () => {
  for (const relPath of [
    "src/app/api/meal-plan/route.js",
    "src/app/api/meal-plan/to-shopping/route.js",
  ]) {
    const content = fs.readFileSync(path.join(ROOT, relPath), "utf8");
    assert.match(content, /getCurrentUser\(\)/);
    assert.match(content, /status:\s*401/);
    assert.match(content, /userId:\s*user\.id/);
  }

  const proxyContent = fs.readFileSync(path.join(ROOT, "src/proxy.js"), "utf8");
  assert.ok(proxyContent.includes('"/meal-plan"'));
});

test("mealPlanEntrySchema supports recipe, skip, and leftovers entries", () => {
  assert.equal(
    mealPlanEntrySchema.safeParse({
      weekStart: "2026-12-14",
      day: "mon",
      slot: "breakfast",
      entryType: "skip",
    }).success,
    true
  );

  assert.equal(
    mealPlanEntrySchema.safeParse({
      weekStart: "2026-12-14",
      day: "mon",
      slot: "dinner",
      entryType: "leftovers",
      label: "Repeat Lunch: Chicken Karahi",
    }).success,
    true
  );

  // Recipe entries still require recipeId
  assert.equal(
    mealPlanEntrySchema.safeParse({
      weekStart: "2026-12-14",
      day: "mon",
      slot: "lunch",
      entryType: "recipe",
    }).success,
    false
  );
});
