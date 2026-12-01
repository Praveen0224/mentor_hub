"use client";

import { useState, useMemo } from "react";
import { CalendarCheck, CheckCircle2, AlertCircle, Save } from "lucide-react";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";

export default function AttendanceManager({
  courses,
  students,
  initialHistory,
  initialStats,
}) {
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id || "");
  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  const sessions = selectedCourse?.sessions || [];
  const [selectedSessionId, setSelectedSessionId] = useState(sessions[0]?.id || "");

  const enrolledStudents = useMemo(() => {
    if (!selectedCourse) return [];
    return (selectedCourse.enrollments || [])
      .map((e) => e.profiles)
      .filter(Boolean);
  }, [selectedCourse]);

  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // History filters
  const [history, setHistory] = useState(initialHistory || []);
  const [stats, setStats] = useState(initialStats || { total: 0, present: 0, percentage: 0 });
  const [filterCourse, setFilterCourse] = useState("");
  const [filterStudent, setFilterStudent] = useState("");
  const [filterDate, setFilterDate] = useState("");

  function handleCourseChange(courseId) {
    setSelectedCourseId(courseId);
    const nextCourse = courses.find((c) => c.id === courseId);
    setSelectedSessionId(nextCourse?.sessions?.[0]?.id || "");
    setMarks({});
  }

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
        setFeedback({ type: "danger", text: data.error || "Failed to save attendance." });
        return;
      }

      setFeedback({ type: "success", text: "Attendance saved for selected session." });
      await fetchHistory();
    } finally {
      setSaving(false);
    }
  }

  async function fetchHistory(
    c = filterCourse,
    s = filterStudent,
    d = filterDate
  ) {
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
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h1 className="h4 fw-bold mb-1">Attendance Management</h1>
        <p className="text-secondary small mb-0">
          Mark session-linked attendance. Only Present records reduce remaining course sessions.
        </p>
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
              <label className="form-label small fw-medium">Scheduled Class Session</label>
              <select
                className="form-select form-select-sm"
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                disabled={sessions.length === 0}
              >
                {sessions.length === 0 ? (
                  <option value="">No sessions scheduled for this course</option>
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

          {enrolledStudents.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No enrolled students"
              description="Enroll students in this course first to mark their attendance."
            />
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
    </div>
  );
}
