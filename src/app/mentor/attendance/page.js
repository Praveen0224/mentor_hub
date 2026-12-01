import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { listCoursesWithEnrollments } from "@/services/courseService";
import AttendanceManager from "@/components/mentor/AttendanceManager";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "Attendance — MentorHub",
};

async function MentorAttendanceBody() {
  const { supabase } = await requireRole("mentor");

  const [courses, studentsRes, historyRes] = await Promise.all([
    listCoursesWithEnrollments(supabase),
    supabase
      .from("profiles")
      .select("id, full_name, student_code")
      .eq("role", "student")
      .order("full_name", { ascending: true }),
    supabase
      .from("attendance")
      .select(
        "id, status, notes, marked_at, class_session_id, course_id, student_id, class_sessions(id, session_number, title, session_date), courses(id, title), profiles!attendance_student_id_fkey(id, full_name, student_code)"
      )
      .order("marked_at", { ascending: false })
      .limit(50),
  ]);

  const history = historyRes.data || [];
  const present = history.filter((r) => r.status === "present").length;
  const stats = {
    total: history.length,
    present,
    percentage: history.length > 0 ? Math.round((present / history.length) * 100) : 0,
  };

  return (
    <AttendanceManager
      courses={courses}
      students={studentsRes.data || []}
      initialHistory={history}
      initialStats={stats}
    />
  );
}

export default function MentorAttendancePage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={2} />}>
      <MentorAttendanceBody />
    </Suspense>
  );
}
