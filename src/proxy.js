import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "foodwise_session";

const PROTECTED_PREFIXES = [
  "/kitchen",
  "/inventory",
  "/scan",
  "/alerts",
  "/recipes",
  "/meal-plan",
  "/shopping",
  "/waste",
  "/profile",
];

const AUTH_ROUTES = ["/login", "/register"];

async function hasValidSession(token) {
  const secret = process.env.JWT_SECRET;
  if (!token || !secret || secret.length < 32) {
    return false;
  }

  try {
    await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = await hasValidSession(token);

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isAuthPage = AUTH_ROUTES.includes(pathname);

  if (isProtected && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && isAuthenticated) {
    return NextResponse.redirect(new URL("/kitchen", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/kitchen/:path*",
    "/inventory/:path*",
    "/scan/:path*",
    "/alerts/:path*",
    "/recipes/:path*",
    "/meal-plan/:path*",
    "/shopping/:path*",
    "/waste/:path*",
    "/profile/:path*",
    "/login",
    "/register",
  ],
};
