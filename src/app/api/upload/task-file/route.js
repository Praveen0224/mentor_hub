import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import {
  STORAGE_BUCKET,
  buildStoragePath,
  createSignedFileUrl,
  validateUploadFile,
} from "@/lib/supabase/storage";

/**
 * POST /api/upload/task-file
 * Uploads a task reference file (mentor only) or a student task submission file.
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = formData.get("kind"); // "reference" | "submission"

    if (kind === "reference" && profile.role !== "mentor") {
      return NextResponse.json(
        { error: "Only the mentor can upload task reference files." },
        { status: 403 }
      );
    }

    const check = validateUploadFile(file, "document");
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const folder = kind === "reference" ? "task-references" : "task-submissions";
    const owner = kind === "reference" ? "mentor" : profile.id;
    const storagePath = buildStoragePath(folder, owner, file.name);
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: uploadError.message || "Upload failed." },
        { status: 400 }
      );
    }

    const signedUrl = await createSignedFileUrl(supabase, storagePath);
    return NextResponse.json({ path: storagePath, signedUrl }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to upload file." },
      { status: 500 }
    );
  }
}
