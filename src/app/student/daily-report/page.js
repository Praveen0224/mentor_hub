import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSignedFileUrl } from "@/lib/supabase/storage";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import DailyReportForm from "@/components/student/DailyReportForm";
import { FileText } from "lucide-react";

async function DailyReportContent() {
  const { profile } = await requireRole("student");
  const supabase = await createSupabaseServerClient();

  // Load the 20 most recent reports for this student
  const { data: rawReports } = await supabase
    .from("daily_reports")
    .select(
      "id, report_date, learning_summary, completed_work, hours_spent, challenges_faced, tomorrow_plan, resource_links, attachment_path, mentor_feedback, allow_edit, reviewed_at, created_at"
    )
    .eq("student_id", profile.id)
    .order("report_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(20);

  const reports = await Promise.all(
    (rawReports || []).map(async (r) => ({
      ...r,
      attachment_url: r.attachment_path
        ? await createSignedFileUrl(supabase, r.attachment_path)
        : null,
    }))
  );

  return (
    <div className="container-fluid py-4">
      {/* Page header */}
      <div className="d-flex align-items-center gap-3 mb-4">
        <div
          className="rounded-3 d-flex align-items-center justify-content-center bg-primary bg-opacity-10"
          style={{ width: 48, height: 48 }}
        >
          <FileText size={24} className="text-primary" />
        </div>
        <div>
          <h4 className="mb-0 fw-bold">Daily Learning Report</h4>
          <p className="mb-0 text-muted small">
            Record your progress and keep your mentor updated.
          </p>
        </div>
      </div>

      <DailyReportForm initialReports={reports || []} />
    </div>
  );
}

export default function StudentDailyReportPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DailyReportContent />
    </Suspense>
  );
}
