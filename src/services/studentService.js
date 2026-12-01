import { createSignedFileUrl } from "@/lib/supabase/storage";

/**
 * Lists students with search, status filtering, and pagination.
 */
export async function listStudents(
  supabase,
  { search = "", status = "all", page = 1, pageSize = 10 } = {}
) {
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 10));
  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;

  let query = supabase
    .from("profiles")
    .select(
      "id, full_name, email, phone_number, qualification, college_name, department, photo_path, student_code, joining_date, status, created_at",
      { count: "exact" }
    )
    .eq("role", "student")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (status === "active" || status === "inactive") {
    query = query.eq("status", status);
  }

  const trimmed = search.trim();
  if (trimmed) {
    const escaped = trimmed.replace(/[%_]/g, "");
    query = query.or(
      `full_name.ilike.%${escaped}%,email.ilike.%${escaped}%,student_code.ilike.%${escaped}%,college_name.ilike.%${escaped}%`
    );
  }

  const { data, error, count } = await query;
  if (error) {
    throw new Error(error.message);
  }

  return {
    students: data || [],
    total: count || 0,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil((count || 0) / safePageSize)),
  };
}

/**
 * Fetches full student profile + enrolled courses, attendance %, task progress, and recent daily reports.
 */
export async function getStudentDetail(supabase, studentId) {
  const { data: student, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", studentId)
    .eq("role", "student")
    .single();

  if (error || !student) {
    return null;
  }

  const [photoUrl, enrollmentsRes, attendanceRes, assignmentsRes, reportsRes] =
    await Promise.all([
      createSignedFileUrl(supabase, student.photo_path),
      supabase
        .from("enrollments")
        .select(
          "id, status, enrolled_at, course_id, courses(id, title, category, total_sessions, status)"
        )
        .eq("student_id", studentId)
        .order("enrolled_at", { ascending: false }),
      supabase
        .from("attendance")
        .select("id, course_id, status, marked_at")
        .eq("student_id", studentId),
      supabase
        .from("task_assignments")
        .select("id, status, assigned_at, tasks(id, title, category, due_date)")
        .eq("student_id", studentId)
        .order("assigned_at", { ascending: false }),
      supabase
        .from("daily_reports")
        .select("id, report_date, hours_spent, learning_summary")
        .eq("student_id", studentId)
        .order("report_date", { ascending: false })
        .limit(5),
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
    .map((e) => {
      const total = e.courses.total_sessions || 0;
      const completed = presentByCourse[e.course_id] || 0;
      return {
        enrollmentId: e.id,
        enrollmentStatus: e.status,
        courseId: e.courses.id,
        title: e.courses.title,
        category: e.courses.category,
        totalSessions: total,
        completedSessions: completed,
        remainingSessions: Math.max(0, total - completed),
      };
    });

  const totalAttendance = attendanceRows.length;
  const presentAttendance = attendanceRows.filter((a) => a.status === "present").length;
  const attendanceRate =
    totalAttendance > 0 ? Math.round((presentAttendance / totalAttendance) * 100) : 0;

  const assignments = assignmentsRes.data || [];
  const approvedTasks = assignments.filter((a) => a.status === "approved").length;
  const taskCompletionRate =
    assignments.length > 0 ? Math.round((approvedTasks / assignments.length) * 100) : 0;

  return {
    student: { ...student, photoUrl },
    courses,
    stats: {
      attendanceRate,
      presentAttendance,
      totalAttendance,
      totalTasks: assignments.length,
      approvedTasks,
      taskCompletionRate,
    },
    assignments: assignments.slice(0, 6),
    recentReports: reportsRes.data || [],
  };
}
