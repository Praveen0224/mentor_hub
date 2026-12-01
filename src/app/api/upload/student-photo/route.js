import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import {
  STORAGE_BUCKET,
  buildStoragePath,
  createSignedFileUrl,
  validateUploadFile,
} from "@/lib/supabase/storage";

/**
 * POST /api/upload/student-photo
 * Uploads a profile photo to the private mentorhub-files bucket.
 * Students can upload only for themselves; mentors can upload for any student.
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const requestedStudentId = formData.get("studentId");

    const targetStudentId =
      profile.role === "mentor" && typeof requestedStudentId === "string" && requestedStudentId
        ? requestedStudentId
        : profile.id;

    if (profile.role !== "mentor" && targetStudentId !== profile.id) {
      return NextResponse.json(
        { error: "Forbidden: you can only upload your own profile photo." },
        { status: 403 }
      );
    }

    const check = validateUploadFile(file, "image");
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const storagePath = buildStoragePath("student-photos", targetStudentId, file.name);
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: uploadError.message || "Failed to upload photo." },
        { status: 400 }
      );
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ photo_path: storagePath })
      .eq("id", targetStudentId);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message || "Photo uploaded but profile update failed." },
        { status: 400 }
      );
    }

    const photoUrl = await createSignedFileUrl(supabase, storagePath);
    return NextResponse.json({ photoPath: storagePath, photoUrl }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to process photo upload." },
      { status: 500 }
    );
  }
}
