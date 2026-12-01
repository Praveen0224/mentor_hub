/**
 * Server-side and shared validation helpers for Student Management.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCreateStudentInput(payload) {
  const errors = [];
  const fullName = typeof payload?.full_name === "string" ? payload.full_name.trim() : "";
  const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
  const password = typeof payload?.password === "string" ? payload.password : "";
  const phoneNumber = typeof payload?.phone_number === "string" ? payload.phone_number.trim() : "";
  const qualification = typeof payload?.qualification === "string" ? payload.qualification.trim() : "";
  const collegeName = typeof payload?.college_name === "string" ? payload.college_name.trim() : "";
  const department = typeof payload?.department === "string" ? payload.department.trim() : "";
  const studentCode = typeof payload?.student_code === "string" ? payload.student_code.trim() : "";
  const joiningDate = typeof payload?.joining_date === "string" ? payload.joining_date.trim() : "";

  if (fullName.length < 2) {
    errors.push("Full name must be at least 2 characters.");
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push("A valid email address is required.");
  }
  if (password.length < 8) {
    errors.push("Initial password must be at least 8 characters.");
  }
  if (joiningDate && !/^\d{4}-\d{2}-\d{2}$/.test(joiningDate)) {
    errors.push("Joining date must be in YYYY-MM-DD format.");
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      full_name: fullName,
      email,
      password,
      phone_number: phoneNumber || null,
      qualification: qualification || null,
      college_name: collegeName || null,
      department: department || null,
      student_code: studentCode || null,
      joining_date: joiningDate || new Date().toISOString().slice(0, 10),
    },
  };
}

export function validateMentorUpdateStudentInput(payload) {
  const errors = [];
  const updates = {};

  if (payload?.full_name !== undefined) {
    const val = String(payload.full_name).trim();
    if (val.length < 2) errors.push("Full name must be at least 2 characters.");
    else updates.full_name = val;
  }

  if (payload?.phone_number !== undefined) {
    updates.phone_number = String(payload.phone_number).trim() || null;
  }

  if (payload?.qualification !== undefined) {
    updates.qualification = String(payload.qualification).trim() || null;
  }

  if (payload?.college_name !== undefined) {
    updates.college_name = String(payload.college_name).trim() || null;
  }

  if (payload?.department !== undefined) {
    updates.department = String(payload.department).trim() || null;
  }

  if (payload?.student_code !== undefined) {
    updates.student_code = String(payload.student_code).trim() || null;
  }

  if (payload?.joining_date !== undefined) {
    const jd = String(payload.joining_date).trim();
    if (jd && !/^\d{4}-\d{2}-\d{2}$/.test(jd)) {
      errors.push("Joining date must be in YYYY-MM-DD format.");
    } else if (jd) {
      updates.joining_date = jd;
    }
  }

  if (payload?.status !== undefined) {
    if (!["active", "inactive"].includes(payload.status)) {
      errors.push("Status must be 'active' or 'inactive'.");
    } else {
      updates.status = payload.status;
    }
  }

  return {
    valid: errors.length === 0 && Object.keys(updates).length > 0,
    errors:
      Object.keys(updates).length === 0 && errors.length === 0
        ? ["No valid fields provided to update."]
        : errors,
    data: updates,
  };
}

export function validateStudentSelfUpdateInput(payload) {
  const errors = [];
  const updates = {};

  if (payload?.full_name !== undefined) {
    const val = String(payload.full_name).trim();
    if (val.length < 2) errors.push("Full name must be at least 2 characters.");
    else updates.full_name = val;
  }

  if (payload?.phone_number !== undefined) {
    updates.phone_number = String(payload.phone_number).trim() || null;
  }

  if (payload?.qualification !== undefined) {
    updates.qualification = String(payload.qualification).trim() || null;
  }

  if (payload?.college_name !== undefined) {
    updates.college_name = String(payload.college_name).trim() || null;
  }

  if (payload?.department !== undefined) {
    updates.department = String(payload.department).trim() || null;
  }

  return {
    valid: errors.length === 0 && Object.keys(updates).length > 0,
    errors:
      Object.keys(updates).length === 0 && errors.length === 0
        ? ["No permitted fields provided to update."]
        : errors,
    data: updates,
  };
}
