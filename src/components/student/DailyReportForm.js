"use client";

import { useState, useCallback } from "react";
import {
  FileText,
  Clock,
  Link as LinkIcon,
  Paperclip,
  CheckCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Edit3,
  MessageSquare,
} from "lucide-react";

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function todayISO() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

const EMPTY_FORM = {
  report_date: todayISO(),
  learning_summary: "",
  completed_work: "",
  hours_spent: "",
  challenges_faced: "",
  tomorrow_plan: "",
  resource_links: "",
  attachment_path: null,
};

function ReportHistoryCard({ report, onEdit }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card border-0 shadow-sm mb-3">
      <div className="card-body p-3">
        <div className="d-flex justify-content-between align-items-start">
          <div>
            <div className="fw-semibold text-dark">{formatDate(report.report_date)}</div>
            <small className="text-muted">
              {report.hours_spent}h spent &bull;{" "}
              {report.reviewed_at ? (
                <span className="text-success">Reviewed</span>
              ) : (
                <span className="text-warning">Pending review</span>
              )}
              {report.allow_edit && (
                <span className="badge bg-info ms-2 text-dark" style={{ fontSize: "0.7rem" }}>
                  Edit allowed
                </span>
              )}
            </small>
          </div>
          <div className="d-flex gap-2">
            {report.allow_edit && (
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={() => onEdit(report)}
              >
                <Edit3 size={14} className="me-1" />
                Edit
              </button>
            )}
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setExpanded((p) => !p)}
            >
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        {expanded && (
          <div className="mt-3 border-top pt-3">
            <div className="mb-2">
              <div className="text-muted small fw-semibold mb-1">Today&apos;s Learning</div>
              <p className="mb-0 small">{report.learning_summary}</p>
            </div>
            {report.completed_work && (
              <div className="mb-2">
                <div className="text-muted small fw-semibold mb-1">Completed Work</div>
                <p className="mb-0 small">{report.completed_work}</p>
              </div>
            )}
            {report.challenges_faced && (
              <div className="mb-2">
                <div className="text-muted small fw-semibold mb-1">Challenges</div>
                <p className="mb-0 small">{report.challenges_faced}</p>
              </div>
            )}
            {report.tomorrow_plan && (
              <div className="mb-2">
                <div className="text-muted small fw-semibold mb-1">Tomorrow&apos;s Plan</div>
                <p className="mb-0 small">{report.tomorrow_plan}</p>
              </div>
            )}
            {Array.isArray(report.resource_links) && report.resource_links.length > 0 && (
              <div className="mb-2">
                <div className="text-muted small fw-semibold mb-1">Resources</div>
                <ul className="list-unstyled mb-0">
                  {report.resource_links.map((link, i) => (
                    <li key={i}>
                      <a href={link} target="_blank" rel="noopener noreferrer" className="small text-primary">
                        <LinkIcon size={12} className="me-1" />
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {report.attachment_url && (
              <div className="mb-2">
                <div className="text-muted small fw-semibold mb-1">Attachment</div>
                <a
                  href={report.attachment_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-outline-secondary"
                >
                  <Paperclip size={13} className="me-1" />
                  View Attachment
                </a>
              </div>
            )}
            {report.mentor_feedback && (
              <div className="mt-3 p-2 bg-info bg-opacity-10 rounded border border-info border-opacity-25">
                <div className="d-flex gap-2">
                  <MessageSquare size={16} className="text-info flex-shrink-0 mt-1" />
                  <div>
                    <div className="small fw-semibold text-info mb-1">Mentor Feedback</div>
                    <p className="mb-0 small">{report.mentor_feedback}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DailyReportForm({ initialReports = [] }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [alertFile, setAlertFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(null);
  const [reports, setReports] = useState(initialReports);

  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 6000);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditReport = (report) => {
    setEditingId(report.id);
    setForm({
      report_date: report.report_date,
      learning_summary: report.learning_summary || "",
      completed_work: report.completed_work || "",
      hours_spent: report.hours_spent != null ? String(report.hours_spent) : "",
      challenges_faced: report.challenges_faced || "",
      tomorrow_plan: report.tomorrow_plan || "",
      resource_links: Array.isArray(report.resource_links)
        ? report.resource_links.join("\n")
        : "",
      attachment_path: report.attachment_path || null,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setAlertFile(null);
  };

  const handleFileChange = (e) => {
    setAlertFile(e.target.files[0] || null);
  };

  const uploadAttachment = useCallback(async (file) => {
    if (!file) return null;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/report-attachment", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed.");
      return json.path;
    } finally {
      setUploading(false);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setAlert(null);

    try {
      let attachmentPath = form.attachment_path;
      if (alertFile) {
        attachmentPath = await uploadAttachment(alertFile);
      }

      const resourceLinks = form.resource_links
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      const payload = {
        report_date: form.report_date,
        learning_summary: form.learning_summary,
        completed_work: form.completed_work,
        hours_spent: Number(form.hours_spent) || 0,
        challenges_faced: form.challenges_faced || null,
        tomorrow_plan: form.tomorrow_plan || null,
        resource_links: resourceLinks,
        attachment_path: attachmentPath || null,
      };

      let res, json;

      if (editingId) {
        res = await fetch(`/api/reports/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        json = await res.json();
        if (!res.ok) throw new Error(json.error || "Update failed.");

        setReports((prev) =>
          prev.map((r) => (r.id === editingId ? json.report : r))
        );
        showAlert("success", "Report updated successfully!");
        setEditingId(null);
      } else {
        res = await fetch("/api/reports", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        json = await res.json();
        if (res.status === 409) {
          showAlert(
            "warning",
            json.error ||
              "A report for this date already exists. If your mentor enabled editing, it will appear in history."
          );
          setSubmitting(false);
          return;
        }
        if (!res.ok) throw new Error(json.error || "Submission failed.");

        setReports((prev) => [json.report, ...prev]);
        showAlert("success", "Daily report submitted successfully!");
      }

      setForm(EMPTY_FORM);
      setAlertFile(null);
    } catch (err) {
      showAlert("danger", err.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="row g-4">
      {/* Form column */}
      <div className="col-lg-7">
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-bottom py-3">
            <div className="d-flex align-items-center gap-2">
              <FileText size={20} className="text-primary" />
              <h5 className="mb-0 fw-semibold">
                {editingId ? "Edit Daily Report" : "Submit Daily Report"}
              </h5>
            </div>
          </div>
          <div className="card-body p-4">
            {alert && (
              <div className={`alert alert-${alert.type} alert-dismissible mb-4`} role="alert">
                {alert.type === "success" ? (
                  <CheckCircle size={16} className="me-2" />
                ) : (
                  <AlertCircle size={16} className="me-2" />
                )}
                {alert.message}
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setAlert(null)}
                />
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Report Date */}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Report Date <span className="text-danger">*</span>
                </label>
                <input
                  type="date"
                  name="report_date"
                  className="form-control"
                  value={form.report_date}
                  onChange={handleChange}
                  max={todayISO()}
                  required
                  disabled={!!editingId}
                />
                {editingId && (
                  <div className="form-text text-muted">
                    Date cannot be changed when editing.
                  </div>
                )}
              </div>

              {/* Learning Summary */}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Today&apos;s Learning Summary <span className="text-danger">*</span>
                </label>
                <textarea
                  name="learning_summary"
                  className="form-control"
                  rows={4}
                  placeholder="What did you learn today? Summarize the key concepts, topics, or skills..."
                  value={form.learning_summary}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Completed Work */}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Completed Work <span className="text-danger">*</span>
                </label>
                <textarea
                  name="completed_work"
                  className="form-control"
                  rows={3}
                  placeholder="What tasks, assignments, or projects did you complete today?"
                  value={form.completed_work}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Hours Spent */}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  <Clock size={15} className="me-1" />
                  Hours Spent <span className="text-danger">*</span>
                </label>
                <input
                  type="number"
                  name="hours_spent"
                  className="form-control"
                  style={{ maxWidth: 160 }}
                  min="0"
                  max="24"
                  step="0.5"
                  placeholder="e.g. 3.5"
                  value={form.hours_spent}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Challenges */}
              <div className="mb-3">
                <label className="form-label fw-semibold">Challenges Faced</label>
                <textarea
                  name="challenges_faced"
                  className="form-control"
                  rows={2}
                  placeholder="Any difficulties, blockers, or areas of confusion?"
                  value={form.challenges_faced}
                  onChange={handleChange}
                />
              </div>

              {/* Tomorrow Plan */}
              <div className="mb-3">
                <label className="form-label fw-semibold">Tomorrow&apos;s Plan</label>
                <textarea
                  name="tomorrow_plan"
                  className="form-control"
                  rows={2}
                  placeholder="What do you plan to work on tomorrow?"
                  value={form.tomorrow_plan}
                  onChange={handleChange}
                />
              </div>

              {/* Resource Links */}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  <LinkIcon size={15} className="me-1" />
                  Resource Links
                </label>
                <textarea
                  name="resource_links"
                  className="form-control"
                  rows={2}
                  placeholder="Paste URLs — one per line (articles, videos, docs, etc.)"
                  value={form.resource_links}
                  onChange={handleChange}
                />
                <div className="form-text">One URL per line.</div>
              </div>

              {/* File Attachment */}
              <div className="mb-4">
                <label className="form-label fw-semibold">
                  <Paperclip size={15} className="me-1" />
                  Attachment (Optional)
                </label>
                <input
                  type="file"
                  className="form-control"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.webp,.zip"
                  onChange={handleFileChange}
                />
                <div className="form-text">
                  Max 10 MB. Accepted: PDF, Word, PPT, images, ZIP.
                </div>
                {form.attachment_path && !alertFile && (
                  <div className="mt-1">
                    <small className="text-muted">Existing attachment will be kept unless you upload a new file.</small>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || uploading}
                >
                  {submitting || uploading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      {uploading ? "Uploading..." : "Submitting..."}
                    </>
                  ) : editingId ? (
                    "Update Report"
                  ) : (
                    "Submit Report"
                  )}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={handleCancelEdit}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* History column */}
      <div className="col-lg-5">
        <div className="d-flex align-items-center gap-2 mb-3">
          <FileText size={20} className="text-secondary" />
          <h5 className="mb-0 fw-semibold">Recent Reports</h5>
          {reports.length > 0 && (
            <span className="badge bg-secondary rounded-pill ms-1">{reports.length}</span>
          )}
        </div>

        {reports.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <FileText size={40} className="mb-2 opacity-25" />
            <p className="mb-0">No reports submitted yet.</p>
            <small>Your submitted reports will appear here.</small>
          </div>
        ) : (
          reports.map((report) => (
            <ReportHistoryCard
              key={report.id}
              report={report}
              onEdit={handleEditReport}
            />
          ))
        )}
      </div>
    </div>
  );
}
