import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { generateAndSaveWeeklySummary } from "@/services/weeklySummaryService";

function isAuthorized(request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") || "";
  return Boolean(secret && authHeader === `Bearer ${secret}`);
}

async function handleCronRun(request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const admin = createSupabaseAdminClient();
    const summary = await generateAndSaveWeeklySummary(admin);
    return NextResponse.json({ ok: true, summary }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to generate weekly summary." },
      { status: 500 }
    );
  }
}

/**
 * GET & POST /api/internal/weekly-summary
 * Triggered every Sunday by Vercel Cron or Supabase Cron with CRON_SECRET.
 */
export async function GET(request) {
  return handleCronRun(request);
}

export async function POST(request) {
  return handleCronRun(request);
}
