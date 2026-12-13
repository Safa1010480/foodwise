import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  addDaysToDateString,
  getDaysUntilExpiry,
  getExpiryStatus,
} from "../src/lib/dates.js";

const ROOT = process.cwd();

test("Pakistan-time expiry status classifies expired, expiring_soon (0-3d), and fresh (>3d)", () => {
  const today = "2026-12-13";

  assert.equal(getExpiryStatus("2026-12-12", today).status, "expired");
  assert.equal(getDaysUntilExpiry("2026-12-12", today), -1);

  assert.equal(getExpiryStatus("2026-12-13", today).status, "expiring_soon");
  assert.equal(getExpiryStatus("2026-12-16", today).status, "expiring_soon");
  assert.equal(getExpiryStatus("2026-12-17", today).status, "fresh");
  assert.equal(addDaysToDateString(today, 3), "2026-12-16");
});

test("rateLimit.js enforces 20 AI requests/day and 5 failed login attempts lockout", () => {
  const content = fs.readFileSync(
    path.join(ROOT, "src/lib/rateLimit.js"),
    "utf8"
  );
  assert.match(content, /AI_DAILY_LIMIT\s*=\s*20/);
  assert.match(content, /MAX_ATTEMPTS_PER_ACCOUNT\s*=\s*5/);
  assert.match(content, /export async function consumeAiQuota/);
  assert.match(content, /export async function refundAiQuota/);
  assert.match(content, /export async function checkLoginRateLimit/);
});

test("both AI routes (/api/scan and /api/recipes/explain) share consumeAiQuota and refundAiQuota", () => {
  for (const relPath of [
    "src/app/api/scan/route.js",
    "src/app/api/recipes/explain/route.js",
  ]) {
    const content = fs.readFileSync(path.join(ROOT, relPath), "utf8");
    assert.match(content, /consumeAiQuota\(user\.id\)/);
    assert.match(content, /refundAiQuota\(user\.id\)/);
    assert.match(content, /status:\s*429/);
    assert.match(content, /export const maxDuration = 60/);
  }
});
