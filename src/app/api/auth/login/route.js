import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { User } from "@/models/User";
import { formatZodError, loginSchema } from "@/lib/validators";
import {
  serializeUser,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  getClientIp,
  recordFailedLogin,
} from "@/lib/rateLimit";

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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;
  const ip = getClientIp(request);

  try {
    await dbConnect();

    const rateCheck = await checkLoginRateLimit(ip, email);
    if (!rateCheck.allowed) {
      const minutes = Math.max(1, Math.ceil(rateCheck.retryAfterSeconds / 60));
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
          retryAfterSeconds: rateCheck.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    const userDoc = await User.findOne({ email });
    const passwordMatches = userDoc
      ? await verifyPassword(password, userDoc.passwordHash)
      : false;

    if (!userDoc || !passwordMatches) {
      await recordFailedLogin(ip, email);
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await clearFailedLogins(ip, email);

    const token = await signSessionToken(userDoc);
    const response = NextResponse.json(
      { user: serializeUser(userDoc) },
      { status: 200 }
    );
    setSessionCookie(response, token);

    return response;
  } catch {
    return NextResponse.json(
      { error: "Could not sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
