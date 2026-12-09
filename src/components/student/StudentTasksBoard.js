"use client";

import { useState } from "react";
import {
  ClipboardList,
  Send,
  Upload,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Play,
} from "lucide-react";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";

export default function StudentTasksBoard({ initialAssignments }) {
  const [assignments, setAssignments] = useState(initialAssignments || []);
  const [submitTarget, setSubmitTarget] = useState(null);
  const [form, setForm] = useState({
    explanation: "",
    figma_url: "",
    github_url: "",
    attachment_paths: [],
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function refreshTasks() {
    const res = await fetch("/api/tasks");
    const data = await res.json();
    if (res.ok) setAssignments(data.assignments || []);
  }

  async function handleStartProgress(assignmentId) {
    const res = await fetch(`/api/tasks/assignments/${assignmentId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "in_progress" }),
    });
    if (res.ok) {
      await refreshTasks();
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "submission");
      const res = await fetch("/api/upload/task-file", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setForm((prev) => ({
          ...prev,
          attachment_paths: [...prev.attachment_paths, data.path],
        }));
      } else {
        setFeedback({ type: "danger", text: data.error || "File upload failed." });
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmitWork(e) {
    e.preventDefault();
    if (!submitTarget) return;
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`/api/tasks/assignments/${submitTarget.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Submission failed." });
        return;
      }
      setSubmitTarget(null);
      setForm({
        explanation: "",
        figma_url: "",
        github_url: "",
        attachment_paths: [],
      });
      setFeedback({ type: "success", text: "Work submitted for mentor review." });
      await refreshTasks();
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while submitting work." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h1 className="h4 fw-bold mb-1">My Tasks</h1>
        <p className="text-secondary small mb-0">
          View task instructions, submit completed work, and track mentor feedback.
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

      {assignments.length === 0 ? (
        <div className="mh-card p-4">
          <EmptyState
            icon={ClipboardList}
            title="No tasks assigned yet"
            description="Tasks assigned by your mentor will appear here."
          />
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {assignments.map((item) => (
            <div key={item.id} className="mh-card p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="mh-badge mh-badge-primary">
                      {item.tasks?.category}
                    </span>
                    <StatusBadge status={item.tasks?.priority || "medium"} />
                    <StatusBadge status={item.status} />
                  </div>
                  <h2 className="h6 fw-bold mb-1">{item.tasks?.title}</h2>
                </div>
                <div className="text-muted small">
                  Due: {item.tasks?.due_date || "No deadline"}
                </div>
              </div>

              <p className="text-secondary small mb-3">{item.tasks?.description}</p>

              {/* Reference Links & Files */}
              {((item.tasks?.reference_links || []).length > 0 ||
                (item.tasks?.signedReferenceFiles || []).length > 0) && (
                <div className="mb-3 d-flex flex-wrap gap-2 small">
                  {(item.tasks?.reference_links || []).map((link, idx) => (
                    <a
                      key={idx}
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                    >
                      <ExternalLink size={12} /> Reference Link
                    </a>
                  ))}
                  {(item.tasks?.signedReferenceFiles || []).map((rf) =>
                    rf.url ? (
                      <a
                        key={rf.path}
                        href={rf.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                      >
                        <ExternalLink size={12} /> {rf.name}
                      </a>
                    ) : null
                  )}
                </div>
              )}

              {/* Latest Mentor Feedback */}
              {(item.task_feedback || []).length > 0 && (
                <div className="p-3 rounded-3 bg-light border mb-3 small">
                  <div className="fw-semibold mb-1">Mentor Feedback</div>
                  {item.task_feedback.slice(0, 2).map((fb) => (
                    <div key={fb.id} className="mt-1">
                      <StatusBadge status={fb.decision} />{" "}
                      <span className="text-secondary ms-1">{fb.feedback_text}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="d-flex flex-wrap gap-2">
                {item.status === "assigned" && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                    onClick={() => handleStartProgress(item.id)}
                  >
                    <Play size={14} />
                    <span>Mark In Progress</span>
                  </button>
                )}
                {item.status !== "approved" && (
                  <button
                    type="button"
                    className="btn btn-sm btn-mh-primary d-inline-flex align-items-center gap-1"
                    onClick={() => setSubmitTarget(item)}
                  >
                    <Send size={14} />
                    <span>
                      {item.status === "revision_required" ||
                      item.task_submissions?.length > 0
                        ? "Resubmit Work"
                        : "Submit Work"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Submit Work Modal */}
      {submitTarget && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <form onSubmit={handleSubmitWork} className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">
                  Submit Work &mdash; {submitTarget.tasks?.title}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSubmitTarget(null)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-medium">Explanation *</label>
                  <textarea
                    rows={3}
                    className="form-control form-control-sm"
                    required
                    placeholder="Describe what you built or revised..."
                    value={form.explanation}
                    onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label small fw-medium">Figma Link</label>
                  <input
                    type="url"
                    className="form-control form-control-sm"
                    placeholder="https://www.figma.com/..."
                    value={form.figma_url}
                    onChange={(e) => setForm({ ...form, figma_url: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label small fw-medium">GitHub Link</label>
                  <input
                    type="url"
                    className="form-control form-control-sm"
                    placeholder="https://github.com/..."
                    value={form.github_url}
                    onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label small fw-medium">
                    Screenshots / Files
                  </label>
                  <div className="d-flex align-items-center gap-2">
                    <label className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1">
                      <Upload size={14} />
                      <span>{uploading ? "Uploading..." : "Upload File"}</span>
                      <input
                        type="file"
                        className="d-none"
                        disabled={uploading}
                        onChange={handleFileUpload}
                      />
                    </label>
                    <span className="text-muted small">
                      {form.attachment_paths.length} uploaded
                    </span>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setSubmitTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={saving}
                >
                  {saving ? "Submitting..." : "Submit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
