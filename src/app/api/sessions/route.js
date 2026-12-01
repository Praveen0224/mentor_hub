import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole } from "@/lib/auth/session";
import { validateClassSessionInput } from "@/lib/validations/course";

/**
 * GET /api/sessions?courseId=<id>
 * Lists scheduled class sessions (RLS restricts students to enrolled courses).
 */
export async function GET(request) {
  const { supabase, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");

  let query = supabase
    .from("class_sessions")
    .select("*, courses(id, title)")
    .order("session_date", { ascending: false })
    .order("session_number", { ascending: false });

  if (courseId) {
    query = query.eq("course_id", courseId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ sessions: data || [] }, { status: 200 });
}

/**
 * POST /api/sessions
 * Mentor-only: schedule a class session for a course.
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const validation = validateClassSessionInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { data: session, error } = await supabase
      .from("class_sessions")
      .insert({ ...validation.data, created_by: profile.id })
      .select("*, courses(id, title)")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ session }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create class session." },
      { status: 500 }
    );
  }
}
