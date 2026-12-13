import dns from "node:dns";
import { GoogleGenAI } from "@google/genai";
import { aiRecipeExplainSchema } from "@/lib/validators";
import { getGeminiModelName } from "@/lib/aiScanner";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore on runtimes where unavailable
}

const AI_TIMEOUT_MS = 45000;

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
 * Uses Gemini (GEMINI_MODEL) to explain why a recipe fits the student's
 * current kitchen and propose practical substitutions from their inventory.
 */
export async function explainRecipeWithGemini({
  recipe,
  availableIngredients,
  missingIngredients,
  inventoryNames,
  preferences,
}) {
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

  const prompt = `You are a practical hostel cooking assistant in Pakistan.
A student is looking at this recipe:
- Title: ${recipe.title}
- Cuisine: ${recipe.cuisine}
- Ingredients they already have for it: ${
    availableIngredients.map((i) => i.name).join(", ") || "None"
  }
- Missing ingredients: ${
    missingIngredients.map((i) => i.name).join(", ") || "None"
  }
- Everything currently in the student's kitchen: ${
    inventoryNames.join(", ") || "Empty"
  }
- Student preferences: Diet=${preferences?.dietary || "none"}, Spice=${
    preferences?.spiceLevel || "medium"
  }, Allergies=${(preferences?.allergies || []).join(", ") || "none"}, Dislikes=${
    (preferences?.dislikedIngredients || []).join(", ") || "none"
  }, Equipment=${(preferences?.cookingEquipment || []).join(", ") || "basic stove"}

Return ONLY valid JSON with this exact shape:
{
  "whyItFits": "2-3 friendly sentences explaining why this meal suits their current kitchen and helps reduce waste.",
  "substitutions": [
    {
      "missing": "Missing ingredient name",
      "substitute": "Practical substitute from their kitchen or simple hostel swap",
      "note": "Short reason/how to adjust"
    }
  ],
  "hostelTip": "One concise, practical tip for cooking this with limited hostel equipment."
}

Rules:
- Never suggest any ingredient that violates their diet, allergies, or dislikes.
- Prioritize substitutions using items already in their kitchen list when possible.
- If there are no missing ingredients, return "substitutions": [].`;

  const startedAt = Date.now();
  console.info(`[aiRecipeHelper] Calling Gemini (model: ${modelName})`);

  async function callGemini(thinkingLevel) {
    return withTimeout(
      ai.models.generateContent({
        model: modelName,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          temperature: 0.3,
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
        minimalError?.status === 400 && /thinking|minimal/i.test(msg);

      if (!isMinimalUnsupported) {
        throw minimalError;
      }

      response = await callGemini("low");
    }

    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    console.info(
      `[aiRecipeHelper] Gemini call succeeded in ${elapsedSec}s (model: ${modelName}).`
    );
  } catch (error) {
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    console.error(`[aiRecipeHelper] Gemini call failed after ${elapsedSec}s:`, {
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
        "The AI explanation timed out. Please try again in a moment."
      );
      err.code = "AI_TIMEOUT";
      throw err;
    }

    const err = new Error(
      "Could not reach Gemini right now. Please try again shortly."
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
      "The AI returned an unreadable response. Please try again."
    );
    err.code = "AI_INVALID_OUTPUT";
    throw err;
  }

  const validated = aiRecipeExplainSchema.safeParse(parsedJson);
  if (!validated.success) {
    const err = new Error(
      "The AI explanation did not match the expected format. Please try again."
    );
    err.code = "AI_INVALID_OUTPUT";
    throw err;
  }

  return {
    modelName,
    explanation: validated.data,
  };
}
