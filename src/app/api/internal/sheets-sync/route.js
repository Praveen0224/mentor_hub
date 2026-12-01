import { NextResponse } from "next/server";
import { processPendingSyncs } from "@/lib/utils/sheetsSync";

/**
 * POST /api/internal/sheets-sync
 * Cron / background worker endpoint to retry pending Google Sheets sync logs.
 * Requires Authorization: Bearer <CRON_SECRET>.
 */
export async function POST(request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") || "";

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const result = await processPendingSyncs({
      includeFailed: Boolean(body?.includeFailed),
      limit: Math.min(100, Math.max(1, Number(body?.limit || 50))),
    });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Sheets sync batch failed." },
      { status: 500 }
    );
  }
}
