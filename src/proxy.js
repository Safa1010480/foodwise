import { NextResponse } from "next/server";

// Next.js 16+ uses proxy.js (instead of middleware.js) at the network boundary.
// In Stage 2, this function will check the user's login cookie and redirect
// signed-out visitors away from private pages like /inventory and /profile.
export function proxy(request) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/inventory/:path*",
    "/scan/:path*",
    "/alerts/:path*",
    "/recipes/:path*",
    "/shopping/:path*",
    "/waste/:path*",
    "/profile/:path*",
  ],
};
