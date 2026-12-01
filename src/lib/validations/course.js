export const COURSE_CATEGORIES = [
  "UI/UX Design",
  "Web Development",
  "Python Programming",
  "Full Stack Development",
  "Project Development",
  "Other Technical Courses",
];

export function validateCourseInput(payload, isUpdate = false) {
  const errors = [];
  const data = {};

  if (!isUpdate || payload?.title !== undefined) {
    const title = typeof payload?.title === "string" ? payload.title.trim() : "";
    if (title.length < 2) errors.push("Course title must be at least 2 characters.");
    else data.title = title;
  }

  if (!isUpdate || payload?.category !== undefined) {
    const category = payload?.category;
    if (!COURSE_CATEGORIES.includes(category)) {
      errors.push("Invalid course category.");
    } else {
      data.category = category;
    }
  }

  if (payload?.description !== undefined) {
    data.description = String(payload.description).trim() || null;
  }

  if (!isUpdate || payload?.total_sessions !== undefined) {
    const total = Number(payload?.total_sessions);
    if (!Number.isInteger(total) || total <= 0) {
      errors.push("Total sessions must be a positive whole number.");
    } else {
      data.total_sessions = total;
    }
  }

  if (payload?.start_date !== undefined) {
    const sd = String(payload.start_date).trim();
    if (sd && !/^\d{4}-\d{2}-\d{2}$/.test(sd)) {
      errors.push("Start date must be YYYY-MM-DD.");
    } else {
      data.start_date = sd || null;
    }
  }

  if (payload?.end_date !== undefined) {
    const ed = String(payload.end_date).trim();
    if (ed && !/^\d{4}-\d{2}-\d{2}$/.test(ed)) {
      errors.push("End date must be YYYY-MM-DD.");
    } else {
      data.end_date = ed || null;
    }
  }

  if (payload?.status !== undefined) {
    if (!["active", "archived"].includes(payload.status)) {
      errors.push("Status must be 'active' or 'archived'.");
    } else {
      data.status = payload.status;
    }
  }

  return { valid: errors.length === 0, errors, data };
}

export function validateClassSessionInput(payload) {
  const errors = [];
  const courseId = typeof payload?.course_id === "string" ? payload.course_id.trim() : "";
  const sessionNumber = Number(payload?.session_number);
  const title = typeof payload?.title === "string" ? payload.title.trim() : "";
  const sessionDate = typeof payload?.session_date === "string" ? payload.session_date.trim() : "";
  const startTime = typeof payload?.start_time === "string" ? payload.start_time.trim() : "";
  const endTime = typeof payload?.end_time === "string" ? payload.end_time.trim() : "";
  const notes = typeof payload?.notes === "string" ? payload.notes.trim() : "";

  if (!courseId) errors.push("Course is required.");
  if (!Number.isInteger(sessionNumber) || sessionNumber <= 0) {
    errors.push("Session number must be a positive integer.");
  }
  if (title.length < 2) errors.push("Session title is required.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
    errors.push("Valid session date (YYYY-MM-DD) is required.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      course_id: courseId,
      session_number: sessionNumber,
      title,
      session_date: sessionDate,
      start_time: startTime || null,
      end_time: endTime || null,
      notes: notes || null,
    },
  };
}
