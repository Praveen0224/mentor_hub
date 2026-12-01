import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createSignedFileUrl } from "@/lib/supabase/storage";
import { validateStudentSelfUpdateInput } from "@/lib/validations/student";

/**
 * GET /api/profile
 * Returns the authenticated user's own profile and signed photo URL.
 */
export async function GET() {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const photoUrl = await createSignedFileUrl(supabase, profile.photo_path);
  return NextResponse.json({ profile: { ...profile, photoUrl } }, { status: 200 });
}

/**
 * PATCH /api/profile
 * Allows a user to update only permitted personal fields (never role, status, email, or student_code).
 */
export async function PATCH(request) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const validation = validateStudentSelfUpdateInput(body);

    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabase
      .from("profiles")
      .update(validation.data)
      .eq("id", profile.id)
      .select("*")
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { error: error?.message || "Failed to update profile." },
        { status: 400 }
      );
    }

    const photoUrl = await createSignedFileUrl(supabase, updated.photo_path);
    return NextResponse.json({ profile: { ...updated, photoUrl } }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
    );
  }
}
