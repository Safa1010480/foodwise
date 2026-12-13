import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json(
    { message: "Signed out successfully." },
    { status: 200 }
  );
  clearSessionCookie(response);
  return response;
}
