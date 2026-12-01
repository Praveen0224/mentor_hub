import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import {
  generateAndSaveWeeklySummary,
  listWeeklySummaries,
} from "@/services/weeklySummaryService";

/**
 * GET /api/weekly-summary
 * Mentor-only: lists saved weekly summaries (most recent first).
 */
export async function GET() {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const summaries = await listWeeklySummaries(supabase, 12);
    return NextResponse.json({ summaries }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load weekly summaries." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/weekly-summary
 * Mentor-only: generates or refreshes the weekly summary from current DB records.
 */
export async function POST(request) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const weekStart =
      typeof body?.week_start === "string" ? body.week_start.trim() : undefined;
    const weekEnd =
      typeof body?.week_end === "string" ? body.week_end.trim() : undefined;

    const summary = await generateAndSaveWeeklySummary(supabase, {
      weekStart,
      weekEnd,
    });

    return NextResponse.json({ summary }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to generate weekly summary." },
      { status: 500 }
    );
  }
}
