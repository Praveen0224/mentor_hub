export const TASK_CATEGORIES = [
  "UI/UX Design",
  "Web Development",
  "Python",
  "Project Development",
  "Other",
];

export const TASK_PRIORITIES = ["low", "medium", "high"];

export function validateCreateTaskInput(payload) {
  const errors = [];
  const title = typeof payload?.title === "string" ? payload.title.trim() : "";
  const category = payload?.category;
  const description =
    typeof payload?.description === "string" ? payload.description.trim() : "";
  const priority = payload?.priority || "medium";
  const dueDate = typeof payload?.due_date === "string" ? payload.due_date.trim() : "";
  const assignedDate =
    typeof payload?.assigned_date === "string" && payload.assigned_date.trim()
      ? payload.assigned_date.trim()
      : new Date().toISOString().slice(0, 10);

  const studentIds = Array.isArray(payload?.student_ids)
    ? payload.student_ids.filter((id) => typeof id === "string" && id)
    : [];

  const referenceLinks = Array.isArray(payload?.reference_links)
    ? payload.reference_links
        .map((l) => (typeof l === "string" ? l.trim() : ""))
        .filter(Boolean)
    : [];

  const referenceFiles = Array.isArray(payload?.reference_files)
    ? payload.reference_files.filter((f) => typeof f === "string" && f)
    : [];

  if (title.length < 2) errors.push("Task title must be at least 2 characters.");
  if (!TASK_CATEGORIES.includes(category)) errors.push("Invalid task category.");
  if (description.length < 3) errors.push("Task description is required.");
  if (!TASK_PRIORITIES.includes(priority)) errors.push("Invalid priority.");
  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    errors.push("Due date must be YYYY-MM-DD.");
  }
  if (studentIds.length === 0) {
    errors.push("Select at least one student to assign this task.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      task: {
        title,
        category,
        description,
        priority,
        assigned_date: assignedDate,
        due_date: dueDate || null,
        reference_links: referenceLinks,
        reference_files: referenceFiles,
      },
      student_ids: studentIds,
    },
  };
}

export function validateSubmissionInput(payload) {
  const errors = [];
  const explanation =
    typeof payload?.explanation === "string" ? payload.explanation.trim() : "";
  const figmaUrl =
    typeof payload?.figma_url === "string" ? payload.figma_url.trim() : "";
  const githubUrl =
    typeof payload?.github_url === "string" ? payload.github_url.trim() : "";
  const attachmentPaths = Array.isArray(payload?.attachment_paths)
    ? payload.attachment_paths.filter((p) => typeof p === "string" && p)
    : [];

  if (explanation.length < 3) {
    errors.push("Submission explanation is required.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      explanation,
      figma_url: figmaUrl || null,
      github_url: githubUrl || null,
      attachment_paths: attachmentPaths,
    },
  };
}

export function validateReviewInput(payload) {
  const errors = [];
  const decision = payload?.decision;
  const feedbackText =
    typeof payload?.feedback_text === "string" ? payload.feedback_text.trim() : "";

  if (!["approved", "revision_required", "comment"].includes(decision)) {
    errors.push("Decision must be approved, revision_required, or comment.");
  }
  if (feedbackText.length < 2) {
    errors.push("Feedback text is required.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      decision,
      feedback_text: feedbackText,
      task_submission_id:
        typeof payload?.task_submission_id === "string"
          ? payload.task_submission_id
          : null,
    },
  };
}
