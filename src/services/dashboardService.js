/**
 * Server-side dashboard data queries for Mentor and Student views.
 * All metrics are calculated from real Supabase PostgreSQL records.
 */

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Fetches Mentor Dashboard overview metrics and activity sections.
 * @param {import("@supabase/supabase-js").SupabaseClient} supabase
 */
export async function getMentorDashboardData(supabase) {
  const today = getTodayIsoDate();

  const [
    studentsRes,
    activeCoursesRes,
    todaySessionsRes,
    pendingAssignmentsRes,
    submittedAssignmentsRes,
    todayReportsRes,
    recentReportsRes,
    upcomingTasksRes,
    revisionAssignmentsRes,
    latestSummaryRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, student_code, status, email")
      .eq("role", "student")
      .order("full_name", { ascending: true }),
    supabase
      .from("courses")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("class_sessions")
      .select("id, title, session_date, course_id, courses(title)")
      .eq("session_date", today),
    supabase
      .from("task_assignments")
      .select("id", { count: "exact", head: true })
      .in("status", ["assigned", "in_progress", "submitted", "revision_required"]),
    supabase
      .from("task_assignments")
      .select(
        "id, status, updated_at, student_id, profiles!task_assignments_student_id_fkey(full_name, student_code), tasks(id, title, due_date, priority)"
      )
      .eq("status", "submitted")
      .order("updated_at", { ascending: false })
      .limit(6),
    supabase
      .from("daily_reports")
      .select("id, student_id")
      .eq("report_date", today),
    supabase
      .from("daily_reports")
      .select(
        "id, report_date, hours_spent, learning_summary, mentor_feedback, student_id, profiles!daily_reports_student_id_fkey(full_name, student_code)"
      )
      .order("report_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("tasks")
      .select("id, title, category, priority, due_date")
      .gte("due_date", today)
      .order("due_date", { ascending: true })
      .limit(6),
    supabase
      .from("task_assignments")
      .select("student_id")
      .eq("status", "revision_required"),
    supabase
      .from("weekly_summaries")
      .select("id, week_start, week_end, summary_data, generated_at")
      .order("week_start", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const students = studentsRes.data || [];
  const activeStudents = students.filter((s) => s.status === "active");

  const todaySessionIds = (todaySessionsRes.data || []).map((s) => s.id);
  let todayAttendance = [];
  if (todaySessionIds.length > 0) {
    const { data } = await supabase
      .from("attendance")
      .select(
        "id, status, marked_at, student_id, class_session_id, profiles!attendance_student_id_fkey(full_name, student_code)"
      )
      .in("class_session_id", todaySessionIds)
      .order("marked_at", { ascending: false });
    todayAttendance = data || [];
  }

  const presentTodayCount = todayAttendance.filter(
    (a) => a.status === "present"
  ).length;

  const submittedTodayStudentIds = new Set(
    (todayReportsRes.data || []).map((r) => r.student_id)
  );
  const revisionStudentIds = new Set(
    (revisionAssignmentsRes.data || []).map((r) => r.student_id)
  );

  const studentsRequiringAttention = activeStudents
    .map((student) => {
      const reasons = [];
      if (!submittedTodayStudentIds.has(student.id)) {
        reasons.push("Missing today's daily report");
      }
      if (revisionStudentIds.has(student.id)) {
        reasons.push("Has task requiring revision");
      }
      return { ...student, reasons };
    })
    .filter((s) => s.reasons.length > 0)
    .slice(0, 6);

  return {
    metrics: {
      totalStudents: students.length,
      activeStudents: activeStudents.length,
      activeCourses: activeCoursesRes.count || 0,
      todayAttendancePresent: presentTodayCount,
      todayAttendanceTotal: todayAttendance.length,
      pendingTasks: pendingAssignmentsRes.count || 0,
      submittedReportsToday: (todayReportsRes.data || []).length,
    },
    todaySessions: todaySessionsRes.data || [],
    todayAttendance: todayAttendance.slice(0, 6),
    pendingSubmissions: submittedAssignmentsRes.data || [],
    recentReports: recentReportsRes.data || [],
    upcomingDeadlines: upcomingTasksRes.data || [],
    studentsRequiringAttention,
    latestWeeklySummary: latestSummaryRes?.data || null,
  };
}

/**
 * Fetches Student Dashboard data strictly scoped to the authenticated student.
 * @param {import("@supabase/supabase-js").SupabaseClient} supabase
 * @param {string} studentId
 */
export async function getStudentDashboardData(supabase, studentId) {
  const today = getTodayIsoDate();

  const [
    enrollmentsRes,
    attendanceRes,
    assignmentsRes,
    feedbackRes,
    todayReportRes,
    recentReportsRes,
    announcementsRes,
  ] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        "id, status, enrolled_at, course_id, courses(id, title, category, total_sessions, start_date, end_date, status)"
      )
      .eq("student_id", studentId)
      .order("enrolled_at", { ascending: false }),
    supabase
      .from("attendance")
      .select("id, course_id, status, marked_at")
      .eq("student_id", studentId),
    supabase
      .from("task_assignments")
      .select(
        "id, status, assigned_at, updated_at, tasks(id, title, category, priority, due_date)"
      )
      .eq("student_id", studentId)
      .order("assigned_at", { ascending: false }),
    supabase
      .from("task_feedback")
      .select(
        "id, decision, feedback_text, created_at, task_assignments!inner(student_id, tasks(title))"
      )
      .eq("task_assignments.student_id", studentId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("daily_reports")
      .select("id, report_date, hours_spent")
      .eq("student_id", studentId)
      .eq("report_date", today)
      .maybeSingle(),
    supabase
      .from("daily_reports")
      .select("id, report_date, hours_spent, learning_summary, mentor_feedback")
      .eq("student_id", studentId)
      .order("report_date", { ascending: false })
      .limit(5),
    supabase
      .from("announcements")
      .select("id, title, content, category, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(4),
  ]);

  const attendanceRows = attendanceRes.data || [];
  const presentByCourse = {};
  for (const row of attendanceRows) {
    if (row.status === "present") {
      presentByCourse[row.course_id] = (presentByCourse[row.course_id] || 0) + 1;
    }
  }

  const courses = (enrollmentsRes.data || [])
    .filter((e) => e.courses)
    .map((enrollment) => {
      const totalSessions = enrollment.courses.total_sessions || 0;
      const completedSessions = presentByCourse[enrollment.course_id] || 0;
      const remainingSessions = Math.max(0, totalSessions - completedSessions);
      return {
        enrollmentId: enrollment.id,
        enrollmentStatus: enrollment.status,
        courseId: enrollment.courses.id,
        title: enrollment.courses.title,
        category: enrollment.courses.category,
        totalSessions,
        completedSessions,
        remainingSessions,
      };
    });

  const totalSessions = courses.reduce((sum, c) => sum + c.totalSessions, 0);
  const completedSessions = courses.reduce((sum, c) => sum + c.completedSessions, 0);
  const remainingSessions = Math.max(0, totalSessions - completedSessions);

  const totalAttendanceCount = attendanceRows.length;
  const presentAttendanceCount = attendanceRows.filter(
    (a) => a.status === "present"
  ).length;
  const attendancePercentage =
    totalAttendanceCount > 0
      ? Math.round((presentAttendanceCount / totalAttendanceCount) * 100)
      : 0;

  const assignments = assignmentsRes.data || [];
  const pendingTasksCount = assignments.filter(
    (a) => a.status !== "approved"
  ).length;

  return {
    summary: {
      totalSessions,
      completedSessions,
      remainingSessions,
      attendancePercentage,
      totalAttendanceCount,
      pendingTasksCount,
      submittedTodayReport: Boolean(todayReportRes.data),
    },
    courses,
    assignments: assignments.slice(0, 6),
    recentFeedback: feedbackRes.data || [],
    recentReports: recentReportsRes.data || [],
    announcements: announcementsRes.data || [],
  };
}
