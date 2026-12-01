import { Suspense } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  CalendarCheck,
  ClipboardList,
  FileText,
  Megaphone,
  MessageSquare,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/services/dashboardService";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "Student Dashboard — MentorHub",
};

async function StudentDashboardBody() {
  const { supabase, profile } = await requireRole("student");
  const data = await getStudentDashboardData(supabase, profile.id);
  const { summary } = data;

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Welcome, {profile.full_name}</h1>
          <p className="text-secondary small mb-0">
            {profile.student_code ? `Student ID: ${profile.student_code} • ` : ""}
            Track your courses, attendance, tasks, and daily learning reports.
          </p>
        </div>
        <Link href="/student/daily-report" className="btn btn-sm btn-mh-primary">
          {summary.submittedTodayReport
            ? "View Today's Report"
            : "Submit Daily Report"}
        </Link>
      </div>

      {/* Personal Summary Cards */}
      <div className="row g-3">
        <div className="col-sm-6 col-xl-3">
          <StatCard
            label="Total Sessions"
            value={summary.totalSessions}
            sublabel={`${summary.completedSessions} completed`}
            icon={BookOpen}
            tone="primary"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            label="Remaining Sessions"
            value={summary.remainingSessions}
            sublabel="Reduced by Present attendance"
            icon={Clock}
            tone="info"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            label="Attendance Rate"
            value={`${summary.attendancePercentage}%`}
            sublabel={`${summary.totalAttendanceCount} sessions recorded`}
            icon={CalendarCheck}
            tone="success"
          />
        </div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            label="Pending Tasks"
            value={summary.pendingTasksCount}
            sublabel={
              summary.submittedTodayReport
                ? "Today's report submitted"
                : "Today's report pending"
            }
            icon={ClipboardList}
            tone="warning"
          />
        </div>
      </div>

      <div className="row g-4">
        {/* Enrolled Courses */}
        <div className="col-lg-6">
          <div className="mh-card h-100">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Enrolled Courses</h2>
              <Link href="/student/courses" className="small text-primary">
                Details
              </Link>
            </div>
            <div className="mh-card-body">
              {data.courses.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No courses enrolled yet"
                  description="Your mentor will enroll you in your assigned courses."
                />
              ) : (
                <div className="d-flex flex-column gap-3">
                  {data.courses.map((course) => {
                    const progress =
                      course.totalSessions > 0
                        ? Math.round(
                            (course.completedSessions / course.totalSessions) * 100
                          )
                        : 0;
                    return (
                      <div key={course.enrollmentId} className="p-3 rounded-3 border">
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                          <div>
                            <div className="fw-semibold small">{course.title}</div>
                            <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                              {course.category}
                            </div>
                          </div>
                          <StatusBadge status={course.enrollmentStatus} />
                        </div>
                        <div className="progress mb-2" style={{ height: "6px" }}>
                          <div
                            className="progress-bar"
                            role="progressbar"
                            style={{ width: `${progress}%` }}
                            aria-valuenow={progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          />
                        </div>
                        <div className="d-flex justify-content-between text-muted" style={{ fontSize: "0.75rem" }}>
                          <span>Completed: {course.completedSessions}</span>
                          <span>Remaining: {course.remainingSessions}</span>
                          <span>Total: {course.totalSessions}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Assigned Tasks */}
        <div className="col-lg-6">
          <div className="mh-card h-100">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Assigned Tasks</h2>
              <Link href="/student/tasks" className="small text-primary">
                View all
              </Link>
            </div>
            <div className="mh-card-body p-0">
              {data.assignments.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No tasks assigned"
                  description="Tasks assigned by your mentor will appear here."
                />
              ) : (
                <div className="table-responsive">
                  <table className="table mh-table mb-0">
                    <thead>
                      <tr>
                        <th>Task</th>
                        <th>Due Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.assignments.map((item) => (
                        <tr key={item.id}>
                          <td className="small fw-medium">
                            {item.tasks?.title || "Task"}
                          </td>
                          <td className="small text-secondary">
                            {item.tasks?.due_date || "—"}
                          </td>
                          <td>
                            <StatusBadge status={item.status} />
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

        {/* Recent Mentor Feedback */}
        <div className="col-lg-6">
          <div className="mh-card h-100">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Recent Mentor Feedback</h2>
            </div>
            <div className="mh-card-body">
              {data.recentFeedback.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No feedback yet"
                  description="Mentor review notes on your task submissions will show up here."
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {data.recentFeedback.map((fb) => (
                    <div key={fb.id} className="p-3 rounded-3 border bg-light-subtle">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="small fw-semibold">
                          {fb.task_assignments?.tasks?.title || "Task Review"}
                        </span>
                        <StatusBadge status={fb.decision} />
                      </div>
                      <p className="small text-secondary mb-0">{fb.feedback_text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Announcements & Recent Daily Reports */}
        <div className="col-lg-6 d-flex flex-column gap-4">
          <div className="mh-card">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Announcements</h2>
            </div>
            <div className="mh-card-body">
              {data.announcements.length === 0 ? (
                <EmptyState
                  icon={Megaphone}
                  title="No announcements"
                  description="Published updates from your mentor will appear here."
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {data.announcements.map((ann) => (
                    <div key={ann.id} className="p-2 px-3 rounded-3 border">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="small fw-semibold">{ann.title}</span>
                        <span className="mh-badge mh-badge-primary">{ann.category}</span>
                      </div>
                      <p className="small text-secondary mb-0">{ann.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mh-card">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Recent Daily Reports</h2>
              <Link href="/student/daily-report" className="small text-primary">
                Submit / History
              </Link>
            </div>
            <div className="mh-card-body">
              {data.recentReports.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No daily reports submitted"
                  description="Submit your daily learning summary to track consistency."
                  actionHref="/student/daily-report"
                  actionLabel="Write Daily Report"
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {data.recentReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="d-flex justify-content-between align-items-center small py-1 border-bottom"
                    >
                      <span className="fw-medium d-inline-flex align-items-center gap-1">
                        <CheckCircle2 size={14} className="text-success" />
                        {rep.report_date}
                      </span>
                      <span className="text-secondary">{rep.hours_spent}h logged</span>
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

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={4} />}>
      <StudentDashboardBody />
    </Suspense>
  );
}
