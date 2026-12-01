import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
export async function GET() {
  const { profile, errorResponse } = await requireApiAuth();
  if (errorResponse) {
    return errorResponse;
  }

  return NextResponse.json({ profile }, { status: 200 });
}
