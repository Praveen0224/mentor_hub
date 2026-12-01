export const STORAGE_BUCKET = "mentorhub-files";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const ALLOWED_DOCUMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "text/plain",
  "application/zip",
  "application/x-zip-compressed",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];

/**
 * Validates file type and size before uploading to Supabase Storage.
 * @param {File} file
 * @param {"image" | "document"} mode
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateUploadFile(file, mode = "document") {
  if (!file || typeof file.size !== "number") {
    return { valid: false, error: "No valid file provided." };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: "File size must not exceed 10 MB." };
  }

  const allowed = mode === "image" ? ALLOWED_IMAGE_TYPES : ALLOWED_DOCUMENT_TYPES;
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported file type (${file.type || "unknown"}).`,
    };
  }

  return { valid: true };
}

/**
 * Sanitizes a filename and builds a scoped storage path.
 * Folders: student-photos | task-references | task-submissions | daily-reports
 */
export function buildStoragePath(folder, ownerId, originalName) {
  const safeName = (originalName || "file")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 100);
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${folder}/${ownerId}/${uniquePrefix}-${safeName}`;
}

/**
 * Generates a short-lived signed URL for a private file in Supabase Storage.
 */
export async function createSignedFileUrl(supabase, path, expiresInSeconds = 3600) {
  if (!path) return null;
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(path, expiresInSeconds);

  if (error) {
    return null;
  }
  return data?.signedUrl || null;
}
