import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import {
  STORAGE_BUCKET,
  validateUploadFile,
  buildStoragePath,
  createSignedFileUrl,
} from "@/lib/supabase/storage";

/**
 * POST /api/upload/report-attachment
 * Student-only: upload an optional file attachment for a daily report.
 * Returns { path, signedUrl }
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiRole("student");
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file.size !== "number") {
      return NextResponse.json(
        { error: "No file provided." },
        { status: 400 }
      );
    }

    const validation = validateUploadFile(file, "document");
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const storagePath = buildStoragePath(
      "daily-reports",
      profile.id,
      file.name
    );

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: uploadError.message || "Upload failed." },
        { status: 500 }
      );
    }

    const signedUrl = await createSignedFileUrl(supabase, storagePath);

    return NextResponse.json({ path: storagePath, signedUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Report attachment upload failed." },
      { status: 500 }
    );
  }
}
