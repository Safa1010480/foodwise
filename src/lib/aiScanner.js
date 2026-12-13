import dns from "node:dns";
import { GoogleGenAI } from "@google/genai";
import {
  INVENTORY_CATEGORIES,
  INVENTORY_UNITS,
  aiScanResponseSchema,
} from "@/lib/validators";

// Prefer IPv4 on local Windows/hostel networks where IPv6 routing to Google APIs can hang
try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore on runtimes where dns.setDefaultResultOrder is unavailable
}

const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const AI_TIMEOUT_MS = 45000;

export function getGeminiModelName() {
  return (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
}

function stripJsonCodeFences(rawText) {
  const trimmed = (rawText || "").trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error("AI_TIMEOUT");
      err.code = "AI_TIMEOUT";
      reject(err);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

/**
 * Sends a grocery photo (countertop items or receipt) to Gemini Vision,
 * enforces a timeout, and validates the response strictly with Zod.
 */
export async function extractGroceriesFromImage({ buffer, mimeType }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Add it to .env.local and Vercel Environment Variables."
    );
    err.code = "AI_NOT_CONFIGURED";
    throw err;
  }

  const modelName = getGeminiModelName();
  const ai = new GoogleGenAI({ apiKey });

  console.info(
    `[aiScanner] Calling Gemini (model: ${modelName}, imageBytes: ${buffer.length}, mimeType: ${mimeType})`
  );

  const prompt = `You are a kitchen grocery scanner for hostel students in Pakistan.
Inspect the attached image (which may show groceries on a table/fridge OR a grocery receipt) and list every edible grocery item you can see.

Return ONLY valid JSON with this exact shape:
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

Rules:
- Use only these exact unit values: ${INVENTORY_UNITS.join(", ")}.
- Use only these exact category values: ${INVENTORY_CATEGORIES.join(", ")}.
- quantity must be a positive number (default 1 if unclear).
- estimatedExpiryDays must be a reasonable whole number between 1 and 365 representing typical shelf life from today.
- Do not include non-food items (soap, bags, tax lines, totals).
- Put only ONE grocery item per object. Never combine multiple foods with commas or "and" (for example, list "Smoked salmon", "Crispy potatoes", and "Sour cream" as 3 separate entries).
- If no food items are visible, return { "items": [] }.`;

  const base64Image = buffer.toString("base64");
  const startedAt = Date.now();

  async function callGemini(thinkingLevel) {
    return withTimeout(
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
                  data: base64Image,
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.2,
          thinkingConfig: { thinkingLevel },
        },
      }),
      AI_TIMEOUT_MS
    );
  }

  let response;
  try {
    try {
      response = await callGemini("minimal");
    } catch (minimalError) {
      const msg = String(minimalError?.message || "");
      const isMinimalUnsupported =
        minimalError?.status === 400 &&
        /thinking|minimal/i.test(msg);

      if (!isMinimalUnsupported) {
        throw minimalError;
      }

      console.warn(
        `[aiScanner] Model ${modelName} rejected thinkingLevel="minimal"; retrying with "low".`
      );
      response = await callGemini("low");
    }

    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    console.info(
      `[aiScanner] Gemini call succeeded in ${elapsedSec}s (model: ${modelName}).`
    );
  } catch (error) {
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    console.error(`[aiScanner] Gemini call failed after ${elapsedSec}s:`, {
      modelName,
      name: error?.name || "Error",
      code: error?.code || null,
      status: error?.status || null,
      message: String(error?.message || "").replace(
        /AIza[A-Za-z0-9_-]+/g,
        "[REDACTED_GEMINI_KEY]"
      ),
    });

    if (error?.code === "AI_TIMEOUT") {
      const err = new Error(
        "The AI scanner timed out. Please try again with a clearer or smaller photo."
      );
      err.code = "AI_TIMEOUT";
      throw err;
    }
    const err = new Error(
      "Could not reach the Gemini AI service right now. Please try again shortly."
    );
    err.code = "AI_UPSTREAM_ERROR";
    throw err;
  }

  const rawText = stripJsonCodeFences(response?.text || "");
  let parsedJson;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    const err = new Error(
      "The AI returned an unreadable response. Please try scanning again."
    );
    err.code = "AI_INVALID_OUTPUT";
    throw err;
  }

  const validated = aiScanResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    const err = new Error(
      "The AI output did not match the expected grocery format. Please try again."
    );
    err.code = "AI_INVALID_OUTPUT";
    throw err;
  }

  const expandedItems = [];
  for (const item of validated.data.items) {
    const hasCommaAnd =
      item.name.includes(",") &&
      /\band\b|&/i.test(item.name) &&
      !/\bor\b/i.test(item.name);

    if (!hasCommaAnd) {
      expandedItems.push(item);
      continue;
    }

    const parts = item.name
      .split(/\s*,\s*|\s+and\s+|\s*&\s*/i)
      .map((p) => p.replace(/^and\s+/i, "").trim())
      .filter((p) => p.length >= 3);

    if (parts.length <= 1) {
      expandedItems.push(item);
    } else {
      for (const part of parts) {
        expandedItems.push({
          ...item,
          name: part.charAt(0).toUpperCase() + part.slice(1),
        });
      }
    }
  }

  return {
    modelName,
    items: expandedItems,
  };
}
