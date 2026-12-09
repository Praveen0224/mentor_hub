import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { gradeTestSubmission } from "@/lib/validations/test";

/**
 * POST /api/tests/[id]/submit
 * Student-only: submits answers for a published test, grades on the server,
 * stores the attempt, and returns score + question-by-question breakdown.
 */
export async function POST(request, { params }) {
  const { supabase, profile, errorResponse } = await requireApiRole("student");
  if (errorResponse) return errorResponse;

  const { id } = await params;

  try {
    const body = await request.json();
    const answers =
      body?.answers && typeof body.answers === "object" ? body.answers : {};
    const timeTakenSeconds = Math.max(
      0,
      Math.round(Number(body?.time_taken_seconds || 0))
    );

    const { data: test, error: testError } = await supabase
      .from("tests")
      .select("*")
      .eq("id", id)
      .eq("status", "published")
      .single();

    if (testError || !test) {
      return NextResponse.json(
        { error: "Published test not found." },
        { status: 404 }
      );
    }

    if (!test.allow_retake) {
      const { count } = await supabase
        .from("test_attempts")
        .select("id", { count: "exact", head: true })
        .eq("test_id", test.id)
        .eq("student_id", profile.id);

      if ((count || 0) > 0) {
        return NextResponse.json(
          { error: "You have already completed this test." },
          { status: 409 }
        );
      }
    }

    const graded = gradeTestSubmission(
      test.questions || [],
      answers,
      test.passing_percentage
    );

    const { data: attempt, error: attemptError } = await supabase
      .from("test_attempts")
      .insert({
        test_id: test.id,
        student_id: profile.id,
        answers,
        score: graded.score,
        max_score: graded.maxScore,
        percentage: graded.percentage,
        passed: graded.passed,
        time_taken_seconds: timeTakenSeconds,
      })
      .select("*")
      .single();

    if (attemptError) {
      return NextResponse.json({ error: attemptError.message }, { status: 400 });
    }

    return NextResponse.json(
      {
        attempt,
        breakdown: graded.breakdown,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit test." },
      { status: 500 }
    );
  }
}
