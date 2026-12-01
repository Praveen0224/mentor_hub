import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";

/**
 * PATCH /api/tasks/assignments/[id]/status
 * Students can only transition their own assignment to 'in_progress'.
 * Students can never approve their own tasks.
 */
export async function PATCH(request, { params }) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const status = body?.status;

    if (profile.role === "student" && status !== "in_progress") {
      return NextResponse.json(
        { error: "Students can only mark a task as In Progress." },
        { status: 403 }
      );
    }

    if (
      !["assigned", "in_progress", "submitted", "revision_required", "approved"].includes(
        status
      )
    ) {
      return NextResponse.json({ error: "Invalid task status." }, { status: 400 });
    }

    let query = supabase
      .from("task_assignments")
      .update({ status })
      .eq("id", id);

    if (profile.role === "student") {
      query = query.eq("student_id", profile.id);
    }

    const { data, error } = await query.select("*").single();
    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Task assignment not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ assignment: data }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to update task status." },
      { status: 500 }
    );
  }
}
