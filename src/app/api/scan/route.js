import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  consumeAiQuota,
  getAiQuotaStatus,
  refundAiQuota,
} from "@/lib/rateLimit";
import { extractGroceriesFromImage } from "@/lib/aiScanner";
import { addDaysToDateString, getTodayInPakistan } from "@/lib/dates";
import { Scan } from "@/models/Scan";

export const maxDuration = 60;

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB after client compression

function sanitizeFilename(name) {
  return (name || "grocery.jpg")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .slice(0, 60);
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await dbConnect();
    const quota = await getAiQuotaStatus(user.id);
    return NextResponse.json({ quota }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Could not load your daily AI quota." },
      { status: 500 }
    );
  }
}

function sanitizeLogMessage(message) {
  return String(message || "Unknown error")
    .replace(/vercel_blob_rw_[A-Za-z0-9_-]+/gi, "[REDACTED_BLOB_TOKEN]")
    .replace(/AIza[A-Za-z0-9_-]+/g, "[REDACTED_GEMINI_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]");
}

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const blobToken = (process.env.BLOB_READ_WRITE_TOKEN || "").trim();
  if (!blobToken || !blobToken.startsWith("vercel_blob_rw_")) {
    return NextResponse.json(
      {
        error:
          "BLOB_READ_WRITE_TOKEN is missing or still a placeholder. Copy the real vercel_blob_rw_... token from Vercel Storage → Blob into .env.local and restart the dev server.",
      },
      { status: 503 }
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected a multipart form upload with an image." },
      { status: 400 }
    );
  }

  const file = formData.get("image");
  if (!file || typeof file === "string") {
    return NextResponse.json(
      { error: "Please attach a grocery photo to scan." },
      { status: 400 }
    );
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, and WebP images are supported." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image must be smaller than 4 MB after compression." },
      { status: 400 }
    );
  }

  let step = "dbConnect";
  let quotaConsumed = false;

  try {
    await dbConnect();

    step = "consumeAiQuota";
    const quota = await consumeAiQuota(user.id);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: `You have reached your daily limit of ${quota.limit} AI requests. Your quota resets at midnight Pakistan time.`,
          quota,
        },
        { status: 429 }
      );
    }
    quotaConsumed = true;

    step = "readFileBuffer";
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 1. Upload compressed image to Vercel Blob
    step = "blobUpload";
    const blobPath = `scans/${user.id}/${Date.now()}-${sanitizeFilename(file.name)}`;
    const blob = await put(blobPath, buffer, {
      access: "public",
      contentType: file.type,
      token: blobToken,
    });

    // 2. Call Gemini Vision with timeout & strict Zod validation
    step = "geminiScan";
    const { modelName, items: aiOutput } = await extractGroceriesFromImage({
      buffer,
      mimeType: file.type,
    });

    // 3. Save Scan record (items are NOT added to InventoryItem until user confirms)
    step = "saveScan";
    const scanDoc = await Scan.create({
      userId: user.id,
      imageUrl: blob.url,
      modelName,
      aiOutput,
      userCorrections: [],
      isCorrect: null,
    });

    const todayStr = getTodayInPakistan();
    const draftItems = aiOutput.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      category: item.category,
      estimatedExpiryDays: item.estimatedExpiryDays,
      expiryDate: addDaysToDateString(todayStr, item.estimatedExpiryDays),
      isExpiryEstimated: true,
    }));

    return NextResponse.json(
      {
        scanId: String(scanDoc._id),
        imageUrl: blob.url,
        modelName,
        items: draftItems,
        quota,
      },
      { status: 201 }
    );
  } catch (error) {
    if (quotaConsumed) {
      try {
        await refundAiQuota(user.id);
      } catch {
        // Best-effort refund; do not mask the primary error
      }
    }

    console.error("[POST /api/scan] Failed at step:", step, {
      name: error?.name || "Error",
      code: error?.code || null,
      status: error?.status || null,
      message: sanitizeLogMessage(error?.message),
    });

    if (error?.code === "AI_TIMEOUT") {
      return NextResponse.json({ error: error.message }, { status: 504 });
    }
    if (
      error?.code === "AI_INVALID_OUTPUT" ||
      error?.code === "AI_UPSTREAM_ERROR"
    ) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    if (error?.code === "AI_NOT_CONFIGURED") {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (
      step === "blobUpload" &&
      /access denied|valid token/i.test(error?.message || "")
    ) {
      return NextResponse.json(
        {
          error:
            "Vercel Blob rejected BLOB_READ_WRITE_TOKEN. Check that you copied the full token from your Vercel Blob store (with no quotes or extra spaces) into .env.local and restarted the server.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Could not complete the photo scan. Please try again." },
      { status: 500 }
    );
  }
}
