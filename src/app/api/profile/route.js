import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { User } from "@/models/User";
import { getCurrentUser, serializeUser } from "@/lib/auth";
import { formatZodError, profileSchema } from "@/lib/validators";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ user }, { status: 200 });
}

export async function PATCH(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { name, preferences } = parsed.data;

  // Remove case-insensitive duplicates from allergies & disliked ingredients
  const dedupe = (list) => {
    const seen = new Set();
    return list.filter((item) => {
      const lower = item.toLowerCase();
      if (seen.has(lower)) return false;
      seen.add(lower);
      return true;
    });
  };

  try {
    await dbConnect();

    const updated = await User.findByIdAndUpdate(
      user.id,
      {
        $set: {
          name,
          preferences: {
            ...preferences,
            allergies: dedupe(preferences.allergies),
            dislikedIngredients: dedupe(preferences.dislikedIngredients),
          },
        },
      },
      { new: true, runValidators: true }
    )
      .select("-passwordHash")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ user: serializeUser(updated) }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Could not save your preferences. Please try again." },
      { status: 500 }
    );
  }
}
