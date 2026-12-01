/**
 * Server-side Weekly Summary calculations from real Supabase PostgreSQL records.
 */

export function getWeekBounds(referenceDate = new Date()) {
  const date = new Date(referenceDate);
  const utcDay = date.getUTCDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = utcDay === 0 ? -6 : 1 - utcDay;

  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() + diffToMonday);
  monday.setUTCHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  sunday.setUTCHours(23, 59, 59, 999);

  return {
    weekStart: monday.toISOString().slice(0, 10),
    weekEnd: sunday.toISOString().slice(0, 10),
    weekStartIso: monday.toISOString(),
    weekEndIso: sunday.toISOString(),
  };
}

function countWeekdaysInRange(startDateStr, endDateStr) {
  const start = new Date(`${startDateStr}T00:00:00Z`);
  const end = new Date(`${endDateStr}T00:00:00Z`);
  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getUTCDay();
    if (day >= 1 && day <= 5) count += 1;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
}

/**
 * Calculates weekly summary metrics from actual database tables.
 */
export async function calculateWeeklySummary(supabase, weekStart, weekEnd) {
  const weekStartIso = `${weekStart}T00:00:00.000Z`;
  const weekEndIso = `${weekEnd}T23:59:59.999Z`;

  const [
    studentsRes,
    sessionsRes,
    reportsRes,
    assignmentsRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, student_code, email")
      .eq("role", "student")
      .eq("status", "active")
      .order("full_name", { ascending: true }),
    supabase
      .from("class_sessions")
      .select("id, session_date, title")
      .gte("session_date", weekStart)
      .lte("session_date", weekEnd),
    supabase
      .from("daily_reports")
      .select("id, student_id, report_date, hours_spent")
      .gte("report_date", weekStart)
      .lte("report_date", weekEnd),
    supabase
      .from("task_assignments")
      .select(
        "id, student_id, status, updated_at, tasks(id, title, due_date, priority)"
      ),
  ]);

  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (sessionsRes.error) throw new Error(sessionsRes.error.message);
  if (reportsRes.error) throw new Error(reportsRes.error.message);
  if (assignmentsRes.error) throw new Error(assignmentsRes.error.message);

  const activeStudents = studentsRes.data || [];
  const sessions = sessionsRes.data || [];
  const reports = reportsRes.data || [];
  const allAssignments = assignmentsRes.data || [];

  const sessionIds = sessions.map((s) => s.id);
  let attendanceRecords = [];
  if (sessionIds.length > 0) {
    const { data, error } = await supabase
      .from("attendance")
      .select("id, student_id, status, class_session_id")
      .in("class_session_id", sessionIds);
    if (error) throw new Error(error.message);
    attendanceRecords = data || [];
  }

  const presentCount = attendanceRecords.filter((a) => a.status === "present").length;
  const absentCount = attendanceRecords.filter((a) => a.status === "absent").length;
  const totalAttendanceMarked = attendanceRecords.length;
  const attendanceRate =
    totalAttendanceMarked > 0
      ? Math.round((presentCount / totalAttendanceMarked) * 100)
      : 0;

  const expectedWorkdays = countWeekdaysInRange(weekStart, weekEnd);

  // Tasks metrics
  const completedInWeek = allAssignments.filter(
    (a) =>
      a.status === "approved" &&
      a.updated_at >= weekStartIso &&
      a.updated_at <= weekEndIso
  ).length;

  const pendingStatuses = new Set([
    "assigned",
    "in_progress",
    "submitted",
    "revision_required",
  ]);
  const pendingTasksCount = allAssignments.filter((a) =>
    pendingStatuses.has(a.status)
  ).length;

  const overdueTasksList = allAssignments.filter(
    (a) =>
      pendingStatuses.has(a.status) &&
      a.tasks?.due_date &&
      a.tasks.due_date < weekEnd
  );

  // Per-student weekly activity
  const studentActivity = activeStudents.map((student) => {
    const sAtt = attendanceRecords.filter((a) => a.student_id === student.id);
    const sPresent = sAtt.filter((a) => a.status === "present").length;
    const sAttRate =
      sAtt.length > 0 ? Math.round((sPresent / sAtt.length) * 100) : null;

    const sReports = reports.filter((r) => r.student_id === student.id);
    const sHours = sReports.reduce(
      (sum, r) => sum + Number(r.hours_spent || 0),
      0
    );

    const sCompletedTasks = allAssignments.filter(
      (a) =>
        a.student_id === student.id &&
        a.status === "approved" &&
        a.updated_at >= weekStartIso &&
        a.updated_at <= weekEndIso
    ).length;

    const sOverdueTasks = overdueTasksList.filter(
      (a) => a.student_id === student.id
    ).length;

    const sRevisionTasks = allAssignments.filter(
      (a) => a.student_id === student.id && a.status === "revision_required"
    ).length;

    const attentionReasons = [];
    if (sReports.length === 0) {
      attentionReasons.push("No daily reports submitted this week");
    } else if (sReports.length < expectedWorkdays) {
      attentionReasons.push(
        `Submitted ${sReports.length}/${expectedWorkdays} weekday reports`
      );
    }
    if (sAttRate !== null && sAttRate < 75) {
      attentionReasons.push(`Low attendance (${sAttRate}%)`);
    }
    if (sOverdueTasks > 0) {
      attentionReasons.push(`${sOverdueTasks} overdue task(s)`);
    }
    if (sRevisionTasks > 0) {
      attentionReasons.push(`${sRevisionTasks} task(s) requiring revision`);
    }

    return {
      student_id: student.id,
      full_name: student.full_name,
      student_code: student.student_code,
      attendance_present: sPresent,
      attendance_total: sAtt.length,
      attendance_rate: sAttRate,
      reports_submitted: sReports.length,
      hours_logged: Math.round(sHours * 10) / 10,
      tasks_completed: sCompletedTasks,
      overdue_tasks: sOverdueTasks,
      attention_reasons: attentionReasons,
    };
  });

  const missingDailyReports = studentActivity
    .filter((s) => s.reports_submitted < expectedWorkdays)
    .map((s) => ({
      student_id: s.student_id,
      full_name: s.full_name,
      student_code: s.student_code,
      submitted: s.reports_submitted,
      expected: expectedWorkdays,
    }));

  const studentsRequiringAttention = studentActivity
    .filter((s) => s.attention_reasons.length > 0)
    .map((s) => ({
      student_id: s.student_id,
      full_name: s.full_name,
      student_code: s.student_code,
      reasons: s.attention_reasons,
    }));

  return {
    total_active_students: activeStudents.length,
    attendance_overview: {
      sessions_held: sessions.length,
      total_marked: totalAttendanceMarked,
      present: presentCount,
      absent: absentCount,
      attendance_rate: attendanceRate,
    },
    reports_submitted: reports.length,
    expected_weekday_reports_per_student: expectedWorkdays,
    missing_daily_reports: missingDailyReports,
    tasks_completed: completedInWeek,
    pending_tasks: pendingTasksCount,
    overdue_tasks: overdueTasksList.length,
    students_requiring_attention: studentsRequiringAttention,
    weekly_student_activity: studentActivity,
  };
}

/**
 * Generates and persists (upserts) the weekly summary in weekly_summaries.
 */
export async function generateAndSaveWeeklySummary(
  supabase,
  { weekStart, weekEnd } = {}
) {
  const bounds =
    weekStart && weekEnd ? { weekStart, weekEnd } : getWeekBounds(new Date());

  const summaryData = await calculateWeeklySummary(
    supabase,
    bounds.weekStart,
    bounds.weekEnd
  );

  const { data, error } = await supabase
    .from("weekly_summaries")
    .upsert(
      {
        week_start: bounds.weekStart,
        week_end: bounds.weekEnd,
        summary_data: summaryData,
        generated_at: new Date().toISOString(),
      },
      { onConflict: "week_start,week_end" }
    )
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function getLatestWeeklySummary(supabase) {
  const { data, error } = await supabase
    .from("weekly_summaries")
    .select("*")
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return null;
  return data;
}

export async function listWeeklySummaries(supabase, limit = 12) {
  const { data, error } = await supabase
    .from("weekly_summaries")
    .select("*")
    .order("week_start", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data || [];
}
