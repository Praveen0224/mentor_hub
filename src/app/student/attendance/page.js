import { Suspense } from "react";
import { CalendarCheck, CheckCircle2, XCircle } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "My Attendance — MentorHub",
};

async function StudentAttendanceBody() {
  const { supabase, profile } = await requireRole("student");

  const { data } = await supabase
    .from("attendance")
    .select(
      "id, status, notes, marked_at, class_sessions(session_number, title, session_date), courses(title)"
    )
    .eq("student_id", profile.id)
    .order("marked_at", { ascending: false });

  const records = data || [];
  const presentCount = records.filter((r) => r.status === "present").length;
  const absentCount = records.length - presentCount;
  const rate =
    records.length > 0 ? Math.round((presentCount / records.length) * 100) : 0;

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h1 className="h4 fw-bold mb-1">My Attendance</h1>
        <p className="text-secondary small mb-0">
          Your session-by-session attendance history and overall rate.
        </p>
      </div>

      <div className="row g-3">
        <div className="col-sm-4">
          <StatCard
            label="Attendance Rate"
            value={`${rate}%`}
            icon={CalendarCheck}
            tone="primary"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            label="Present"
            value={presentCount}
            icon={CheckCircle2}
            tone="success"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            label="Absent"
            value={absentCount}
            icon={XCircle}
            tone="danger"
          />
        </div>
      </div>

      <div className="mh-card">
        <div className="mh-card-header">
          <h2 className="h6 fw-bold mb-0">Attendance Records</h2>
        </div>
        <div className="mh-card-body p-0">
          {records.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No attendance recorded yet"
              description="Your attendance records will appear here after your mentor marks a session."
            />
          ) : (
            <div className="table-responsive">
              <table className="table mh-table mb-0">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Course</th>
                    <th>Session</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => (
                    <tr key={rec.id}>
                      <td className="small text-secondary">
                        {rec.class_sessions?.session_date || "—"}
                      </td>
                      <td className="small fw-medium">
                        {rec.courses?.title || "Course"}
                      </td>
                      <td className="small text-secondary">
                        #{rec.class_sessions?.session_number} {rec.class_sessions?.title}
                      </td>
                      <td>
                        <StatusBadge status={rec.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StudentAttendancePage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={3} />}>
      <StudentAttendanceBody />
    </Suspense>
  );
}
