import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import MentorReportsManager from "@/components/mentor/MentorReportsManager";
import { FileText } from "lucide-react";

async function ReportsContent() {
  await requireRole("mentor");
  const supabase = await createSupabaseServerClient();

  // Load all active students for the filter dropdown
  const { data: students } = await supabase
    .from("profiles")
    .select("id, full_name, student_code, status")
    .eq("role", "student")
    .order("full_name");

  return (
    <div className="container-fluid py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div
          className="rounded-3 d-flex align-items-center justify-content-center bg-primary bg-opacity-10"
          style={{ width: 48, height: 48 }}
        >
          <FileText size={24} className="text-primary" />
        </div>
        <div>
          <h4 className="mb-0 fw-bold">Daily Reports</h4>
          <p className="mb-0 text-muted small">
            Review student learning reports and provide feedback.
          </p>
        </div>
      </div>

      <MentorReportsManager students={students || []} />
    </div>
  );
}

export default function MentorReportsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ReportsContent />
    </Suspense>
  );
}
