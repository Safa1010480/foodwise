import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { dbConnect } from "@/lib/db";
import { User } from "@/models/User";

export const SESSION_COOKIE_NAME = "foodwise_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getJwtSecretBytes() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET is missing or too short. Set a random secret of at least 32 characters in .env.local."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 12);
}

export async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function signSessionToken(user) {
  const secret = getJwtSecretBytes();
  return new SignJWT({ email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user._id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secret);
}

export async function verifySessionToken(token) {
  if (!token) return null;
  try {
    const secret = getJwtSecretBytes();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    return payload;
  } catch {
    return null;
  }
}

export function setSessionCookie(response, token) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function serializeUser(userDoc) {
  if (!userDoc) return null;
  const prefs = userDoc.preferences || {};
  return {
    id: String(userDoc._id),
    name: userDoc.name,
    email: userDoc.email,
    preferences: {
      dietary: prefs.dietary || "none",
      spiceLevel: prefs.spiceLevel || "medium",
      allergies: Array.isArray(prefs.allergies) ? prefs.allergies : [],
      dislikedIngredients: Array.isArray(prefs.dislikedIngredients)
        ? prefs.dislikedIngredients
        : [],
      cookingEquipment: Array.isArray(prefs.cookingEquipment)
        ? prefs.cookingEquipment
        : ["single-burner", "frying-pan"],
    },
    createdAt: userDoc.createdAt ? new Date(userDoc.createdAt).toISOString() : null,
  };
}

// Always call this inside API routes & Server Components to verify the real user.
export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload?.sub) return null;

    await dbConnect();
    const userDoc = await User.findById(payload.sub)
      .select("-passwordHash")
      .lean();

    return serializeUser(userDoc);
  } catch {
    return null;
  }
}
