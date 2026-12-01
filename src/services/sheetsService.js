import { google } from "googleapis";

/**
 * Server-only Google Sheets API client & idempotent row-sync helpers.
 * Never import this file in client components.
 */

const SHEETS_SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

export function isSheetsConfigured() {
  return Boolean(
    process.env.GOOGLE_SHEETS_CLIENT_EMAIL &&
      process.env.GOOGLE_SHEETS_PRIVATE_KEY &&
      process.env.GOOGLE_SHEETS_SPREADSHEET_ID
  );
}

function getSpreadsheetId() {
  const id = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  if (!id) {
    throw new Error("Missing GOOGLE_SHEETS_SPREADSHEET_ID environment variable.");
  }
  return id;
}

export function getSheetsClient() {
  const clientEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
  const rawKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY;

  if (!clientEmail || !rawKey || !process.env.GOOGLE_SHEETS_SPREADSHEET_ID) {
    throw new Error(
      "Google Sheets credentials are not configured (GOOGLE_SHEETS_CLIENT_EMAIL, GOOGLE_SHEETS_PRIVATE_KEY, GOOGLE_SHEETS_SPREADSHEET_ID)."
    );
  }

  const privateKey = rawKey.replace(/\\n/g, "\n");
  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: SHEETS_SCOPES,
  });

  return google.sheets({ version: "v4", auth });
}

/**
 * Ensures the target sheet tab exists and has its header row in row 1.
 */
async function ensureSheetTab(sheets, spreadsheetId, sheetName, headers) {
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties.title",
  });

  const exists = (meta.data.sheets || []).some(
    (s) => s.properties?.title === sheetName
  );

  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title: sheetName } } }],
      },
    });
  }

  const headerRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!1:1`,
  });

  const existingHeader = headerRes.data.values?.[0] || [];
  if (existingHeader.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheetName}!A1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [headers] },
    });
  }
}

/**
 * Idempotent upsert: finds an existing row by column A (keyValue) and updates it,
 * or appends a new row if not found. Prevents duplicate rows on retries/edits.
 */
async function upsertSheetRow(sheetName, headers, keyValue, rowValues) {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  await ensureSheetTab(sheets, spreadsheetId, sheetName, headers);

  const keyColRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!A:A`,
  });

  const colA = keyColRes.data.values || [];
  const targetKey = String(keyValue);
  let foundRowNumber = -1;

  for (let i = 1; i < colA.length; i++) {
    if (String(colA[i]?.[0] || "") === targetKey) {
      foundRowNumber = i + 1; // 1-indexed sheet row
      break;
    }
  }

  if (foundRowNumber > 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheetName}!A${foundRowNumber}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [rowValues] },
    });
    return { mode: "updated", row: foundRowNumber };
  }

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A1`,
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [rowValues] },
  });
  return { mode: "appended" };
}

export async function syncStudentToSheet(student) {
  const headers = [
    "Student ID",
    "Student Code",
    "Full Name",
    "Email",
    "Phone",
    "Qualification",
    "College",
    "Department",
    "Joining Date",
    "Status",
    "Updated At",
  ];
  return upsertSheetRow("Students", headers, student.id, [
    student.id,
    student.student_code || "",
    student.full_name || "",
    student.email || "",
    student.phone_number || "",
    student.qualification || "",
    student.college_name || "",
    student.department || "",
    student.joining_date || "",
    student.status || "",
    student.updated_at || new Date().toISOString(),
  ]);
}

export async function syncEnrollmentToSheet(enrollment) {
  const headers = [
    "Enrollment ID",
    "Student ID",
    "Student Name",
    "Course ID",
    "Course Title",
    "Status",
    "Enrolled At",
  ];
  return upsertSheetRow("Enrollments", headers, enrollment.id, [
    enrollment.id,
    enrollment.student_id || "",
    enrollment.student_name || "",
    enrollment.course_id || "",
    enrollment.course_title || "",
    enrollment.status || "",
    enrollment.enrolled_at || enrollment.created_at || new Date().toISOString(),
  ]);
}

export async function syncAttendanceToSheet(record) {
  const headers = [
    "Attendance ID",
    "Class Session ID",
    "Course ID",
    "Student ID",
    "Student Name",
    "Status",
    "Notes",
    "Marked At",
  ];
  return upsertSheetRow("Attendance", headers, record.id, [
    record.id,
    record.class_session_id || "",
    record.course_id || "",
    record.student_id || "",
    record.student_name || "",
    record.status || "",
    record.notes || "",
    record.marked_at || new Date().toISOString(),
  ]);
}

export async function syncTaskAssignmentToSheet(assignment) {
  const headers = [
    "Assignment ID",
    "Task ID",
    "Task Title",
    "Category",
    "Priority",
    "Due Date",
    "Student ID",
    "Status",
    "Assigned At",
  ];
  return upsertSheetRow("Task_Assignments", headers, assignment.id, [
    assignment.id,
    assignment.task_id || "",
    assignment.task_title || "",
    assignment.category || "",
    assignment.priority || "",
    assignment.due_date || "",
    assignment.student_id || "",
    assignment.status || "",
    assignment.created_at || new Date().toISOString(),
  ]);
}

export async function syncTaskSubmissionToSheet(submission) {
  const headers = [
    "Submission ID",
    "Assignment ID",
    "Student ID",
    "Version",
    "Summary",
    "Figma URL",
    "GitHub URL",
    "Submitted At",
  ];
  return upsertSheetRow("Task_Submissions", headers, submission.id, [
    submission.id,
    submission.task_assignment_id || "",
    submission.student_id || "",
    submission.version_number ?? 1,
    submission.explanation || "",
    submission.figma_url || "",
    submission.github_url || "",
    submission.submitted_at || submission.created_at || new Date().toISOString(),
  ]);
}

export async function syncDailyReportToSheet(report) {
  const headers = [
    "Report ID",
    "Student ID",
    "Student Name",
    "Report Date",
    "Hours Spent",
    "Learning Summary",
    "Completed Work",
    "Challenges Faced",
    "Tomorrow Plan",
    "Mentor Feedback",
    "Reviewed At",
  ];
  return upsertSheetRow("Daily_Reports", headers, report.id, [
    report.id,
    report.student_id || "",
    report.student_name || "",
    report.report_date || "",
    report.hours_spent ?? 0,
    report.learning_summary || "",
    report.completed_work || "",
    report.challenges_faced || "",
    report.tomorrow_plan || "",
    report.mentor_feedback || "",
    report.reviewed_at || "",
  ]);
}
