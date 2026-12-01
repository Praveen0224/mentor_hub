import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarCheck, ClipboardList, FileText } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getStudentDetail } from "@/services/studentService";
import StatusBadge from "@/components/dashboard/StatusBadge";
import StatCard from "@/components/dashboard/StatCard";
import EmptyState from "@/components/dashboard/EmptyState";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "Student Profile — MentorHub",
};

async function StudentDetailBody({ id }) {
  const { supabase } = await requireRole("mentor");
  const detail = await getStudentDetail(supabase, id);

  if (!detail) {
    notFound();
  }

  const { student, courses, stats, recentReports } = detail;

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
        <Link
          href="/mentor/students"
          className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-2"
        >
          <ArrowLeft size={15} />
          <span>Back to Students</span>
        </Link>
        <StatusBadge status={student.status} />
      </div>

      {/* Profile Header Card */}
      <div className="mh-card p-4">
        <div className="d-flex flex-wrap align-items-center gap-4">
          {student.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={student.photoUrl}
              alt={student.full_name}
              className="rounded-circle object-fit-cover border"
              style={{ width: "76px", height: "76px" }}
            />
          ) : (
            <div
              className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold fs-4"
              style={{
                width: "76px",
                height: "76px",
                backgroundColor: "var(--mh-primary-soft)",
                color: "var(--mh-primary)",
              }}
            >
              {student.full_name?.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="flex-grow-1">
            <h1 className="h4 fw-bold mb-1">{student.full_name}</h1>
            <div className="text-secondary small">
              {student.email}
              {student.student_code ? ` • ID: ${student.student_code}` : ""}
              {student.phone_number ? ` • ${student.phone_number}` : ""}
            </div>
            <div className="text-muted small mt-1">
              {student.qualification || "Qualification not set"}
              {student.college_name ? ` • ${student.college_name}` : ""}
              {student.department ? ` (${student.department})` : ""}
              {` • Joined ${student.joining_date}`}
            </div>
          </div>
        </div>
      </div>

      {/* Performance Stats */}
      <div className="row g-3">
        <div className="col-sm-4">
          <StatCard
            label="Attendance Rate"
            value={`${stats.attendanceRate}%`}
            sublabel={`${stats.presentAttendance}/${stats.totalAttendance} sessions present`}
            icon={CalendarCheck}
            tone="success"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            label="Task Completion"
            value={`${stats.taskCompletionRate}%`}
            sublabel={`${stats.approvedTasks}/${stats.totalTasks} tasks approved`}
            icon={ClipboardList}
            tone="primary"
          />
        </div>
        <div className="col-sm-4">
          <StatCard
            label="Enrolled Courses"
            value={courses.length}
            icon={BookOpen}
            tone="info"
          />
        </div>
      </div>

      {/* Enrolled Courses & Recent Reports */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="mh-card h-100">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Enrolled Courses</h2>
            </div>
            <div className="mh-card-body">
              {courses.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No enrolled courses"
                  description="Assign this student to a course in the Courses module."
                />
              ) : (
                <div className="d-flex flex-column gap-3">
                  {courses.map((c) => (
                    <div key={c.enrollmentId} className="p-3 rounded-3 border">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-semibold small">{c.title}</span>
                        <StatusBadge status={c.enrollmentStatus} />
                      </div>
                      <div className="text-muted small">
                        Total: {c.totalSessions} &bull; Completed: {c.completedSessions}{" "}
                        &bull; Remaining: {c.remainingSessions}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="mh-card h-100">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Recent Daily Reports</h2>
            </div>
            <div className="mh-card-body">
              {recentReports.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No daily reports yet"
                  description="Daily learning reports submitted by this student will appear here."
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {recentReports.map((rep) => (
                    <div key={rep.id} className="p-2 px-3 rounded-3 border">
                      <div className="d-flex justify-content-between small fw-semibold">
                        <span>{rep.report_date}</span>
                        <span>{rep.hours_spent}h</span>
                      </div>
                      <div className="text-secondary small mt-1">
                        {rep.learning_summary}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function MentorStudentDetailPage({ params }) {
  const { id } = await params;
  return (
    <Suspense fallback={<DashboardSkeleton cards={3} />}>
      <StudentDetailBody id={id} />
    </Suspense>
  );
}
