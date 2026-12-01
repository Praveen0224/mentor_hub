import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { validateReviewInput } from "@/lib/validations/task";

/**
 * POST /api/tasks/assignments/[id]/review
 * Mentor-only: records feedback and approves or requests revisions.
 */
export async function POST(request, { params }) {
  const { supabase, profile, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json();
    const validation = validateReviewInput(body);

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { decision, feedback_text, task_submission_id } = validation.data;

    const { data: feedback, error: fbError } = await supabase
      .from("task_feedback")
      .insert({
        task_assignment_id: id,
        task_submission_id,
        mentor_id: profile.id,
        decision,
        feedback_text,
      })
      .select("*")
      .single();

    if (fbError) {
      return NextResponse.json({ error: fbError.message }, { status: 400 });
    }

    if (decision === "approved" || decision === "revision_required") {
      await supabase
        .from("task_assignments")
        .update({ status: decision })
        .eq("id", id);
    }

    return NextResponse.json({ feedback }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit review." },
      { status: 500 }
    );
  }
}
