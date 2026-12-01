import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { listStudents } from "@/services/studentService";
import { validateCreateStudentInput } from "@/lib/validations/student";
import { queueAndSyncEntity } from "@/lib/utils/sheetsSync";

/**
 * GET /api/students
 * Mentor-only: list, search, filter, and paginate students.
 */
export async function GET(request) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "all";
    const page = searchParams.get("page") || "1";
    const pageSize = searchParams.get("pageSize") || "10";

    const result = await listStudents(supabase, {
      search,
      status,
      page,
      pageSize,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load students." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/students
 * Mentor-only: provisions a new student account in Supabase Auth and inserts their profile.
 */
export async function POST(request) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const validation = validateCreateStudentInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const input = validation.data;
    const admin = createSupabaseAdminClient();

    const { data: authData, error: authError } =
      await admin.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: {
          full_name: input.full_name,
          role: "student",
        },
      });

    if (authError || !authData?.user) {
      return NextResponse.json(
        { error: authError?.message || "Failed to create student auth account." },
        { status: 400 }
      );
    }

    const newUserId = authData.user.id;
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .insert({
        id: newUserId,
        role: "student",
        full_name: input.full_name,
        email: input.email,
        phone_number: input.phone_number,
        qualification: input.qualification,
        college_name: input.college_name,
        department: input.department,
        student_code: input.student_code,
        joining_date: input.joining_date,
        status: "active",
      })
      .select("*")
      .single();

    if (profileError) {
      await admin.auth.admin.deleteUser(newUserId);
      return NextResponse.json(
        { error: profileError.message || "Failed to save student profile." },
        { status: 400 }
      );
    }

    await queueAndSyncEntity("student", profile.id, "upsert", profile);

    return NextResponse.json({ student: profile }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create student." },
      { status: 500 }
    );
  }
}
