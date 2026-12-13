import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Scan } from "@/models/Scan";
import { formatZodError, scanUpdateSchema } from "@/lib/validators";

export async function PATCH(request, { params }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid scan ID." }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = scanUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const updateFields = {};
  if (parsed.data.isCorrect !== undefined) {
    updateFields.isCorrect = parsed.data.isCorrect;
  }
  if (parsed.data.userCorrections !== undefined) {
    updateFields.userCorrections = parsed.data.userCorrections;
    updateFields.confirmedAt = new Date();
  }

  try {
    await dbConnect();

    const updated = await Scan.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: updateFields },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Scan not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        scan: {
          id: String(updated._id),
          imageUrl: updated.imageUrl,
          modelName: updated.modelName,
          aiOutput: updated.aiOutput || [],
          userCorrections: updated.userCorrections || [],
          confirmedAt: updated.confirmedAt
            ? new Date(updated.confirmedAt).toISOString()
            : null,
          isCorrect: updated.isCorrect === undefined ? null : updated.isCorrect,
          createdAt: updated.createdAt
            ? new Date(updated.createdAt).toISOString()
            : null,
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not update this scan. Please try again." },
      { status: 500 }
    );
  }
}
