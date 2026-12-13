import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { User } from "@/models/User";
import { formatZodError, registerSchema } from "@/lib/validators";
import {
  hashPassword,
  serializeUser,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { name, email, password } = parsed.data;

  try {
    await dbConnect();

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const createdUser = await User.create({
      name,
      email,
      passwordHash,
    });

    const token = await signSessionToken(createdUser);
    const response = NextResponse.json(
      { user: serializeUser(createdUser) },
      { status: 201 }
    );
    setSessionCookie(response, token);

    return response;
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Could not create your account right now. Please try again." },
      { status: 500 }
    );
  }
}
