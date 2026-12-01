import { NextResponse } from "next/server";

/**
 * Health check endpoint to verify Next.js Route Handlers and environment readiness.
 */
export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return NextResponse.json(
    {
      status: "ok",
      app: "MentorHub",
      supabaseConfigured,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
