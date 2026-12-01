import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { listWeeklySummaries } from "@/services/weeklySummaryService";
import { isSheetsConfigured } from "@/services/sheetsService";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import WeeklySummaryView from "@/components/mentor/WeeklySummaryView";
import { BarChart3 } from "lucide-react";

async function WeeklySummaryContent() {
  const { supabase } = await requireRole("mentor");

  const [summaries, pendingRes, syncedRes, failedRes, logsRes] = await Promise.all([
    listWeeklySummaries(supabase, 12),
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
      .limit(10),
  ]);

  const initialSyncData = {
    configured: isSheetsConfigured(),
    counts: {
      pending: pendingRes.count || 0,
      synced: syncedRes.count || 0,
      failed: failedRes.count || 0,
    },
    logs: logsRes.data || [],
  };

  return (
    <div className="container-fluid py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div
          className="rounded-3 d-flex align-items-center justify-content-center bg-primary bg-opacity-10"
          style={{ width: 48, height: 48 }}
        >
          <BarChart3 size={24} className="text-primary" />
        </div>
        <div>
          <h4 className="mb-0 fw-bold">Weekly Summary &amp; Sheets Sync</h4>
          <p className="mb-0 text-muted small">
            Automated Sunday mentor summary and Google Sheets synchronization status.
          </p>
        </div>
      </div>

      <WeeklySummaryView
        initialSummaries={summaries}
        initialSyncData={initialSyncData}
      />
    </div>
  );
}

export default function MentorWeeklySummaryPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={6} />}>
      <WeeklySummaryContent />
    </Suspense>
  );
}
