import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { queueAndSyncEntity } from "@/lib/utils/sheetsSync";

/**
 * POST /api/enrollments
 * Mentor-only: enroll one or multiple students in a course.
 */
export async function POST(request) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const courseId = typeof body?.course_id === "string" ? body.course_id : "";
    const studentIds = Array.isArray(body?.student_ids)
      ? body.student_ids.filter((id) => typeof id === "string" && id)
      : body?.student_id
        ? [body.student_id]
        : [];

    if (!courseId || studentIds.length === 0) {
      return NextResponse.json(
        { error: "Course and at least one student are required." },
        { status: 400 }
      );
    }

    const rows = studentIds.map((student_id) => ({
      course_id: courseId,
      student_id,
      status: "active",
    }));

    const { data, error } = await supabase
      .from("enrollments")
      .upsert(rows, { onConflict: "student_id,course_id" })
      .select("*, profiles(full_name), courses(title)");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await Promise.all(
      (data || []).map((enr) =>
        queueAndSyncEntity("enrollment", enr.id, "upsert", {
          ...enr,
          student_name: enr.profiles?.full_name || "",
          course_title: enr.courses?.title || "",
        })
      )
    );

    return NextResponse.json({ enrollments: data || [] }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to enroll student(s)." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/enrollments?id=<enrollmentId>
 * Mentor-only: removes an enrollment record.
 */
export async function DELETE(request) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Enrollment ID is required." }, { status: 400 });
  }

  const { error } = await supabase.from("enrollments").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
