import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSheetsConfigured,
  syncStudentToSheet,
  syncEnrollmentToSheet,
  syncAttendanceToSheet,
  syncTaskAssignmentToSheet,
  syncTaskSubmissionToSheet,
  syncDailyReportToSheet,
} from "@/services/sheetsService";

const MAX_RETRIES = 5;

async function dispatchEntitySync(entityType, payload) {
  switch (entityType) {
    case "student":
      return syncStudentToSheet(payload);
    case "enrollment":
      return syncEnrollmentToSheet(payload);
    case "attendance":
      return syncAttendanceToSheet(payload);
    case "task_assignment":
      return syncTaskAssignmentToSheet(payload);
    case "task_submission":
      return syncTaskSubmissionToSheet(payload);
    case "daily_report":
      return syncDailyReportToSheet(payload);
    default:
      throw new Error(`Unsupported sheet sync entity_type: ${entityType}`);
  }
}

async function attemptLogSync(admin, logRow) {
  if (!isSheetsConfigured()) {
    await admin
      .from("sheets_sync_logs")
      .update({
        status: "pending",
        last_error: "Google Sheets credentials not configured.",
      })
      .eq("id", logRow.id);
    return { ok: false, status: "pending", error: "Credentials not configured" };
  }

  try {
    await dispatchEntitySync(logRow.entity_type, logRow.payload || {});
    await admin
      .from("sheets_sync_logs")
      .update({
        status: "synced",
        last_error: null,
      })
      .eq("id", logRow.id);
    return { ok: true, status: "synced" };
  } catch (err) {
    const nextRetry = (logRow.retry_count || 0) + 1;
    const nextStatus = nextRetry >= MAX_RETRIES ? "failed" : "pending";
    const message = err?.message || "Unknown Google Sheets sync error";

    await admin
      .from("sheets_sync_logs")
      .update({
        retry_count: nextRetry,
        status: nextStatus,
        last_error: message,
      })
      .eq("id", logRow.id);

    return { ok: false, status: nextStatus, error: message };
  }
}

/**
 * Queues a sync log in Supabase first, then attempts an immediate best-effort sync.
 * Never throws so the primary PostgreSQL write is never lost or rolled back.
 */
export async function queueAndSyncEntity(entityType, entityId, action, payload) {
  try {
    const admin = createSupabaseAdminClient();

    const { data: logRow, error: insertError } = await admin
      .from("sheets_sync_logs")
      .insert({
        entity_type: entityType,
        entity_id: String(entityId),
        action,
        status: "pending",
        retry_count: 0,
        payload,
      })
      .select("*")
      .single();

    if (insertError || !logRow) {
      return { queued: false, error: insertError?.message || "Queue insert failed" };
    }

    const syncResult = await attemptLogSync(admin, logRow);
    return { queued: true, ...syncResult };
  } catch (err) {
    return { queued: false, error: err?.message || "Sheets sync queue failed" };
  }
}

/**
 * Processes pending (and optionally failed) sync logs in chronological order.
 */
export async function processPendingSyncs({ includeFailed = false, limit = 50 } = {}) {
  const admin = createSupabaseAdminClient();

  if (!isSheetsConfigured()) {
    return {
      configured: false,
      processed: 0,
      synced: 0,
      failed: 0,
      message: "Google Sheets environment variables are not configured.",
    };
  }

  const targetStatuses = includeFailed ? ["pending", "failed"] : ["pending"];

  const { data: logs, error } = await admin
    .from("sheets_sync_logs")
    .select("*")
    .in("status", targetStatuses)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error(error.message);
  }

  let synced = 0;
  let failed = 0;

  for (const row of logs || []) {
    // If retrying previously failed items manually, reset retry_count base if already >= MAX_RETRIES
    const workingRow =
      includeFailed && row.status === "failed"
        ? { ...row, retry_count: Math.max(0, MAX_RETRIES - 2) }
        : row;
    const res = await attemptLogSync(admin, workingRow);
    if (res.ok) synced += 1;
    else failed += 1;
  }

  return {
    configured: true,
    processed: (logs || []).length,
    synced,
    failed,
  };
}
