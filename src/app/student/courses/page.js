import { Suspense } from "react";
import { BookOpen } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getStudentCoursesWithProgress } from "@/services/courseService";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "My Courses — MentorHub",
};

async function StudentCoursesBody() {
  const { supabase, profile } = await requireRole("student");
  const courses = await getStudentCoursesWithProgress(supabase, profile.id);

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h1 className="h4 fw-bold mb-1">My Courses</h1>
        <p className="text-secondary small mb-0">
          Remaining sessions are automatically calculated from your Present attendance records.
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="mh-card p-4">
          <EmptyState
            icon={BookOpen}
            title="No enrolled courses"
            description="You have not been enrolled in any courses yet."
          />
        </div>
      ) : (
        <div className="row g-3">
          {courses.map((course) => {
            const pct =
              course.total_sessions > 0
                ? Math.round((course.completedSessions / course.total_sessions) * 100)
                : 0;
            return (
              <div key={course.enrollmentId} className="col-lg-6">
                <div className="mh-card p-4 h-100">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <span className="mh-badge mh-badge-primary mb-1">
                        {course.category}
                      </span>
                      <h2 className="h6 fw-bold mb-1">{course.title}</h2>
                    </div>
                    <StatusBadge status={course.enrollmentStatus} />
                  </div>

                  {course.description && (
                    <p className="text-secondary small mb-3">{course.description}</p>
                  )}

                  <div className="progress mb-2" style={{ height: "8px" }}>
                    <div
                      className="progress-bar"
                      role="progressbar"
                      style={{ width: `${pct}%` }}
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>

                  <div className="row g-2 text-center mt-2">
                    <div className="col-4">
                      <div className="p-2 rounded bg-light">
                        <div className="fw-bold">{course.total_sessions}</div>
                        <div className="text-muted" style={{ fontSize: "0.72rem" }}>
                          Total Sessions
                        </div>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="p-2 rounded bg-light">
                        <div className="fw-bold text-success">
                          {course.completedSessions}
                        </div>
                        <div className="text-muted" style={{ fontSize: "0.72rem" }}>
                          Completed (Present)
                        </div>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="p-2 rounded bg-light">
                        <div className="fw-bold text-primary">
                          {course.remainingSessions}
                        </div>
                        <div className="text-muted" style={{ fontSize: "0.72rem" }}>
                          Remaining
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function StudentCoursesPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={2} />}>
      <StudentCoursesBody />
    </Suspense>
  );
}
