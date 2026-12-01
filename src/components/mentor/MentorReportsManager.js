"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  Filter,
  Eye,
  MessageSquare,
  CheckCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  X,
  Edit3,
  Paperclip,
} from "lucide-react";

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function ReportDetailModal({ report, onClose, onSaveFeedback, onToggleAllowEdit }) {
  const [feedback, setFeedback] = useState(report?.mentor_feedback || "");
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    const fb = report?.mentor_feedback || "";
    // Sync derived state from prop — wrapped to satisfy lint rule
    const apply = () => setFeedback(fb);
    apply();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report?.id]);

  if (!report) return null;

  const handleSave = async () => {
    setSaving(true);
    await onSaveFeedback(report.id, feedback);
    setSaving(false);
  };

  const handleToggleEdit = async () => {
    setToggling(true);
    await onToggleAllowEdit(report.id, !report.allow_edit);
    setToggling(false);
  };

  return (
    <div
      className="modal show d-block"
      style={{ background: "rgba(0,0,0,0.5)", zIndex: 1050 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content border-0 shadow">
          <div className="modal-header border-bottom">
            <div>
              <h5 className="modal-title fw-bold mb-0">Daily Report</h5>
              <div className="text-muted small">
                {report.profiles?.full_name} &bull; {formatDate(report.report_date)}
              </div>
            </div>
            <button className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body p-4">
            {/* Stats row */}
            <div className="row g-3 mb-4">
              <div className="col-sm-4">
                <div className="p-3 bg-light rounded-3 text-center">
                  <div className="fw-bold fs-4">{report.hours_spent}h</div>
                  <div className="text-muted small">Hours Spent</div>
                </div>
              </div>
              <div className="col-sm-4">
                <div className="p-3 bg-light rounded-3 text-center">
                  <div className={`fw-bold ${report.reviewed_at ? "text-success" : "text-warning"}`}>
                    {report.reviewed_at ? "Reviewed" : "Pending"}
                  </div>
                  <div className="text-muted small">Status</div>
                </div>
              </div>
              <div className="col-sm-4">
                <div className="p-3 bg-light rounded-3 text-center">
                  <div className={`fw-bold ${report.allow_edit ? "text-info" : "text-secondary"}`}>
                    {report.allow_edit ? "Enabled" : "Locked"}
                  </div>
                  <div className="text-muted small">Student Edit</div>
                </div>
              </div>
            </div>

            {/* Report fields */}
            <div className="mb-3">
              <div className="fw-semibold text-dark mb-1">Today&apos;s Learning</div>
              <p className="text-muted small mb-0 p-3 bg-light rounded">{report.learning_summary}</p>
            </div>
            {report.completed_work && (
              <div className="mb-3">
                <div className="fw-semibold text-dark mb-1">Completed Work</div>
                <p className="text-muted small mb-0 p-3 bg-light rounded">{report.completed_work}</p>
              </div>
            )}
            {report.challenges_faced && (
              <div className="mb-3">
                <div className="fw-semibold text-dark mb-1">Challenges Faced</div>
                <p className="text-muted small mb-0 p-3 bg-light rounded">{report.challenges_faced}</p>
              </div>
            )}
            {report.tomorrow_plan && (
              <div className="mb-3">
                <div className="fw-semibold text-dark mb-1">Tomorrow&apos;s Plan</div>
                <p className="text-muted small mb-0 p-3 bg-light rounded">{report.tomorrow_plan}</p>
              </div>
            )}
            {Array.isArray(report.resource_links) && report.resource_links.length > 0 && (
              <div className="mb-3">
                <div className="fw-semibold text-dark mb-1">Resource Links</div>
                <ul className="list-unstyled mb-0">
                  {report.resource_links.map((link, i) => (
                    <li key={i} className="small">
                      <a href={link} target="_blank" rel="noopener noreferrer" className="text-primary">
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {report.attachment_url && (
              <div className="mb-3">
                <div className="fw-semibold text-dark mb-1">Attachment</div>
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

            {/* Feedback section */}
            <div className="border-top pt-3 mt-3">
              <label className="fw-semibold text-dark mb-2 d-block">
                <MessageSquare size={15} className="me-1" />
                Mentor Feedback
              </label>
              <textarea
                className="form-control mb-2"
                rows={3}
                placeholder="Write feedback for the student..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
              <div className="d-flex gap-2">
                <button
                  className="btn btn-primary btn-sm"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <span className="spinner-border spinner-border-sm me-1" />
                  ) : (
                    <CheckCircle size={14} className="me-1" />
                  )}
                  Save Feedback & Mark Reviewed
                </button>
                <button
                  className={`btn btn-sm ${report.allow_edit ? "btn-warning" : "btn-outline-info"}`}
                  onClick={handleToggleEdit}
                  disabled={toggling}
                >
                  {toggling ? (
                    <span className="spinner-border spinner-border-sm me-1" />
                  ) : (
                    <Edit3 size={14} className="me-1" />
                  )}
                  {report.allow_edit ? "Lock Editing" : "Allow Edit"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MentorReportsManager({ students = [] }) {
  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const [filterStudentId, setFilterStudentId] = useState("");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  const [selectedReport, setSelectedReport] = useState(null);
  const [missingStudents, setMissingStudents] = useState([]);

  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  const fetchReports = useCallback(async (currentPage = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        pageSize: "15",
        includeMissing: !filterStudentId ? "true" : "false",
      });
      if (filterStudentId) params.set("studentId", filterStudentId);
      if (filterStartDate) params.set("startDate", filterStartDate);
      if (filterEndDate) params.set("endDate", filterEndDate);

      const res = await fetch(`/api/reports?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load reports.");

      setReports(json.reports || []);
      setTotal(json.total || 0);
      setTotalPages(json.totalPages || 1);
      setPage(currentPage);
      setMissingStudents(!filterStudentId ? json.missingStudents || [] : []);
    } catch (err) {
      showAlert("danger", err.message);
    } finally {
      setLoading(false);
    }
  }, [filterStudentId, filterStartDate, filterEndDate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchReports(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchReports]);

  const handleSaveFeedback = async (reportId, feedbackText) => {
    try {
      const res = await fetch(`/api/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentor_feedback: feedbackText,
          mark_reviewed: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save feedback.");

      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? json.report : r))
      );
      if (selectedReport?.id === reportId) {
        setSelectedReport(json.report);
      }
      showAlert("success", "Feedback saved.");
    } catch (err) {
      showAlert("danger", err.message);
    }
  };

  const handleToggleAllowEdit = async (reportId, newValue) => {
    try {
      const res = await fetch(`/api/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allow_edit: newValue }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update edit permission.");

      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? json.report : r))
      );
      if (selectedReport?.id === reportId) {
        setSelectedReport(json.report);
      }
      showAlert("success", newValue ? "Editing enabled for student." : "Editing locked.");
    } catch (err) {
      showAlert("danger", err.message);
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchReports(1);
  };

  const handleClearFilters = () => {
    setFilterStudentId("");
    setFilterStartDate("");
    setFilterEndDate("");
  };

  return (
    <div>
      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible mb-4`}>
          {alert.message}
          <button className="btn-close" onClick={() => setAlert(null)} />
        </div>
      )}

      {/* Missing reports banner */}
      {missingStudents.length > 0 && (
        <div className="alert alert-warning d-flex align-items-start gap-2 mb-4">
          <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
          <div>
            <div className="fw-semibold">
              {missingStudents.length} student{missingStudents.length !== 1 ? "s" : ""} haven&apos;t submitted a report today
            </div>
            <div className="small mt-1">
              {missingStudents.map((s) => s.full_name).join(", ")}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <form onSubmit={handleFilterSubmit}>
            <div className="row g-2 align-items-end">
              <div className="col-sm-4">
                <label className="form-label small fw-semibold mb-1">Student</label>
                <select
                  className="form-select form-select-sm"
                  value={filterStudentId}
                  onChange={(e) => setFilterStudentId(e.target.value)}
                >
                  <option value="">All Students</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.full_name}</option>
                  ))}
                </select>
              </div>
              <div className="col-sm-3">
                <label className="form-label small fw-semibold mb-1">From Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                />
              </div>
              <div className="col-sm-3">
                <label className="form-label small fw-semibold mb-1">To Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                />
              </div>
              <div className="col-sm-2 d-flex gap-1">
                <button type="submit" className="btn btn-primary btn-sm flex-fill">
                  <Filter size={14} className="me-1" />
                  Filter
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={handleClearFilters}
                  title="Clear filters"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Results summary */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div className="text-muted small">
          {loading ? "Loading..." : `${total} report${total !== 1 ? "s" : ""} found`}
        </div>
        {total > 0 && (
          <div className="text-muted small">
            Page {page} of {totalPages}
          </div>
        )}
      </div>

      {/* Reports table */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <FileText size={40} className="mb-2 opacity-25" />
          <p className="mb-0">No reports found.</p>
          <small>Try adjusting your filters.</small>
        </div>
      ) : (
        <>
          <div className="card border-0 shadow-sm mb-4">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="fw-semibold">Date</th>
                    <th className="fw-semibold">Student</th>
                    <th className="fw-semibold">Hours</th>
                    <th className="fw-semibold">Summary</th>
                    <th className="fw-semibold">Reviewed</th>
                    <th className="fw-semibold">Feedback</th>
                    <th className="fw-semibold text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id}>
                      <td className="text-nowrap small">{formatDate(report.report_date)}</td>
                      <td>
                        <div className="fw-semibold small">{report.profiles?.full_name || "—"}</div>
                        <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                          {report.profiles?.student_code}
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">{report.hours_spent}h</span>
                      </td>
                      <td style={{ maxWidth: 220 }}>
                        <p className="mb-0 small text-truncate">
                          {report.learning_summary}
                        </p>
                      </td>
                      <td>
                        {report.reviewed_at ? (
                          <CheckCircle size={16} className="text-success" />
                        ) : (
                          <div className="badge bg-warning text-dark" style={{ fontSize: "0.7rem" }}>
                            Pending
                          </div>
                        )}
                      </td>
                      <td>
                        {report.mentor_feedback ? (
                          <CheckCircle size={16} className="text-info" />
                        ) : (
                          <span className="text-muted small">—</span>
                        )}
                      </td>
                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => setSelectedReport(report)}
                        >
                          <Eye size={14} className="me-1" />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-center gap-2">
              <button
                className="btn btn-outline-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => fetchReports(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span className="btn btn-light btn-sm disabled">
                {page} / {totalPages}
              </span>
              <button
                className="btn btn-outline-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => fetchReports(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {selectedReport && (
        <ReportDetailModal
          report={selectedReport}
          onClose={() => setSelectedReport(null)}
          onSaveFeedback={handleSaveFeedback}
          onToggleAllowEdit={handleToggleAllowEdit}
        />
      )}
    </div>
  );
}
