import { createSignedFileUrl } from "@/lib/supabase/storage";

async function signPathList(supabase, paths) {
  if (!Array.isArray(paths) || paths.length === 0) return [];
  const signed = await Promise.all(
    paths.map(async (p) => ({
      path: p,
      name: p.split("/").pop() || "file",
      url: await createSignedFileUrl(supabase, p),
    }))
  );
  return signed;
}

/**
 * Mentor view: lists all task assignments with task details, student info, submissions, and feedback.
 */
export async function listMentorTaskAssignments(supabase) {
  const { data, error } = await supabase
    .from("task_assignments")
    .select(
      `
      id, status, assigned_at, updated_at, student_id, task_id,
      profiles!task_assignments_student_id_fkey(id, full_name, student_code, email),
      tasks(id, title, category, description, priority, assigned_date, due_date, reference_links, reference_files),
      task_submissions(id, attempt_number, explanation, figma_url, github_url, attachment_paths, submitted_at),
      task_feedback(id, decision, feedback_text, created_at)
      `
    )
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const enriched = await Promise.all(
    (data || []).map(async (item) => {
      const refFiles = await signPathList(supabase, item.tasks?.reference_files);
      const submissions = await Promise.all(
        (item.task_submissions || [])
          .sort((a, b) => b.attempt_number - a.attempt_number)
          .map(async (sub) => ({
            ...sub,
            attachments: await signPathList(supabase, sub.attachment_paths),
          }))
      );
      const feedback = (item.task_feedback || []).sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
      return {
        ...item,
        tasks: item.tasks ? { ...item.tasks, signedReferenceFiles: refFiles } : null,
        task_submissions: submissions,
        task_feedback: feedback,
      };
    })
  );

  return enriched;
}

/**
 * Student view: strictly lists only the authenticated student's own task assignments.
 */
export async function listStudentTaskAssignments(supabase, studentId) {
  const { data, error } = await supabase
    .from("task_assignments")
    .select(
      `
      id, status, assigned_at, updated_at, student_id, task_id,
      tasks(id, title, category, description, priority, assigned_date, due_date, reference_links, reference_files),
      task_submissions(id, attempt_number, explanation, figma_url, github_url, attachment_paths, submitted_at),
      task_feedback(id, decision, feedback_text, created_at)
      `
    )
    .eq("student_id", studentId)
    .order("assigned_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const enriched = await Promise.all(
    (data || []).map(async (item) => {
      const refFiles = await signPathList(supabase, item.tasks?.reference_files);
      const submissions = await Promise.all(
        (item.task_submissions || [])
          .sort((a, b) => b.attempt_number - a.attempt_number)
          .map(async (sub) => ({
            ...sub,
            attachments: await signPathList(supabase, sub.attachment_paths),
          }))
      );
      const feedback = (item.task_feedback || []).sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
      return {
        ...item,
        tasks: item.tasks ? { ...item.tasks, signedReferenceFiles: refFiles } : null,
        task_submissions: submissions,
        task_feedback: feedback,
      };
    })
  );

  return enriched;
}
