import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Scan } from "@/models/Scan";

function serializeScan(doc) {
  return {
    id: String(doc._id),
    imageUrl: doc.imageUrl,
    modelName: doc.modelName,
    aiOutput: doc.aiOutput || [],
    userCorrections: doc.userCorrections || [],
    confirmedAt: doc.confirmedAt
      ? new Date(doc.confirmedAt).toISOString()
      : null,
    isCorrect: doc.isCorrect === undefined ? null : doc.isCorrect,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const rawLimit = Number.parseInt(searchParams.get("limit") || "6", 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 20) : 6;

  try {
    await dbConnect();

    const filter = { userId: user.id };
    const [total, docs] = await Promise.all([
      Scan.countDocuments(filter),
      Scan.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json(
      {
        scans: docs.map(serializeScan),
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load your scan history. Please try again." },
      { status: 500 }
    );
  }
}
