"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  AlertCircle,
  Save,
} from "lucide-react";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";

export default function AttendanceManager({
  courses: initialCourses,
  students,
  initialHistory,
  initialStats,
}) {
  const [courses, setCourses] = useState(initialCourses || []);
  const [selectedCourseId, setSelectedCourseId] = useState(
    initialCourses?.[0]?.id || ""
  );
  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  const sessions = useMemo(
    () => selectedCourse?.sessions || [],
    [selectedCourse]
  );
  const [selectedSessionId, setSelectedSessionId] = useState(
    initialCourses?.[0]?.sessions?.[0]?.id || ""
  );

  const enrolledStudents = useMemo(() => {
    if (!selectedCourse) return [];
    return (selectedCourse.enrollments || [])
      .map((e) => e.profiles)
      .filter(Boolean);
  }, [selectedCourse]);

  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Quick-schedule session modal state
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [creatingSession, setCreatingSession] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    session_number: 1,
    title: "Session 1",
    session_date: new Date().toISOString().slice(0, 10),
    start_time: "",
    end_time: "",
    notes: "",
  });

  // History filters
  const [history, setHistory] = useState(initialHistory || []);
  const [stats, setStats] = useState(
    initialStats || { total: 0, present: 0, percentage: 0 }
  );
  const [filterCourse, setFilterCourse] = useState("");
  const [filterStudent, setFilterStudent] = useState("");
  const [filterDate, setFilterDate] = useState("");

  // Preload saved attendance marks whenever selectedSessionId changes
  useEffect(() => {
    if (!selectedSessionId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/attendance?sessionId=${encodeURIComponent(selectedSessionId)}`
        );
        const data = await res.json();
        if (!res.ok || cancelled) return;
        const nextMarks = {};
        for (const rec of data.records || []) {
          nextMarks[rec.student_id] = rec.status;
        }
        setMarks(nextMarks);
      } catch {
        // Ignore preload errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedSessionId]);

  function handleCourseChange(courseId) {
    setSelectedCourseId(courseId);
    const nextCourse = courses.find((c) => c.id === courseId);
    setSelectedSessionId(nextCourse?.sessions?.[0]?.id || "");
    setMarks({});
  }

  function openScheduleSessionModal() {
    if (!selectedCourse) return;
    const maxNum = (selectedCourse.sessions || []).reduce(
      (max, s) => Math.max(max, Number(s.session_number) || 0),
      0
    );
    const nextNum = maxNum + 1;
    setSessionForm({
      session_number: nextNum,
      title: `Session ${nextNum}`,
      session_date: new Date().toISOString().slice(0, 10),
      start_time: "",
      end_time: "",
      notes: "",
    });
    setShowSessionModal(true);
  }

  async function handleCreateSession(e) {
    e.preventDefault();
    if (!selectedCourse) return;
    setCreatingSession(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sessionForm,
          course_id: selectedCourse.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "danger",
          text: data.error || "Failed to schedule class session.",
        });
        return;
      }

      const created = data.session;
      setCourses((prev) =>
        prev.map((c) =>
          c.id === selectedCourse.id
            ? { ...c, sessions: [...(c.sessions || []), created] }
            : c
        )
      );
      setSelectedSessionId(created.id);
      setMarks({});
      setShowSessionModal(false);
      setFeedback({
        type: "success",
        text: `Scheduled "#${created.session_number} — ${created.title}". You can now mark attendance below.`,
      });
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err.message || "Network error while scheduling session.",
      });
    } finally {
      setCreatingSession(false);
    }
  }

  const fetchHistory = useCallback(
    async (c = filterCourse, s = filterStudent, d = filterDate) => {
      try {
        const params = new URLSearchParams();
        if (c) params.set("courseId", c);
        if (s) params.set("studentId", s);
        if (d) params.set("date", d);

        const res = await fetch(`/api/attendance?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          setHistory(data.records || []);
          setStats(data.stats || { total: 0, present: 0, percentage: 0 });
        }
      } catch {
        // Ignore filter refresh error
      }
    },
    [filterCourse, filterStudent, filterDate]
  );

  async function handleSaveAttendance(e) {
    e.preventDefault();
    if (!selectedSessionId || enrolledStudents.length === 0) return;
    setSaving(true);
    setFeedback({ type: "", text: "" });

    try {
      const records = enrolledStudents.map((st) => ({
        student_id: st.id,
        status: marks[st.id] || "present",
      }));

      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          class_session_id: selectedSessionId,
          records,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "danger",
          text: data.error || "Failed to save attendance.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: "Attendance saved for selected session.",
      });
      await fetchHistory();
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err.message || "Network error while saving attendance.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Attendance Management</h1>
          <p className="text-secondary small mb-0">
            Mark session-linked attendance. Only Present records reduce remaining course sessions.
          </p>
        </div>
        {selectedCourse && (
          <button
            type="button"
            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-2"
            onClick={openScheduleSessionModal}
          >
            <CalendarPlus size={15} />
            <span>Schedule Session</span>
          </button>
        )}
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

      {/* Mark Attendance Card */}
      <div className="mh-card p-4">
        <h2 className="h6 fw-bold mb-3">Mark / Edit Session Attendance</h2>
        <form onSubmit={handleSaveAttendance}>
          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label small fw-medium">Course</label>
              <select
                className="form-select form-select-sm"
                value={selectedCourseId}
                onChange={(e) => handleCourseChange(e.target.value)}
              >
                <option value="">Select course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <div className="d-flex justify-content-between align-items-center">
                <label className="form-label small fw-medium">
                  Scheduled Class Session
                </label>
                {selectedCourse && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none mb-1"
                    onClick={openScheduleSessionModal}
                  >
                    + Add Session
                  </button>
                )}
              </div>
              <select
                className="form-select form-select-sm"
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                disabled={sessions.length === 0}
              >
                {sessions.length === 0 ? (
                  <option value="">No sessions scheduled — click + Add Session</option>
                ) : (
                  sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.session_number} — {s.title} ({s.session_date})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {!selectedCourse ? (
            <EmptyState
              icon={CalendarCheck}
              title="No course selected"
              description="Create a course in Courses first, or select one above."
            />
          ) : enrolledStudents.length === 0 ? (
            <div className="text-center py-4">
              <EmptyState
                icon={CalendarCheck}
                title="No enrolled students"
                description="Enroll students in this course first to mark their attendance."
              />
              <Link href="/mentor/courses" className="btn btn-sm btn-outline-primary mt-2">
                Go to Courses to Enroll Students
              </Link>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-4 border rounded-3 bg-light">
              <p className="small text-secondary mb-2">
                This course has {enrolledStudents.length} enrolled student(s), but no class session is scheduled yet.
              </p>
              <button
                type="button"
                className="btn btn-sm btn-mh-primary d-inline-flex align-items-center gap-2"
                onClick={openScheduleSessionModal}
              >
                <CalendarPlus size={15} />
                <span>Schedule First Class Session</span>
              </button>
            </div>
          ) : (
            <>
              <div className="table-responsive border rounded-3 mb-3">
                <table className="table mh-table mb-0">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Student ID</th>
                      <th className="text-end">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrolledStudents.map((st) => {
                      const val = marks[st.id] || "present";
                      return (
                        <tr key={st.id}>
                          <td className="small fw-medium">{st.full_name}</td>
                          <td className="small text-secondary">
                            {st.student_code || "—"}
                          </td>
                          <td className="text-end">
                            <div className="btn-group btn-group-sm" role="group">
                              <button
                                type="button"
                                className={`btn ${
                                  val === "present"
                                    ? "btn-success"
                                    : "btn-outline-secondary"
                                }`}
                                onClick={() => setMarks({ ...marks, [st.id]: "present" })}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                className={`btn ${
                                  val === "absent"
                                    ? "btn-danger"
                                    : "btn-outline-secondary"
                                }`}
                                onClick={() => setMarks({ ...marks, [st.id]: "absent" })}
                              >
                                Absent
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button
                type="submit"
                className="btn btn-sm btn-mh-primary d-inline-flex align-items-center gap-2"
                disabled={saving || !selectedSessionId}
              >
                <Save size={15} />
                <span>{saving ? "Saving..." : "Save Attendance"}</span>
              </button>
            </>
          )}
        </form>
      </div>

      {/* Attendance History & Filters */}
      <div className="mh-card">
        <div className="mh-card-header flex-wrap">
          <div>
            <h2 className="h6 fw-bold mb-0">Attendance History</h2>
            <span className="text-muted small">
              {stats.present}/{stats.total} present ({stats.percentage}%)
            </span>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: "auto" }}
              value={filterCourse}
              onChange={(e) => {
                const v = e.target.value;
                setFilterCourse(v);
                fetchHistory(v, filterStudent, filterDate);
              }}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              className="form-select form-select-sm"
              style={{ width: "auto" }}
              value={filterStudent}
              onChange={(e) => {
                const v = e.target.value;
                setFilterStudent(v);
                fetchHistory(filterCourse, v, filterDate);
              }}
            >
              <option value="">All Students</option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.full_name}
                </option>
              ))}
            </select>
            <input
              type="date"
              className="form-control form-control-sm"
              style={{ width: "auto" }}
              value={filterDate}
              onChange={(e) => {
                const v = e.target.value;
                setFilterDate(v);
                fetchHistory(filterCourse, filterStudent, v);
              }}
            />
          </div>
        </div>
        <div className="mh-card-body p-0">
          {history.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No attendance records found"
              description="Attendance records matching your filters will appear here."
            />
          ) : (
            <div className="table-responsive">
              <table className="table mh-table mb-0">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Student</th>
                    <th>Course</th>
                    <th>Session</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((rec) => (
                    <tr key={rec.id}>
                      <td className="small text-secondary">
                        {rec.class_sessions?.session_date}
                      </td>
                      <td className="small fw-medium">
                        {rec.profiles?.full_name || "Student"}
                      </td>
                      <td className="small">{rec.courses?.title || "Course"}</td>
                      <td className="small text-secondary">
                        #{rec.class_sessions?.session_number} {rec.class_sessions?.title}
                      </td>
                      <td>
                        <StatusBadge status={rec.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Quick Schedule Class Session Modal */}
      {showSessionModal && selectedCourse && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)", zIndex: 1050 }}
          onClick={(e) =>
            e.target === e.currentTarget && setShowSessionModal(false)
          }
        >
          <div className="modal-dialog modal-dialog-centered">
            <form
              onSubmit={handleCreateSession}
              className="modal-content border-0 shadow"
            >
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">
                  Schedule Session — {selectedCourse.title}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowSessionModal(false)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div className="row g-2">
                  <div className="col-4">
                    <label className="form-label small fw-medium">
                      Session # *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      className="form-control form-control-sm"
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
                      required
                      className="form-control form-control-sm"
                      value={sessionForm.session_date}
                      onChange={(e) =>
                        setSessionForm({
                          ...sessionForm,
                          session_date: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-medium">
                    Session Title *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-control form-control-sm"
                    value={sessionForm.title}
                    onChange={(e) =>
                      setSessionForm({ ...sessionForm, title: e.target.value })
                    }
                  />
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-medium">
                      Start Time
                    </label>
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={sessionForm.start_time}
                      onChange={(e) =>
                        setSessionForm({
                          ...sessionForm,
                          start_time: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-medium">
                      End Time
                    </label>
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={sessionForm.end_time}
                      onChange={(e) =>
                        setSessionForm({
                          ...sessionForm,
                          end_time: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setShowSessionModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={creatingSession}
                >
                  {creatingSession ? "Scheduling..." : "Schedule Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
