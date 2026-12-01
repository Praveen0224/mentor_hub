export function validateDailyReportInput(payload) {
  const errors = [];

  const reportDate =
    typeof payload?.report_date === "string" ? payload.report_date.trim() : "";
  const learningSummary =
    typeof payload?.learning_summary === "string"
      ? payload.learning_summary.trim()
      : "";
  const completedWork =
    typeof payload?.completed_work === "string" ? payload.completed_work.trim() : "";
  const hoursSpent = Number(payload?.hours_spent);
  const challengesFaced =
    typeof payload?.challenges_faced === "string"
      ? payload.challenges_faced.trim()
      : "";
  const tomorrowPlan =
    typeof payload?.tomorrow_plan === "string" ? payload.tomorrow_plan.trim() : "";
  const resourceLinks = Array.isArray(payload?.resource_links)
    ? payload.resource_links
        .map((l) => (typeof l === "string" ? l.trim() : ""))
        .filter(Boolean)
    : [];
  const attachmentPath =
    typeof payload?.attachment_path === "string"
      ? payload.attachment_path.trim()
      : null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) {
    errors.push("Report date must be YYYY-MM-DD.");
  }
  if (learningSummary.length < 3) {
    errors.push("Today's learning summary is required.");
  }
  if (completedWork.length < 3) {
    errors.push("Completed work description is required.");
  }
  if (isNaN(hoursSpent) || hoursSpent < 0 || hoursSpent > 24) {
    errors.push("Hours spent must be a number between 0 and 24.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      report_date: reportDate,
      learning_summary: learningSummary,
      completed_work: completedWork,
      hours_spent: hoursSpent,
      challenges_faced: challengesFaced || null,
      tomorrow_plan: tomorrowPlan || null,
      resource_links: resourceLinks,
      attachment_path: attachmentPath || null,
    },
  };
}

export function validateReportUpdateInput(payload) {
  const errors = [];
  const updates = {};

  if (payload?.learning_summary !== undefined) {
    const v = String(payload.learning_summary).trim();
    if (v.length < 3) errors.push("Learning summary is required.");
    else updates.learning_summary = v;
  }
  if (payload?.completed_work !== undefined) {
    const v = String(payload.completed_work).trim();
    if (v.length < 3) errors.push("Completed work is required.");
    else updates.completed_work = v;
  }
  if (payload?.hours_spent !== undefined) {
    const v = Number(payload.hours_spent);
    if (isNaN(v) || v < 0 || v > 24) errors.push("Hours spent must be 0–24.");
    else updates.hours_spent = v;
  }
  if (payload?.challenges_faced !== undefined)
    updates.challenges_faced = String(payload.challenges_faced).trim() || null;
  if (payload?.tomorrow_plan !== undefined)
    updates.tomorrow_plan = String(payload.tomorrow_plan).trim() || null;
  if (payload?.resource_links !== undefined)
    updates.resource_links = Array.isArray(payload.resource_links)
      ? payload.resource_links.filter((l) => typeof l === "string" && l.trim())
      : [];
  if (payload?.attachment_path !== undefined)
    updates.attachment_path = String(payload.attachment_path).trim() || null;

  return {
    valid: errors.length === 0 && Object.keys(updates).length > 0,
    errors:
      Object.keys(updates).length === 0 && errors.length === 0
        ? ["No fields provided to update."]
        : errors,
    data: updates,
  };
}
