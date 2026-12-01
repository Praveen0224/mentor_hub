import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { validateSubmissionInput } from "@/lib/validations/task";
import { queueAndSyncEntity } from "@/lib/utils/sheetsSync";

/**
 * POST /api/tasks/assignments/[id]/submit
 * Student-only: submits completed or revised work for their own assignment.
 */
export async function POST(request, { params }) {
  const { supabase, profile, errorResponse } = await requireApiRole("student");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const validation = validateSubmissionInput(body);

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { data: assignment, error: assignErr } = await supabase
      .from("task_assignments")
      .select("id, student_id, status")
      .eq("id", id)
      .eq("student_id", profile.id)
      .single();

    if (assignErr || !assignment) {
      return NextResponse.json(
        { error: "Task assignment not found." },
        { status: 404 }
      );
    }

    const { data: existingSubs } = await supabase
      .from("task_submissions")
      .select("attempt_number")
      .eq("task_assignment_id", assignment.id)
      .order("attempt_number", { ascending: false })
      .limit(1);

    const nextAttempt =
      existingSubs && existingSubs.length > 0
        ? existingSubs[0].attempt_number + 1
        : 1;

    const { data: submission, error: subError } = await supabase
      .from("task_submissions")
      .insert({
        task_assignment_id: assignment.id,
        student_id: profile.id,
        attempt_number: nextAttempt,
        ...validation.data,
      })
      .select("*")
      .single();

    if (subError) {
      return NextResponse.json({ error: subError.message }, { status: 400 });
    }

    await supabase
      .from("task_assignments")
      .update({ status: "submitted" })
      .eq("id", assignment.id)
      .eq("student_id", profile.id);

    await queueAndSyncEntity("task_submission", submission.id, "upsert", submission);

    return NextResponse.json({ submission }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit task." },
      { status: 500 }
    );
  }
}
