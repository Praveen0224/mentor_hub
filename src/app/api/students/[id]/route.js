import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { getStudentDetail } from "@/services/studentService";
import { validateMentorUpdateStudentInput } from "@/lib/validations/student";
import { queueAndSyncEntity } from "@/lib/utils/sheetsSync";

/**
 * GET /api/students/[id]
 * Mentor-only: returns student profile, enrolled courses, attendance, and progress.
 */
export async function GET(_request, { params }) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const detail = await getStudentDetail(supabase, id);

  if (!detail) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  return NextResponse.json(detail, { status: 200 });
}

/**
 * PATCH /api/students/[id]
 * Mentor-only: updates student profile fields or active/inactive status.
 */
export async function PATCH(request, { params }) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const validation = validateMentorUpdateStudentInput(body);

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabase
      .from("profiles")
      .update(validation.data)
      .eq("id", id)
      .eq("role", "student")
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: error?.message || "Student not found." },
        { status: 404 }
      );
    }

    await queueAndSyncEntity("student", updated.id, "upsert", updated);

    return NextResponse.json({ student: updated }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to update student." },
      { status: 500 }
    );
  }
}
