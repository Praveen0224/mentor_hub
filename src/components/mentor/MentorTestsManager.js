"use client";

import { useState, useRef } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Globe,
  Archive,
  CheckCircle2,
  AlertCircle,
  Award,
  Clock,
  HelpCircle,
  Upload,
} from "lucide-react";
import { TEST_CATEGORIES, QUESTION_TYPES } from "@/lib/validations/test";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";

function createBlankQuestion(type = "mcq") {
  const id = `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  if (type === "true_false") {
    return {
      id,
      type: "true_false",
      prompt: "",
      options: ["True", "False"],
      correct_answer: "True",
      explanation: "",
      points: 1,
    };
  }
  if (type === "short_answer") {
    return {
      id,
      type: "short_answer",
      prompt: "",
      options: [],
      correct_answer: "",
      explanation: "",
      points: 1,
    };
  }
  return {
    id,
    type: "mcq",
    prompt: "",
    options: ["", "", "", ""],
    correct_answer: "",
    explanation: "",
    points: 1,
  };
}

const EMPTY_FORM = {
  title: "",
  category: TEST_CATEGORIES[0],
  description: "",
  time_limit_minutes: 15,
  passing_percentage: 60,
  allow_retake: false,
  status: "published",
  questions: [createBlankQuestion("mcq")],
};

export default function MentorTestsManager({ initialTests, initialAttempts }) {
  const [tests, setTests] = useState(initialTests || []);
  const [attempts, setAttempts] = useState(initialAttempts || []);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const headerImportRef = useRef(null);
  const modalImportRef = useRef(null);

  async function handleDocumentImport(e, mode = "new") {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImporting(true);
    setFeedback({ type: "", text: "" });

    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/tests/import", {
        method: "POST",
        body: fd,
      });
      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {
          error:
            "Server returned an invalid response while parsing the file. Restart the dev server and try again.",
        };
      }
      if (!res.ok) {
        setFeedback({
          type: "danger",
          text: data.error || `Import failed (HTTP ${res.status}).`,
        });
        return;
      }

      if (mode === "new") {
        setEditingId(null);
        setForm({
          ...EMPTY_FORM,
          title: data.titleSuggestion || "Imported Quiz",
          questions: data.questions || [createBlankQuestion("mcq")],
        });
        setShowModal(true);
      } else {
        setForm((prev) => ({
          ...prev,
          questions: [
            ...(prev.questions || []).filter(
              (q) => q.prompt && q.prompt.trim() !== ""
            ),
            ...(data.questions || []),
          ],
        }));
      }

      setFeedback({
        type: "success",
        text: `Generated ${data.count} question(s) from "${file.name}". Review and save below.`,
      });
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err.message || "Network error while importing document.",
      });
    } finally {
      setImporting(false);
    }
  }

  async function refreshAll() {
    const res = await fetch("/api/tests");
    const data = await res.json();
    if (res.ok) {
      setTests(data.tests || []);
      setAttempts(data.attempts || []);
    }
  }

  function openCreate() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      questions: [createBlankQuestion("mcq")],
    });
    setShowModal(true);
  }

  function openEdit(test) {
    setEditingId(test.id);
    setForm({
      title: test.title || "",
      category: test.category || TEST_CATEGORIES[0],
      description: test.description || "",
      time_limit_minutes: test.time_limit_minutes ?? 15,
      passing_percentage: test.passing_percentage ?? 60,
      allow_retake: Boolean(test.allow_retake),
      status: test.status || "draft",
      questions:
        Array.isArray(test.questions) && test.questions.length > 0
          ? test.questions
          : [createBlankQuestion("mcq")],
    });
    setShowModal(true);
  }

  function updateQuestion(index, patch) {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) =>
        i === index ? { ...q, ...patch } : q
      ),
    }));
  }

  function handleQuestionTypeChange(index, nextType) {
    const oldQ = form.questions[index];
    const fresh = createBlankQuestion(nextType);
    updateQuestion(index, {
      ...fresh,
      id: oldQ.id,
      prompt: oldQ.prompt,
      points: oldQ.points,
    });
  }

  function updateMcqOption(qIndex, optIndex, value) {
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qIndex) return q;
        const nextOptions = [...(q.options || ["", "", "", ""])];
        const prevVal = nextOptions[optIndex];
        nextOptions[optIndex] = value;
        const nextCorrect =
          q.correct_answer === prevVal ? value : q.correct_answer;
        return { ...q, options: nextOptions, correct_answer: nextCorrect };
      }),
    }));
  }

  function addQuestion(type = "mcq") {
    setForm((prev) => ({
      ...prev,
      questions: [...prev.questions, createBlankQuestion(type)],
    }));
  }

  function removeQuestion(index) {
    if (form.questions.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", text: "" });

    try {
      const url = editingId ? `/api/tests/${editingId}` : "/api/tests";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "danger",
          text: data.error || "Failed to save quiz.",
        });
        return;
      }

      setShowModal(false);
      setFeedback({
        type: "success",
        text: editingId ? "Quiz updated." : "Quiz created.",
      });
      await refreshAll();
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err.message || "Network error while saving quiz.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(test, nextStatus) {
    try {
      const res = await fetch(`/api/tests/${test.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Status update failed." });
        return;
      }
      setFeedback({ type: "success", text: `"${test.title}" marked ${nextStatus}.` });
      await refreshAll();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Failed to update status." });
    }
  }

  async function handleDelete(test) {
    if (!confirm(`Delete "${test.title}" and all student attempts?`)) return;
    try {
      const res = await fetch(`/api/tests/${test.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setFeedback({ type: "danger", text: data.error || "Delete failed." });
        return;
      }
      setFeedback({ type: "success", text: `Deleted "${test.title}".` });
      await refreshAll();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Delete failed." });
    }
  }

  const testTitleById = Object.fromEntries(tests.map((t) => [t.id, t.title]));

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Online Tests &amp; Quizzes</h1>
          <p className="text-secondary small mb-0">
            Create interactive timed quizzes with MCQ, True/False, and Short Answer questions.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <input
            ref={headerImportRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="d-none"
            onChange={(e) => handleDocumentImport(e, "new")}
          />
          <button
            type="button"
            className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-2 px-3 py-2"
            disabled={importing}
            onClick={() => headerImportRef.current?.click()}
          >
            <Upload size={15} />
            <span>{importing ? "Generating..." : "Import PDF / DOCX"}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm btn-mh-primary d-inline-flex align-items-center gap-2 px-3 py-2"
            onClick={openCreate}
          >
            <Plus size={16} />
            <span>Create Quiz</span>
          </button>
        </div>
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

      {/* Tests Grid */}
      {tests.length === 0 ? (
        <div className="mh-card p-4">
          <EmptyState
            icon={HelpCircle}
            title="No quizzes created yet"
            description="Click Create Quiz to build your first interactive online test."
          />
        </div>
      ) : (
        <div className="row g-3">
          {tests.map((test) => {
            const attemptCount = attempts.filter((a) => a.test_id === test.id).length;
            return (
              <div key={test.id} className="col-lg-6">
                <div className="mh-card p-4 h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <span className="mh-badge mh-badge-primary mb-1">
                        {test.category}
                      </span>
                      <h2 className="h6 fw-bold mb-1">{test.title}</h2>
                    </div>
                    <StatusBadge status={test.status} />
                  </div>

                  {test.description && (
                    <p className="text-secondary small mb-3">{test.description}</p>
                  )}

                  <div className="d-flex flex-wrap gap-3 text-muted small mb-3">
                    <span>Questions: {test.questions?.length || 0}</span>
                    <span>
                      <Clock size={13} className="me-1" />
                      {test.time_limit_minutes > 0
                        ? `${test.time_limit_minutes} min`
                        : "Untimed"}
                    </span>
                    <span>Pass: {test.passing_percentage}%</span>
                    <span>Attempts: {attemptCount}</span>
                  </div>

                  <div className="mt-auto pt-3 border-top d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                      onClick={() => openEdit(test)}
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>
                    {test.status !== "published" && (
                      <button
                        type="button"
                        className="btn btn-sm btn-success d-inline-flex align-items-center gap-1"
                        onClick={() => handleStatusChange(test, "published")}
                      >
                        <Globe size={14} />
                        <span>Publish</span>
                      </button>
                    )}
                    {test.status !== "archived" && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                        onClick={() => handleStatusChange(test, "archived")}
                      >
                        <Archive size={14} />
                        <span>Archive</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger ms-auto"
                      onClick={() => handleDelete(test)}
                      title="Delete Quiz"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Student Attempts */}
      <div className="mh-card">
        <div className="mh-card-header">
          <div className="d-flex align-items-center gap-2">
            <Award size={18} className="text-primary" />
            <h2 className="h6 fw-bold mb-0">Recent Student Quiz Results</h2>
          </div>
        </div>
        <div className="mh-card-body p-0">
          {attempts.length === 0 ? (
            <EmptyState
              icon={Award}
              title="No quiz attempts yet"
              description="Student scores and pass/fail results will appear here once they submit a quiz."
            />
          ) : (
            <div className="table-responsive">
              <table className="table mh-table mb-0">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Quiz</th>
                    <th>Score</th>
                    <th>Result</th>
                    <th>Time</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((att) => (
                    <tr key={att.id}>
                      <td>
                        <div className="small fw-medium">
                          {att.profiles?.full_name || "Student"}
                        </div>
                        <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                          {att.profiles?.student_code}
                        </div>
                      </td>
                      <td className="small">
                        {testTitleById[att.test_id] || "Quiz"}
                      </td>
                      <td className="small fw-semibold">
                        {att.score}/{att.max_score} ({att.percentage}%)
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            att.passed ? "bg-success" : "bg-danger"
                          }`}
                        >
                          {att.passed ? "Passed" : "Needs Review"}
                        </span>
                      </td>
                      <td className="small text-secondary">
                        {Math.floor((att.time_taken_seconds || 0) / 60)}m{" "}
                        {(att.time_taken_seconds || 0) % 60}s
                      </td>
                      <td className="small text-secondary">
                        {new Date(att.submitted_at).toLocaleString("en-IN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Quiz Modal */}
      {showModal && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.5)", zIndex: 1050 }}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <form onSubmit={handleSave} className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">
                  {editingId ? "Edit Quiz" : "Create Interactive Quiz"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div className="row g-2">
                  <div className="col-md-7">
                    <label className="form-label small fw-medium">Quiz Title *</label>
                    <input
                      type="text"
                      required
                      className="form-control form-control-sm"
                      placeholder="e.g. React Hooks Checkpoint"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                  </div>
                  <div className="col-md-5">
                    <label className="form-label small fw-medium">Category</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {TEST_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="form-label small fw-medium">Instructions / Description</label>
                  <textarea
                    rows={2}
                    className="form-control form-control-sm"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>

                <div className="row g-2 align-items-end">
                  <div className="col-sm-3">
                    <label className="form-label small fw-medium">Time (mins, 0=none)</label>
                    <input
                      type="number"
                      min={0}
                      max={240}
                      className="form-control form-control-sm"
                      value={form.time_limit_minutes}
                      onChange={(e) =>
                        setForm({ ...form, time_limit_minutes: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="col-sm-3">
                    <label className="form-label small fw-medium">Pass Score (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className="form-control form-control-sm"
                      value={form.passing_percentage}
                      onChange={(e) =>
                        setForm({ ...form, passing_percentage: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="col-sm-3">
                    <label className="form-label small fw-medium">Status</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <div className="col-sm-3">
                    <div className="form-check mb-1">
                      <input
                        id="allowRetake"
                        type="checkbox"
                        className="form-check-input"
                        checked={form.allow_retake}
                        onChange={(e) =>
                          setForm({ ...form, allow_retake: e.target.checked })
                        }
                      />
                      <label htmlFor="allowRetake" className="form-check-label small">
                        Allow Retakes
                      </label>
                    </div>
                  </div>
                </div>

                {/* Questions Builder */}
                <div className="border-top pt-3">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <h6 className="fw-bold mb-0">
                      Questions ({form.questions.length})
                    </h6>
                    <div className="d-flex flex-wrap gap-1">
                      <input
                        ref={modalImportRef}
                        type="file"
                        accept=".pdf,.docx,.txt,.md"
                        className="d-none"
                        onChange={(e) => handleDocumentImport(e, "append")}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-1"
                        disabled={importing}
                        onClick={() => modalImportRef.current?.click()}
                      >
                        <Upload size={13} />
                        <span>{importing ? "Importing..." : "Import PDF/DOCX"}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs btn-outline-primary btn-sm"
                        onClick={() => addQuestion("mcq")}
                      >
                        + MCQ
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs btn-outline-primary btn-sm"
                        onClick={() => addQuestion("true_false")}
                      >
                        + True/False
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs btn-outline-primary btn-sm"
                        onClick={() => addQuestion("short_answer")}
                      >
                        + Short Answer
                      </button>
                    </div>
                  </div>

                  <div className="d-flex flex-column gap-3">
                    {form.questions.map((q, idx) => (
                      <div key={q.id} className="p-3 border rounded-3 bg-light">
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                          <span className="fw-semibold small">Question {idx + 1}</span>
                          <div className="d-flex align-items-center gap-2">
                            <select
                              className="form-select form-select-sm"
                              style={{ width: "auto" }}
                              value={q.type}
                              onChange={(e) =>
                                handleQuestionTypeChange(idx, e.target.value)
                              }
                            >
                              {QUESTION_TYPES.map((qt) => (
                                <option key={qt.value} value={qt.value}>
                                  {qt.label}
                                </option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min={1}
                              max={20}
                              className="form-control form-control-sm"
                              style={{ width: 68 }}
                              title="Points"
                              value={q.points}
                              onChange={(e) =>
                                updateQuestion(idx, { points: Number(e.target.value) || 1 })
                              }
                            />
                            {form.questions.length > 1 && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => removeQuestion(idx)}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <input
                          type="text"
                          required
                          className="form-control form-control-sm mb-2"
                          placeholder="Enter question prompt..."
                          value={q.prompt}
                          onChange={(e) =>
                            updateQuestion(idx, { prompt: e.target.value })
                          }
                        />

                        {q.type === "mcq" && (
                          <div className="row g-2 mb-2">
                            {(q.options || ["", "", "", ""]).map((opt, optIdx) => (
                              <div key={optIdx} className="col-md-6">
                                <div className="input-group input-group-sm">
                                  <span className="input-group-text">
                                    <input
                                      type="radio"
                                      name={`correct_${q.id}`}
                                      checked={
                                        Boolean(opt) && q.correct_answer === opt
                                      }
                                      onChange={() =>
                                        updateQuestion(idx, { correct_answer: opt })
                                      }
                                      title="Mark as correct option"
                                    />
                                  </span>
                                  <input
                                    type="text"
                                    className="form-control"
                                    placeholder={`Option ${optIdx + 1}`}
                                    value={opt}
                                    onChange={(e) =>
                                      updateMcqOption(idx, optIdx, e.target.value)
                                    }
                                  />
                                </div>
                              </div>
                            ))}
                            <div className="col-12">
                              <small className="text-muted">
                                Select the radio button next to the correct option.
                              </small>
                            </div>
                          </div>
                        )}

                        {q.type === "true_false" && (
                          <div className="d-flex gap-3 mb-2 small">
                            {["True", "False"].map((val) => (
                              <label key={val} className="form-check-label d-flex align-items-center gap-1">
                                <input
                                  type="radio"
                                  name={`tf_${q.id}`}
                                  checked={q.correct_answer === val}
                                  onChange={() =>
                                    updateQuestion(idx, { correct_answer: val })
                                  }
                                />
                                <span>{val}</span>
                              </label>
                            ))}
                          </div>
                        )}

                        {q.type === "short_answer" && (
                          <input
                            type="text"
                            required
                            className="form-control form-control-sm mb-2"
                            placeholder="Expected exact answer (case-insensitive)..."
                            value={q.correct_answer}
                            onChange={(e) =>
                              updateQuestion(idx, { correct_answer: e.target.value })
                            }
                          />
                        )}

                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Optional explanation shown after submission..."
                          value={q.explanation || ""}
                          onChange={(e) =>
                            updateQuestion(idx, { explanation: e.target.value })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Quiz"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
