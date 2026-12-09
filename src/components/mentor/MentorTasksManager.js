"use client";

import { useState } from "react";
import {
  Plus,
  ClipboardList,
  MessageSquare,
  ExternalLink,
  Upload,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { TASK_CATEGORIES, TASK_PRIORITIES } from "@/lib/validations/task";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";

export default function MentorTasksManager({ initialAssignments, students }) {
  const [assignments, setAssignments] = useState(initialAssignments || []);
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);

  const [taskForm, setTaskForm] = useState({
    title: "",
    category: TASK_CATEGORIES[0],
    priority: "medium",
    due_date: "",
    description: "",
    reference_links_text: "",
    reference_files: [],
    student_ids: [],
  });

  const [reviewForm, setReviewForm] = useState({
    decision: "approved",
    feedback_text: "",
  });

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function refreshTasks() {
    const res = await fetch("/api/tasks");
    const data = await res.json();
    if (res.ok) setAssignments(data.assignments || []);
  }

  async function handleReferenceUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "reference");
      const res = await fetch("/api/upload/task-file", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setTaskForm((prev) => ({
          ...prev,
          reference_files: [...prev.reference_files, data.path],
        }));
      } else {
        setFeedback({ type: "danger", text: data.error || "File upload failed." });
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateTask(e) {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const links = taskForm.reference_links_text
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: taskForm.title,
          category: taskForm.category,
          priority: taskForm.priority,
          due_date: taskForm.due_date,
          description: taskForm.description,
          reference_links: links,
          reference_files: taskForm.reference_files,
          student_ids: taskForm.student_ids,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Failed to create task." });
        return;
      }

      setShowCreateModal(false);
      setTaskForm({
        title: "",
        category: TASK_CATEGORIES[0],
        priority: "medium",
        due_date: "",
        description: "",
        reference_links_text: "",
        reference_files: [],
        student_ids: [],
      });
      setFeedback({ type: "success", text: "Task created and assigned." });
      await refreshTasks();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!reviewTarget) return;
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const latestSubmissionId = reviewTarget.task_submissions?.[0]?.id || null;
      const res = await fetch(`/api/tasks/assignments/${reviewTarget.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...reviewForm,
          task_submission_id: latestSubmissionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Review failed." });
        return;
      }
      setReviewTarget(null);
      setReviewForm({ decision: "approved", feedback_text: "" });
      setFeedback({ type: "success", text: "Review feedback saved." });
      await refreshTasks();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  const filtered =
    statusFilter === "all"
      ? assignments
      : assignments.filter((a) => a.status === statusFilter);

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Task Management</h1>
          <p className="text-secondary small mb-0">
            Assign tasks, review student submissions, and provide feedback.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-mh-primary d-inline-flex align-items-center gap-2 px-3 py-2"
          onClick={() => setShowCreateModal(true)}
        >
          <Plus size={16} />
          <span>Create &amp; Assign Task</span>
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

      {/* Status Filter Pills */}
      <div className="d-flex flex-wrap gap-2">
        {["all", "assigned", "in_progress", "submitted", "revision_required", "approved"].map(
          (st) => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${
                statusFilter === st ? "btn-mh-primary" : "btn-outline-secondary"
              }`}
              onClick={() => setStatusFilter(st)}
            >
              {st.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            </button>
          )
        )}
      </div>

      {/* Assignments Table */}
      <div className="mh-card">
        <div className="mh-card-body p-0">
          {filtered.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No task assignments found"
              description="Create a task and assign it to one or more students."
            />
          ) : (
            <div className="table-responsive">
              <table className="table mh-table mb-0">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Student</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th className="text-end">Review</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="fw-semibold small">{item.tasks?.title}</div>
                        <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                          {item.tasks?.category}
                        </div>
                      </td>
                      <td className="small">{item.profiles?.full_name || "Student"}</td>
                      <td>
                        <StatusBadge status={item.tasks?.priority || "medium"} />
                      </td>
                      <td className="small text-secondary">
                        {item.tasks?.due_date || "—"}
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                          onClick={() => {
                            setReviewTarget(item);
                            setReviewForm({
                              decision:
                                item.status === "approved" ? "approved" : "revision_required",
                              feedback_text: "",
                            });
                          }}
                        >
                          <MessageSquare size={14} />
                          <span>Inspect / Review</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Task Modal */}
      {showCreateModal && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <form onSubmit={handleCreateTask} className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">Create &amp; Assign Task</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowCreateModal(false)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-medium">Task Title *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    required
                    value={taskForm.title}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, title: e.target.value })
                    }
                  />
                </div>
                <div className="row g-2">
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">Category *</label>
                    <select
                      className="form-select form-select-sm"
                      value={taskForm.category}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, category: e.target.value })
                      }
                    >
                      {TASK_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">Priority *</label>
                    <select
                      className="form-select form-select-sm"
                      value={taskForm.priority}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, priority: e.target.value })
                      }
                    >
                      {TASK_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-medium">Due Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={taskForm.due_date}
                      onChange={(e) =>
                        setTaskForm({ ...taskForm, due_date: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-medium">Instructions *</label>
                  <textarea
                    rows={3}
                    className="form-control form-control-sm"
                    required
                    value={taskForm.description}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, description: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="form-label small fw-medium">
                    Reference Links (one URL per line)
                  </label>
                  <textarea
                    rows={2}
                    className="form-control form-control-sm"
                    placeholder="https://..."
                    value={taskForm.reference_links_text}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, reference_links_text: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="form-label small fw-medium">Reference Files</label>
                  <div className="d-flex align-items-center gap-2">
                    <label className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1">
                      <Upload size={14} />
                      <span>{uploading ? "Uploading..." : "Attach File"}</span>
                      <input
                        type="file"
                        className="d-none"
                        disabled={uploading}
                        onChange={handleReferenceUpload}
                      />
                    </label>
                    <span className="text-muted small">
                      {taskForm.reference_files.length} attached
                    </span>
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-medium">
                    Assign to Students *
                  </label>
                  <div
                    className="border rounded p-2 d-flex flex-column gap-1"
                    style={{ maxHeight: "160px", overflowY: "auto" }}
                  >
                    {students.map((st) => (
                      <label
                        key={st.id}
                        className="d-flex align-items-center gap-2 small"
                        style={{ cursor: "pointer" }}
                      >
                        <input
                          type="checkbox"
                          className="form-check-input mt-0"
                          checked={taskForm.student_ids.includes(st.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setTaskForm({
                                ...taskForm,
                                student_ids: [...taskForm.student_ids, st.id],
                              });
                            } else {
                              setTaskForm({
                                ...taskForm,
                                student_ids: taskForm.student_ids.filter(
                                  (id) => id !== st.id
                                ),
                              });
                            }
                          }}
                        />
                        <span>{st.full_name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={saving}
                >
                  {saving ? "Assigning..." : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Submission Modal */}
      {reviewTarget && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content border-0 shadow">
              <div className="modal-header">
                <div>
                  <h5 className="modal-title h6 fw-bold mb-0">
                    {reviewTarget.tasks?.title}
                  </h5>
                  <div className="text-muted small">
                    Student: {reviewTarget.profiles?.full_name}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setReviewTarget(null)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div className="p-3 rounded bg-light small">
                  <div className="fw-semibold mb-1">Submissions</div>
                  {reviewTarget.task_submissions?.length === 0 ? (
                    <div className="text-muted">No submissions yet.</div>
                  ) : (
                    reviewTarget.task_submissions.map((sub) => (
                      <div key={sub.id} className="border-top pt-2 mt-2">
                        <div className="fw-semibold">
                          Attempt #{sub.attempt_number} &bull;{" "}
                          {new Date(sub.submitted_at).toLocaleString()}
                        </div>
                        <p className="mb-1">{sub.explanation}</p>
                        <div className="d-flex flex-wrap gap-2">
                          {sub.figma_url && (
                            <a
                              href={sub.figma_url}
                              target="_blank"
                              rel="noreferrer"
                              className="small text-primary d-inline-flex align-items-center gap-1"
                            >
                              <ExternalLink size={12} /> Figma
                            </a>
                          )}
                          {sub.github_url && (
                            <a
                              href={sub.github_url}
                              target="_blank"
                              rel="noreferrer"
                              className="small text-primary d-inline-flex align-items-center gap-1"
                            >
                              <ExternalLink size={12} /> GitHub
                            </a>
                          )}
                          {(sub.attachments || []).map((att) =>
                            att.url ? (
                              <a
                                key={att.path}
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="small text-primary d-inline-flex align-items-center gap-1"
                              >
                                <ExternalLink size={12} /> {att.name}
                              </a>
                            ) : null
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleReviewSubmit} className="d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-medium">Review Decision</label>
                    <select
                      className="form-select form-select-sm"
                      value={reviewForm.decision}
                      onChange={(e) =>
                        setReviewForm({ ...reviewForm, decision: e.target.value })
                      }
                    >
                      <option value="approved">Approve Task</option>
                      <option value="revision_required">Request Revision</option>
                      <option value="comment">Add Comment Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label small fw-medium">Feedback *</label>
                    <textarea
                      rows={3}
                      className="form-control form-control-sm"
                      required
                      value={reviewForm.feedback_text}
                      onChange={(e) =>
                        setReviewForm({ ...reviewForm, feedback_text: e.target.value })
                      }
                    />
                  </div>
                  <div className="d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setReviewTarget(null)}
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      className="btn btn-sm btn-mh-primary"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Submit Review"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
