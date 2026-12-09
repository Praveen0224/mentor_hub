import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole } from "@/lib/auth/session";
import {
  validateTestInput,
  sanitizeTestForStudent,
} from "@/lib/validations/test";

/**
 * GET /api/tests
 * Mentor: returns all tests and all student attempts.
 * Student: returns published tests (without correct answers) + own attempts.
 */
export async function GET() {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    if (profile.role === "mentor") {
      const [testsRes, attemptsRes] = await Promise.all([
        supabase
          .from("tests")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("test_attempts")
          .select(
            "id, test_id, student_id, score, max_score, percentage, passed, time_taken_seconds, submitted_at, profiles!test_attempts_student_id_fkey(id, full_name, student_code)"
          )
          .order("submitted_at", { ascending: false })
          .limit(100),
      ]);

      if (testsRes.error) {
        return NextResponse.json({ error: testsRes.error.message }, { status: 400 });
      }

      return NextResponse.json(
        {
          tests: testsRes.data || [],
          attempts: attemptsRes.data || [],
        },
        { status: 200 }
      );
    }

    const [testsRes, attemptsRes] = await Promise.all([
      supabase
        .from("tests")
        .select("*")
        .eq("status", "published")
        .order("created_at", { ascending: false }),
      supabase
        .from("test_attempts")
        .select("*")
        .eq("student_id", profile.id)
        .order("submitted_at", { ascending: false }),
    ]);

    if (testsRes.error) {
      return NextResponse.json({ error: testsRes.error.message }, { status: 400 });
    }

    const sanitizedTests = (testsRes.data || []).map(sanitizeTestForStudent);

    return NextResponse.json(
      {
        tests: sanitizedTests,
        attempts: attemptsRes.data || [],
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load tests." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tests
 * Mentor-only: create a new quiz/test.
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const validation = validateTestInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { data: test, error } = await supabase
      .from("tests")
      .insert({ ...validation.data, created_by: profile.id })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ test }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create test." },
      { status: 500 }
    );
  }
}
