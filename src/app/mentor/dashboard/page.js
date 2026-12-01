import { Suspense } from "react";
import Link from "next/link";
import {
  Users,
  UserCheck,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileText,
  AlertCircle,
  Clock,
  BarChart3,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getMentorDashboardData } from "@/services/dashboardService";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "Mentor Dashboard — MentorHub",
};

async function MentorDashboardBody() {
  const { supabase, profile } = await requireRole("mentor");
  const data = await getMentorDashboardData(supabase);
  const { metrics } = data;

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Welcome back, {profile.full_name}</h1>
          <p className="text-secondary small mb-0">
            Live overview of students, courses, attendance, tasks, and daily reports.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link href="/mentor/students" className="btn btn-sm btn-outline-secondary">
            Manage Students
          </Link>
          <Link href="/mentor/attendance" className="btn btn-sm btn-mh-primary">
            Mark Attendance
          </Link>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="row g-3">
        <div className="col-sm-6 col-xl-2">
          <StatCard
            label="Total Students"
            value={metrics.totalStudents}
            icon={Users}
            tone="primary"
          />
        </div>
        <div className="col-sm-6 col-xl-2">
          <StatCard
            label="Active Students"
            value={metrics.activeStudents}
            icon={UserCheck}
            tone="success"
          />
        </div>
        <div className="col-sm-6 col-xl-2">
          <StatCard
            label="Active Courses"
            value={metrics.activeCourses}
            icon={BookOpen}
            tone="info"
          />
        </div>
        <div className="col-sm-6 col-xl-2">
          <StatCard
            label="Today's Attendance"
            value={`${metrics.todayAttendancePresent}/${metrics.todayAttendanceTotal}`}
            sublabel="Present / Marked"
            icon={CalendarCheck}
            tone="success"
          />
        </div>
        <div className="col-sm-6 col-xl-2">
          <StatCard
            label="Pending Tasks"
            value={metrics.pendingTasks}
            icon={ClipboardList}
            tone="warning"
          />
        </div>
        <div className="col-sm-6 col-xl-2">
          <StatCard
            label="Submitted Reports"
            value={metrics.submittedReportsToday}
            sublabel="Submitted today"
            icon={FileText}
            tone="primary"
          />
        </div>
      </div>

      {/* Main Grid */}
      <div className="row g-4">
        {/* Pending Task Submissions */}
        <div className="col-lg-7">
          <div className="mh-card h-100">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Pending Task Submissions</h2>
              <Link href="/mentor/tasks" className="small text-primary">
                View all
              </Link>
            </div>
            <div className="mh-card-body p-0">
              {data.pendingSubmissions.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No submissions awaiting review"
                  description="Student task submissions needing mentor review will appear here."
                />
              ) : (
                <div className="table-responsive">
                  <table className="table mh-table mb-0">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Task</th>
                        <th>Priority</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.pendingSubmissions.map((item) => (
                        <tr key={item.id}>
                          <td className="small fw-medium">
                            {item.profiles?.full_name || "Student"}
                          </td>
                          <td className="small">{item.tasks?.title || "Task"}</td>
                          <td>
                            <StatusBadge status={item.tasks?.priority || "medium"} />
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

        {/* Students Requiring Attention */}
        <div className="col-lg-5">
          <div className="mh-card h-100">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Students Requiring Attention</h2>
              <Link href="/mentor/reports" className="small text-primary">
                Check reports
              </Link>
            </div>
            <div className="mh-card-body">
              {data.studentsRequiringAttention.length === 0 ? (
                <EmptyState
                  icon={AlertCircle}
                  title="All caught up"
                  description="No active students currently have missing today's reports or pending revisions."
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {data.studentsRequiringAttention.map((student) => (
                    <div
                      key={student.id}
                      className="p-2 px-3 rounded-3 border bg-light-subtle d-flex justify-content-between align-items-center gap-2"
                    >
                      <div>
                        <div className="small fw-semibold">{student.full_name}</div>
                        <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                          {student.reasons.join(" • ")}
                        </div>
                      </div>
                      <span className="mh-badge mh-badge-warning">Action</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Daily Reports */}
        <div className="col-lg-7">
          <div className="mh-card h-100">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Recent Daily Reports</h2>
              <Link href="/mentor/reports" className="small text-primary">
                View all
              </Link>
            </div>
            <div className="mh-card-body p-0">
              {data.recentReports.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No daily reports yet"
                  description="Students' daily learning reports will appear here once submitted."
                />
              ) : (
                <div className="table-responsive">
                  <table className="table mh-table mb-0">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Date</th>
                        <th>Hours</th>
                        <th>Summary</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentReports.map((report) => (
                        <tr key={report.id}>
                          <td className="small fw-medium">
                            {report.profiles?.full_name || "Student"}
                          </td>
                          <td className="small text-secondary">{report.report_date}</td>
                          <td className="small">{report.hours_spent}h</td>
                          <td className="small text-secondary text-truncate" style={{ maxWidth: "240px" }}>
                            {report.learning_summary}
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

        {/* Today's Attendance & Upcoming Deadlines */}
        <div className="col-lg-5 d-flex flex-column gap-4">
          <div className="mh-card">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Today&apos;s Attendance Overview</h2>
              <Link href="/mentor/attendance" className="small text-primary">
                Attendance
              </Link>
            </div>
            <div className="mh-card-body">
              {data.todayAttendance.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck}
                  title="No attendance marked today"
                  description="Select a course and scheduled session to mark attendance."
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {data.todayAttendance.map((att) => (
                    <div
                      key={att.id}
                      className="d-flex justify-content-between align-items-center small py-1 border-bottom"
                    >
                      <span className="fw-medium">
                        {att.profiles?.full_name || "Student"}
                      </span>
                      <StatusBadge status={att.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mh-card">
            <div className="mh-card-header">
              <h2 className="h6 fw-bold mb-0">Upcoming Task Deadlines</h2>
              <Link href="/mentor/tasks" className="small text-primary">
                Tasks
              </Link>
            </div>
            <div className="mh-card-body">
              {data.upcomingDeadlines.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="No upcoming deadlines"
                  description="Tasks with upcoming due dates will appear here."
                />
              ) : (
                <div className="d-flex flex-column gap-2">
                  {data.upcomingDeadlines.map((task) => (
                    <div
                      key={task.id}
                      className="d-flex justify-content-between align-items-center small py-1 border-bottom"
                    >
                      <div>
                        <div className="fw-medium">{task.title}</div>
                        <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                          {task.category} &bull; Due {task.due_date}
                        </div>
                      </div>
                      <StatusBadge status={task.priority} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Latest Weekly Summary Preview */}
      <div className="mh-card">
        <div className="mh-card-header">
          <div className="d-flex align-items-center gap-2">
            <BarChart3 size={18} className="text-primary" />
            <h2 className="h6 fw-bold mb-0">
              Latest Weekly Summary
              {data.latestWeeklySummary
                ? ` (${data.latestWeeklySummary.week_start} to ${data.latestWeeklySummary.week_end})`
                : ""}
            </h2>
          </div>
          <Link href="/mentor/weekly-summary" className="small text-primary">
            Open full summary
          </Link>
        </div>
        <div className="mh-card-body">
          {!data.latestWeeklySummary?.summary_data ? (
            <EmptyState
              icon={BarChart3}
              title="No weekly summary generated yet"
              description="Summaries generate automatically every Sunday, or you can generate one from Weekly Summary."
            />
          ) : (
            <div className="row g-3 text-center">
              <div className="col-6 col-md-2">
                <div className="p-2 rounded bg-light">
                  <div className="fw-bold fs-5">
                    {data.latestWeeklySummary.summary_data.total_active_students ?? 0}
                  </div>
                  <div className="text-muted small">Active Students</div>
                </div>
              </div>
              <div className="col-6 col-md-2">
                <div className="p-2 rounded bg-light">
                  <div className="fw-bold fs-5 text-success">
                    {data.latestWeeklySummary.summary_data.attendance_overview?.attendance_rate ?? 0}%
                  </div>
                  <div className="text-muted small">Attendance</div>
                </div>
              </div>
              <div className="col-6 col-md-2">
                <div className="p-2 rounded bg-light">
                  <div className="fw-bold fs-5 text-info">
                    {data.latestWeeklySummary.summary_data.reports_submitted ?? 0}
                  </div>
                  <div className="text-muted small">Reports</div>
                </div>
              </div>
              <div className="col-6 col-md-2">
                <div className="p-2 rounded bg-light">
                  <div className="fw-bold fs-5 text-warning">
                    {data.latestWeeklySummary.summary_data.missing_daily_reports?.length ?? 0}
                  </div>
                  <div className="text-muted small">Missing Reports</div>
                </div>
              </div>
              <div className="col-6 col-md-2">
                <div className="p-2 rounded bg-light">
                  <div className="fw-bold fs-5 text-success">
                    {data.latestWeeklySummary.summary_data.tasks_completed ?? 0}
                  </div>
                  <div className="text-muted small">Tasks Done</div>
                </div>
              </div>
              <div className="col-6 col-md-2">
                <div className="p-2 rounded bg-light">
                  <div className="fw-bold fs-5 text-danger">
                    {data.latestWeeklySummary.summary_data.overdue_tasks ?? 0}
                  </div>
                  <div className="text-muted small">Overdue Tasks</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MentorDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={6} />}>
      <MentorDashboardBody />
    </Suspense>
  );
}
