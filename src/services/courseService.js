/**
 * Server-side Course, Enrollment, Class Session, and Attendance queries.
 * Remaining Sessions = Total Sessions - Present Attendance Records.
 */

export async function listCoursesWithEnrollments(supabase) {
  const [coursesRes, enrollmentsRes, sessionsRes] = await Promise.all([
    supabase.from("courses").select("*").order("created_at", { ascending: false }),
    supabase
      .from("enrollments")
      .select(
        "id, course_id, student_id, status, enrolled_at, profiles!enrollments_student_id_fkey(id, full_name, student_code, status)"
      ),
    supabase
      .from("class_sessions")
      .select("id, course_id, session_number, title, session_date")
      .order("session_number", { ascending: true }),
  ]);

  const enrollmentsByCourse = {};
  for (const e of enrollmentsRes.data || []) {
    if (!enrollmentsByCourse[e.course_id]) enrollmentsByCourse[e.course_id] = [];
    enrollmentsByCourse[e.course_id].push(e);
  }

  const sessionsByCourse = {};
  for (const s of sessionsRes.data || []) {
    if (!sessionsByCourse[s.course_id]) sessionsByCourse[s.course_id] = [];
    sessionsByCourse[s.course_id].push(s);
  }

  return (coursesRes.data || []).map((course) => ({
    ...course,
    enrollments: enrollmentsByCourse[course.id] || [],
    sessions: sessionsByCourse[course.id] || [],
  }));
}

export async function getStudentCoursesWithProgress(supabase, studentId) {
  const [enrollmentsRes, attendanceRes] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        "id, status, enrolled_at, course_id, courses(id, title, category, description, total_sessions, start_date, end_date, status)"
      )
      .eq("student_id", studentId)
      .order("enrolled_at", { ascending: false }),
    supabase
      .from("attendance")
      .select("id, course_id, status")
      .eq("student_id", studentId),
  ]);

  const presentByCourse = {};
  const absentByCourse = {};
  for (const row of attendanceRes.data || []) {
    if (row.status === "present") {
      presentByCourse[row.course_id] = (presentByCourse[row.course_id] || 0) + 1;
    } else if (row.status === "absent") {
      absentByCourse[row.course_id] = (absentByCourse[row.course_id] || 0) + 1;
    }
  }

  return (enrollmentsRes.data || [])
    .filter((e) => e.courses)
    .map((e) => {
      const total = e.courses.total_sessions || 0;
      const completed = presentByCourse[e.course_id] || 0;
      const absent = absentByCourse[e.course_id] || 0;
      const remaining = Math.max(0, total - completed);
      return {
        enrollmentId: e.id,
        enrollmentStatus: e.status,
        enrolledAt: e.enrolled_at,
        ...e.courses,
        completedSessions: completed,
        absentSessions: absent,
        remainingSessions: remaining,
      };
    });
}
