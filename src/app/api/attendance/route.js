import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole } from "@/lib/auth/session";
import { queueAndSyncEntity } from "@/lib/utils/sheetsSync";

/**
 * GET /api/attendance
 * Mentor: filter attendance by courseId, studentId, sessionId, date.
 * Student: strictly returns own attendance records only.
 */
export async function GET(request) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");
  const studentId = searchParams.get("studentId");
  const sessionId = searchParams.get("sessionId");
  const date = searchParams.get("date");

  let query = supabase
    .from("attendance")
    .select(
      "id, status, notes, marked_at, class_session_id, course_id, student_id, class_sessions!inner(id, session_number, title, session_date), courses(id, title), profiles!attendance_student_id_fkey(id, full_name, student_code)"
    )
    .order("marked_at", { ascending: false });

  if (profile.role === "student") {
    query = query.eq("student_id", profile.id);
  } else if (studentId) {
    query = query.eq("student_id", studentId);
  }

  if (courseId) query = query.eq("course_id", courseId);
  if (sessionId) query = query.eq("class_session_id", sessionId);
  if (date) query = query.eq("class_sessions.session_date", date);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const records = data || [];
  const presentCount = records.filter((r) => r.status === "present").length;
  const percentage =
    records.length > 0 ? Math.round((presentCount / records.length) * 100) : 0;

  return NextResponse.json(
    {
      records,
      stats: {
        total: records.length,
        present: presentCount,
        absent: records.length - presentCount,
        percentage,
      },
    },
    { status: 200 }
  );
}

/**
 * POST /api/attendance
 * Mentor-only: mark or update attendance for a scheduled class session.
 * Prevents duplicate records per (class_session_id, student_id) via upsert.
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const classSessionId =
      typeof body?.class_session_id === "string" ? body.class_session_id : "";
    const records = Array.isArray(body?.records) ? body.records : [];

    if (!classSessionId || records.length === 0) {
      return NextResponse.json(
        { error: "Scheduled class session and attendance records are required." },
        { status: 400 }
      );
    }

    const { data: session, error: sessionError } = await supabase
      .from("class_sessions")
      .select("id, course_id")
      .eq("id", classSessionId)
      .single();

    if (sessionError || !session) {
      return NextResponse.json(
        { error: "Scheduled class session not found." },
        { status: 404 }
      );
    }

    const rowsToUpsert = [];
    for (const item of records) {
      if (!item?.student_id || !["present", "absent"].includes(item.status)) {
        return NextResponse.json(
          { error: "Each record must include student_id and status ('present' or 'absent')." },
          { status: 400 }
        );
      }
      rowsToUpsert.push({
        class_session_id: session.id,
        course_id: session.course_id,
        student_id: item.student_id,
        status: item.status,
        notes: typeof item.notes === "string" ? item.notes.trim() || null : null,
        marked_by: profile.id,
        marked_at: new Date().toISOString(),
      });
    }

    const { data, error } = await supabase
      .from("attendance")
      .upsert(rowsToUpsert, { onConflict: "class_session_id,student_id" })
      .select("*, profiles!attendance_student_id_fkey(full_name)");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await Promise.all(
      (data || []).map((att) =>
        queueAndSyncEntity("attendance", att.id, "upsert", {
          ...att,
          student_name: att.profiles?.full_name || "",
        })
      )
    );

    return NextResponse.json({ records: data || [] }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save attendance." },
      { status: 500 }
    );
  }
}
