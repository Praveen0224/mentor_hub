import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole } from "@/lib/auth/session";
import {
  listCoursesWithEnrollments,
  getStudentCoursesWithProgress,
} from "@/services/courseService";
import { validateCourseInput } from "@/lib/validations/course";

/**
 * GET /api/courses
 * Mentor receives all courses with enrollments & sessions.
 * Student receives only their enrolled courses with session calculations.
 */
export async function GET() {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    if (profile.role === "mentor") {
      const courses = await listCoursesWithEnrollments(supabase);
      return NextResponse.json({ courses }, { status: 200 });
    }
    const courses = await getStudentCoursesWithProgress(supabase, profile.id);
    return NextResponse.json({ courses }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load courses." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/courses
 * Mentor-only: create a new course.
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const validation = validateCourseInput(body, false);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { data: course, error } = await supabase
      .from("courses")
      .insert({ ...validation.data, created_by: profile.id })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ course }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create course." },
      { status: 500 }
    );
  }
}
