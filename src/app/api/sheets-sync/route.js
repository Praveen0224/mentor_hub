import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { processPendingSyncs } from "@/lib/utils/sheetsSync";
import { isSheetsConfigured } from "@/services/sheetsService";

/**
 * GET /api/sheets-sync
 * Mentor-only: returns sync queue summary and recent logs.
 */
export async function GET() {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const [pendingRes, syncedRes, failedRes, logsRes] = await Promise.all([
      supabase
        .from("sheets_sync_logs")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("sheets_sync_logs")
        .select("id", { count: "exact", head: true })
        .eq("status", "synced"),
      supabase
        .from("sheets_sync_logs")
        .select("id", { count: "exact", head: true })
        .eq("status", "failed"),
      supabase
        .from("sheets_sync_logs")
        .select("id, entity_type, entity_id, action, status, retry_count, last_error, created_at, updated_at")
        .order("updated_at", { ascending: false })
        .limit(20),
    ]);

    return NextResponse.json(
      {
        configured: isSheetsConfigured(),
        counts: {
          pending: pendingRes.count || 0,
          synced: syncedRes.count || 0,
          failed: failedRes.count || 0,
        },
        logs: logsRes.data || [],
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load sync logs." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/sheets-sync
 * Mentor-only: manually triggers retry for pending/failed Google Sheets syncs.
 */
export async function POST(request) {
  const { errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const result = await processPendingSyncs({
      includeFailed: body?.includeFailed !== false,
      limit: 50,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Manual sync retry failed." },
      { status: 500 }
    );
  }
}
