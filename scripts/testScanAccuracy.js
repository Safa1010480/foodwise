/**
 * 20-Photo AI Accuracy Evaluation Script for FoodWise.
 *
 * Reads real photos from scripts/test-photos/ and expected item lists from
 * scripts/accuracy-expected.json (which you fill in — nothing is invented).
 * Stays within Gemini API rate limits using a 4-second delay between calls
 * and a hard cap of 20 photos per run. Never prints API keys.
 *
 * Run with: npm.cmd run test:accuracy
 */

import fs from "node:fs";
import path from "node:path";
import dns from "node:dns";
import { GoogleGenAI } from "@google/genai";
import {
  INVENTORY_CATEGORIES,
  INVENTORY_UNITS,
  aiScanResponseSchema,
} from "../src/lib/validators.js";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore if unsupported
}

const PHOTOS_DIR = path.join(process.cwd(), "scripts", "test-photos");
const EXPECTED_FILE = path.join(
  process.cwd(),
  "scripts",
  "accuracy-expected.json"
);
const MAX_PHOTOS = 20;
const DELAY_BETWEEN_CALLS_MS = 4000;
const AI_TIMEOUT_MS = 45000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadEnvLocal() {
  const env = { ...process.env };
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return env;

  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed
      .slice(eqIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (!env[key]) env[key] = val;
  }
  return env;
}

function detectMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

function normalizeName(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) => {
      if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
      if (w.endsWith("oes") && w.length > 4) return w.slice(0, -2);
      if (w.endsWith("es") && w.length > 4) return w.slice(0, -2);
      if (w.endsWith("s") && w.length > 3) return w.slice(0, -1);
      return w;
    })
    .join(" ");
}

function namesMatch(a, b) {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

function stripCodeFences(rawText) {
  const trimmed = (rawText || "").trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("AI_TIMEOUT")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function scanPhoto(ai, modelName, buffer, mimeType) {
  const prompt = `You are a kitchen grocery scanner for hostel students in Pakistan.
Inspect the attached image and list every edible grocery item you can see.
Return ONLY valid JSON:
{
  "items": [
    {
      "name": "Tomatoes",
      "quantity": 1,
      "unit": "kg",
      "category": "Produce",
      "estimatedExpiryDays": 5
    }
  ]
}
Units: ${INVENTORY_UNITS.join(", ")}.
Categories: ${INVENTORY_CATEGORIES.join(", ")}.
If no food items are visible, return { "items": [] }.`;

  const response = await withTimeout(
    ai.models.generateContent({
      model: modelName,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: buffer.toString("base64"),
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
        thinkingConfig: { thinkingLevel: "minimal" },
      },
    }),
    AI_TIMEOUT_MS
  );

  const parsed = JSON.parse(stripCodeFences(response?.text || ""));
  const validated = aiScanResponseSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error("Zod validation failed on AI output");
  }
  return validated.data.items;
}

async function run() {
  const env = loadEnvLocal();
  const apiKey = env.GEMINI_API_KEY;
  const modelName = (env.GEMINI_MODEL || "gemini-3.8-flash").trim();

  if (!apiKey) {
    console.error("GEMINI_API_KEY is missing in .env.local.");
    process.exit(1);
  }

  if (!fs.existsSync(EXPECTED_FILE)) {
    console.error(
      "Missing scripts/accuracy-expected.json.\n" +
        "1. Copy scripts/accuracy-expected.example.json to scripts/accuracy-expected.json\n" +
        "2. Place your grocery photos in scripts/test-photos/\n" +
        "3. Fill in the expectedItems array for each photo, then run: npm.cmd run test:accuracy"
    );
    process.exit(1);
  }

  const config = JSON.parse(fs.readFileSync(EXPECTED_FILE, "utf8"));
  const entries = (config.photos || []).slice(0, MAX_PHOTOS);

  if (entries.length === 0) {
    console.error("No photo entries found in scripts/accuracy-expected.json.");
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey });
  console.log(
    `Running AI accuracy test on ${entries.length} photo(s) using model: ${modelName}\n`
  );

  let totalTruePositives = 0;
  let totalPredicted = 0;
  let totalExpected = 0;
  let validJsonCount = 0;
  let totalLatencyMs = 0;
  let evaluatedCount = 0;

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const filePath = path.join(PHOTOS_DIR, entry.file);

    if (!fs.existsSync(filePath)) {
      console.warn(`[${i + 1}/${entries.length}] MISSING FILE: ${entry.file} (skipped)`);
      continue;
    }

    if (evaluatedCount > 0) {
      await sleep(DELAY_BETWEEN_CALLS_MS);
    }

    const buffer = fs.readFileSync(filePath);
    const mimeType = detectMimeType(entry.file);
    const expected = Array.isArray(entry.expectedItems)
      ? entry.expectedItems
      : [];

    const startedAt = Date.now();
    try {
      const predictedItems = await scanPhoto(ai, modelName, buffer, mimeType);
      const elapsedMs = Date.now() - startedAt;
      totalLatencyMs += elapsedMs;
      validJsonCount += 1;
      evaluatedCount += 1;

      const predictedNames = predictedItems.map((p) => p.name);
      const matchedExpected = new Set();

      let tp = 0;
      for (const pred of predictedNames) {
        const matchIdx = expected.findIndex(
          (exp, idx) => !matchedExpected.has(idx) && namesMatch(pred, exp)
        );
        if (matchIdx !== -1) {
          matchedExpected.add(matchIdx);
          tp += 1;
        }
      }

      totalTruePositives += tp;
      totalPredicted += predictedNames.length;
      totalExpected += expected.length;

      const precision =
        predictedNames.length > 0 ? tp / predictedNames.length : 1;
      const recall = expected.length > 0 ? tp / expected.length : 1;

      console.log(
        `[${i + 1}/${entries.length}] ${entry.file} (${(elapsedMs / 1000).toFixed(2)}s)` +
          ` | TP: ${tp}/${expected.length} | Predicted: [${predictedNames.join(", ")}]` +
          ` | P: ${(precision * 100).toFixed(0)}% R: ${(recall * 100).toFixed(0)}%`
      );
    } catch (error) {
      evaluatedCount += 1;
      const msg = String(error?.message || "Unknown error").replace(
        /AIza[A-Za-z0-9_-]+/g,
        "[REDACTED]"
      );
      console.warn(`[${i + 1}/${entries.length}] FAILED ${entry.file}: ${msg}`);
    }
  }

  const overallPrecision =
    totalPredicted > 0 ? totalTruePositives / totalPredicted : 0;
  const overallRecall =
    totalExpected > 0 ? totalTruePositives / totalExpected : 0;
  const f1 =
    overallPrecision + overallRecall > 0
      ? (2 * overallPrecision * overallRecall) /
        (overallPrecision + overallRecall)
      : 0;
  const avgSec =
    validJsonCount > 0 ? (totalLatencyMs / validJsonCount / 1000).toFixed(2) : "—";

  console.log("\n=== Real Accuracy Summary ===");
  console.log(`Model:            ${modelName}`);
  console.log(`Photos evaluated: ${evaluatedCount}`);
  console.log(`Valid JSON rate:  ${validJsonCount}/${evaluatedCount}`);
  console.log(`True positives:   ${totalTruePositives} / ${totalExpected} expected (${totalPredicted} predicted)`);
  console.log(`Precision:        ${(overallPrecision * 100).toFixed(1)}%`);
  console.log(`Recall:           ${(overallRecall * 100).toFixed(1)}%`);
  console.log(`F1 Score:         ${(f1 * 100).toFixed(1)}%`);
  console.log(`Avg Latency:      ${avgSec}s`);
}

run().catch((err) => {
  console.error("Accuracy test failed:", err.message);
  process.exit(1);
});
