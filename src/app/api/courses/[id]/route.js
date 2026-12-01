import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { validateCourseInput } from "@/lib/validations/course";

/**
 * PATCH /api/courses/[id]
 * Mentor-only: edit or archive a course.
 */
export async function PATCH(request, { params }) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const validation = validateCourseInput(body, true);

    if (!validation.valid || Object.keys(validation.data).length === 0) {
      return NextResponse.json(
        { error: validation.errors.join(" ") || "No valid fields to update." },
        { status: 400 }
      );
    }

    const { data: course, error } = await supabase
      .from("courses")
      .update(validation.data)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !course) {
      return NextResponse.json(
        { error: error?.message || "Course not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ course }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to update course." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/courses/[id]
 * Mentor-only: safely deletes a course only if it has no enrollments or class sessions.
 */
export async function DELETE(_request, { params }) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  const { id } = await params;

  const [{ count: enrollmentCount }, { count: sessionCount }] = await Promise.all([
    supabase
      .from("enrollments")
      .select("id", { count: "exact", head: true })
      .eq("course_id", id),
    supabase
      .from("class_sessions")
      .select("id", { count: "exact", head: true })
      .eq("course_id", id),
  ]);

  if ((enrollmentCount || 0) > 0 || (sessionCount || 0) > 0) {
    return NextResponse.json(
      {
        error:
          "Course has existing enrollments or class sessions. Archive it instead of deleting.",
      },
      { status: 409 }
    );
  }

  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
