"use client";

import { useState } from "react";
import {
  Plus,
  BookOpen,
  Users,
  CalendarPlus,
  Archive,
  Trash2,
  Edit3,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { COURSE_CATEGORIES } from "@/lib/validations/course";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";

const EMPTY_COURSE = {
  title: "",
  category: COURSE_CATEGORIES[0],
  description: "",
  total_sessions: 20,
  start_date: "",
  end_date: "",
};

export default function CoursesManager({ initialCourses, students }) {
  const [courses, setCourses] = useState(initialCourses || []);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE);

  const [enrollTarget, setEnrollTarget] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  const [sessionTarget, setSessionTarget] = useState(null);
  const [sessionForm, setSessionForm] = useState({
    session_number: 1,
    title: "",
    session_date: new Date().toISOString().slice(0, 10),
    start_time: "",
    end_time: "",
    notes: "",
  });

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function refreshCourses() {
    const res = await fetch("/api/courses");
    const data = await res.json();
    if (res.ok) setCourses(data.courses || []);
  }

  async function handleSaveCourse(e) {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", text: "" });

    try {
      const url = editingCourse ? `/api/courses/${editingCourse.id}` : "/api/courses";
      const method = editingCourse ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(courseForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Failed to save course." });
        return;
      }

      setShowCourseModal(false);
      setEditingCourse(null);
      setCourseForm(EMPTY_COURSE);
      setFeedback({
        type: "success",
        text: editingCourse ? "Course updated." : "Course created.",
      });
      await refreshCourses();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while saving course." });
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveToggle(course) {
    const nextStatus = course.status === "active" ? "archived" : "active";
    const res = await fetch(`/api/courses/${course.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setFeedback({ type: "success", text: `Course marked ${nextStatus}.` });
      await refreshCourses();
    }
  }

  async function handleDeleteCourse(course) {
    const res = await fetch(`/api/courses/${course.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "danger", text: data.error || "Cannot delete course." });
      return;
    }
    setFeedback({ type: "success", text: `Deleted "${course.title}".` });
    await refreshCourses();
  }

  async function handleEnrollSubmit(e) {
    e.preventDefault();
    if (!enrollTarget || selectedStudentIds.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course_id: enrollTarget.id,
          student_ids: selectedStudentIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Enrollment failed." });
        return;
      }
      setEnrollTarget(null);
      setSelectedStudentIds([]);
      setFeedback({ type: "success", text: "Students enrolled successfully." });
      await refreshCourses();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while saving course." });
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateSession(e) {
    e.preventDefault();
    if (!sessionTarget) return;
    setSaving(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sessionForm,
          course_id: sessionTarget.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Failed to schedule session." });
        return;
      }
      setSessionTarget(null);
      setFeedback({ type: "success", text: "Class session scheduled." });
      await refreshCourses();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while saving course." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Courses</h1>
          <p className="text-secondary small mb-0">
            Create courses, enroll students, and schedule class sessions.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-mh-primary d-inline-flex align-items-center gap-2 px-3 py-2"
          onClick={() => {
            setEditingCourse(null);
            setCourseForm(EMPTY_COURSE);
            setShowCourseModal(true);
          }}
        >
          <Plus size={16} />
          <span>New Course</span>
        </button>
      </div>

      {feedback.text && (
        <div
          className={`alert alert-${feedback.type} d-flex align-items-center gap-2 py-2 small mb-0`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {courses.length === 0 ? (
        <div className="mh-card p-4">
          <EmptyState
            icon={BookOpen}
            title="No courses created yet"
            description="Create your first course to enroll students and schedule sessions."
          />
        </div>
      ) : (
        <div className="row g-3">
          {courses.map((course) => (
            <div key={course.id} className="col-lg-6">
              <div className="mh-card p-4 h-100 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <span className="mh-badge mh-badge-primary mb-1">
                      {course.category}
                    </span>
                    <h2 className="h6 fw-bold mb-1">{course.title}</h2>
                  </div>
                  <StatusBadge status={course.status} />
                </div>

                {course.description && (
                  <p className="text-secondary small mb-3">{course.description}</p>
                )}

                <div className="d-flex flex-wrap gap-3 text-muted small mb-3">
                  <span>Total Sessions: {course.total_sessions}</span>
                  <span>Scheduled: {course.sessions?.length || 0}</span>
                  <span>Enrolled: {course.enrollments?.length || 0}</span>
                </div>

                {course.enrollments?.length > 0 && (
                  <div className="mb-3 d-flex flex-wrap gap-1">
                    {course.enrollments.slice(0, 6).map((en) => (
                      <span key={en.id} className="mh-badge mh-badge-neutral">
                        {en.profiles?.full_name || "Student"}
                      </span>
                    ))}
                    {course.enrollments.length > 6 && (
                      <span className="mh-badge mh-badge-neutral">
                        +{course.enrollments.length - 6} more
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-auto pt-3 border-top d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                    onClick={() => {
                      const alreadyEnrolled = new Set(
                        (course.enrollments || []).map((e) => e.student_id)
                      );
                      setSelectedStudentIds(Array.from(alreadyEnrolled));
                      setEnrollTarget(course);
                    }}
                  >
                    <Users size={14} />
                    <span>Enroll</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                    onClick={() => {
                      const nextNum = (course.sessions?.length || 0) + 1;
                      setSessionForm({
                        session_number: nextNum,
                        title: `Session ${nextNum}`,
                        session_date: new Date().toISOString().slice(0, 10),
                        start_time: "",
                        end_time: "",
                        notes: "",
                      });
                      setSessionTarget(course);
                    }}
                  >
                    <CalendarPlus size={14} />
                    <span>Add Session</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    title="Edit Course"
                    onClick={() => {
                      setEditingCourse(course);
                      setCourseForm({
                        title: course.title,
                        category: course.category,
                        description: course.description || "",
                        total_sessions: course.total_sessions,
                        start_date: course.start_date || "",
                        end_date: course.end_date || "",
                      });
                      setShowCourseModal(true);
                    }}
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    title={course.status === "active" ? "Archive" : "Restore"}
                    onClick={() => handleArchiveToggle(course)}
                  >
                    <Archive size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    title="Delete Course (if unused)"
                    onClick={() => handleDeleteCourse(course)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Course Modal */}
      {showCourseModal && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <form onSubmit={handleSaveCourse} className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">
                  {editingCourse ? "Edit Course" : "Create Course"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowCourseModal(false)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-medium">Course Title *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    required
                    value={courseForm.title}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, title: e.target.value })
                    }
                  />
                </div>
                <div className="row g-2">
                  <div className="col-md-7">
                    <label className="form-label small fw-medium">Category *</label>
                    <select
                      className="form-select form-select-sm"
                      value={courseForm.category}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, category: e.target.value })
                      }
                    >
                      {COURSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-5">
                    <label className="form-label small fw-medium">Total Sessions *</label>
                    <input
                      type="number"
                      min={1}
                      className="form-control form-control-sm"
                      required
                      value={courseForm.total_sessions}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          total_sessions: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-medium">Start Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={courseForm.start_date}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, start_date: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-medium">End Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={courseForm.end_date}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, end_date: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-medium">Description</label>
                  <textarea
                    rows={3}
                    className="form-control form-control-sm"
                    value={courseForm.description}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, description: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setShowCourseModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enroll Students Modal */}
      {enrollTarget && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <form onSubmit={handleEnrollSubmit} className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">
                  Enroll Students in {enrollTarget.title}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setEnrollTarget(null)}
                />
              </div>
              <div className="modal-body" style={{ maxHeight: "340px", overflowY: "auto" }}>
                {students.length === 0 ? (
                  <p className="text-muted small mb-0">No active students available.</p>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {students.map((st) => {
                      const checked = selectedStudentIds.includes(st.id);
                      return (
                        <label
                          key={st.id}
                          className="d-flex align-items-center gap-2 p-2 rounded border small"
                          style={{ cursor: "pointer" }}
                        >
                          <input
                            type="checkbox"
                            className="form-check-input mt-0"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedStudentIds([...selectedStudentIds, st.id]);
                              } else {
                                setSelectedStudentIds(
                                  selectedStudentIds.filter((id) => id !== st.id)
                                );
                              }
                            }}
                          />
                          <span className="fw-medium">{st.full_name}</span>
                          <span className="text-muted ms-auto">
                            {st.student_code || st.email}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setEnrollTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={saving || selectedStudentIds.length === 0}
                >
                  {saving ? "Enrolling..." : "Save Enrollments"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Class Session Modal */}
      {sessionTarget && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <form onSubmit={handleCreateSession} className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">
                  Schedule Session &mdash; {sessionTarget.title}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSessionTarget(null)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div className="row g-2">
                  <div className="col-4">
                    <label className="form-label small fw-medium">Session # *</label>
                    <input
                      type="number"
                      min={1}
                      className="form-control form-control-sm"
                      required
                      value={sessionForm.session_number}
                      onChange={(e) =>
                        setSessionForm({
                          ...sessionForm,
                          session_number: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="col-8">
                    <label className="form-label small fw-medium">Date *</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      required
                      value={sessionForm.session_date}
                      onChange={(e) =>
                        setSessionForm({ ...sessionForm, session_date: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-medium">Session Title *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    required
                    value={sessionForm.title}
                    onChange={(e) =>
                      setSessionForm({ ...sessionForm, title: e.target.value })
                    }
                  />
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-medium">Start Time</label>
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={sessionForm.start_time}
                      onChange={(e) =>
                        setSessionForm({ ...sessionForm, start_time: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-medium">End Time</label>
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={sessionForm.end_time}
                      onChange={(e) =>
                        setSessionForm({ ...sessionForm, end_time: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setSessionTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={saving}
                >
                  {saving ? "Scheduling..." : "Schedule Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
