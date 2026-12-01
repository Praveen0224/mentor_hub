"use client";

import { useState } from "react";
import {
  BarChart3,
  RefreshCw,
  Users,
  CalendarCheck,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  Sheet,
} from "lucide-react";

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(isoStr) {
  if (!isoStr) return "—";
  return new Date(isoStr).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function WeeklySummaryView({
  initialSummaries = [],
  initialSyncData = null,
}) {
  const [summaries, setSummaries] = useState(initialSummaries);
  const [selectedId, setSelectedId] = useState(initialSummaries[0]?.id || "");
  const [generating, setGenerating] = useState(false);
  const [alert, setAlert] = useState(null);

  const [syncData, setSyncData] = useState(initialSyncData);
  const [retryingSync, setRetryingSync] = useState(false);

  const activeSummary =
    summaries.find((s) => s.id === selectedId) || summaries[0] || null;
  const data = activeSummary?.summary_data || null;

  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 6000);
  };

  const handleGenerateCurrentWeek = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/weekly-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to generate summary.");

      const created = json.summary;
      setSummaries((prev) => {
        const filtered = prev.filter((item) => item.id !== created.id);
        return [created, ...filtered];
      });
      setSelectedId(created.id);
      showAlert("success", "Weekly summary generated from latest database records.");
    } catch (err) {
      showAlert("danger", err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleRetrySheetsSync = async () => {
    setRetryingSync(true);
    try {
      const res = await fetch("/api/sheets-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeFailed: true }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Sync retry failed.");

      const statusRes = await fetch("/api/sheets-sync");
      if (statusRes.ok) {
        const refreshed = await statusRes.json();
        setSyncData(refreshed);
      }

      if (!result.configured) {
        showAlert(
          "warning",
          result.message || "Google Sheets credentials are not configured in .env.local."
        );
      } else {
        showAlert(
          "success",
          `Processed ${result.processed} item(s): ${result.synced} synced, ${result.failed} failed.`
        );
      }
    } catch (err) {
      showAlert("danger", err.message);
    } finally {
      setRetryingSync(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible mb-0`}>
          {alert.message}
          <button
            type="button"
            className="btn-close"
            onClick={() => setAlert(null)}
          />
        </div>
      )}

      {/* Controls */}
      <div className="card border-0 shadow-sm">
        <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <label className="form-label fw-semibold mb-0 small">Week:</label>
            <select
              className="form-select form-select-sm"
              style={{ minWidth: 240 }}
              value={activeSummary?.id || ""}
              onChange={(e) => setSelectedId(e.target.value)}
              disabled={summaries.length === 0}
            >
              {summaries.length === 0 ? (
                <option value="">No summaries generated yet</option>
              ) : (
                summaries.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDate(s.week_start)} — {formatDate(s.week_end)}
                  </option>
                ))
              )}
            </select>
            {activeSummary?.generated_at && (
              <span className="text-muted small">
                Generated: {formatDateTime(activeSummary.generated_at)}
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleGenerateCurrentWeek}
            disabled={generating}
          >
            {generating ? (
              <span className="spinner-border spinner-border-sm me-2" />
            ) : (
              <RefreshCw size={14} className="me-2" />
            )}
            Generate / Refresh Current Week
          </button>
        </div>
      </div>

      {/* Summary Body */}
      {!data ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5 text-muted">
            <BarChart3 size={42} className="mb-2 opacity-25" />
            <h6 className="fw-semibold mb-1">No Weekly Summary Yet</h6>
            <p className="small mb-3">
              Weekly summaries are generated automatically every Sunday, or you can generate the current week now.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleGenerateCurrentWeek}
              disabled={generating}
            >
              Generate Current Week Summary
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Row */}
          <div className="row g-3">
            <div className="col-sm-6 col-xl-2">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="text-muted small">Active Students</span>
                    <Users size={16} className="text-primary" />
                  </div>
                  <div className="fs-4 fw-bold">{data.total_active_students}</div>
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-2">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="text-muted small">Attendance Rate</span>
                    <CalendarCheck size={16} className="text-success" />
                  </div>
                  <div className="fs-4 fw-bold">
                    {data.attendance_overview?.attendance_rate ?? 0}%
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                    {data.attendance_overview?.present ?? 0}/
                    {data.attendance_overview?.total_marked ?? 0} present
                  </div>
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-2">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="text-muted small">Reports Submitted</span>
                    <FileText size={16} className="text-info" />
                  </div>
                  <div className="fs-4 fw-bold">{data.reports_submitted}</div>
                  <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                    {data.missing_daily_reports?.length ?? 0} behind target
                  </div>
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-2">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="text-muted small">Tasks Completed</span>
                    <CheckCircle size={16} className="text-success" />
                  </div>
                  <div className="fs-4 fw-bold">{data.tasks_completed}</div>
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-2">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="text-muted small">Pending Tasks</span>
                    <Clock size={16} className="text-warning" />
                  </div>
                  <div className="fs-4 fw-bold">{data.pending_tasks}</div>
                </div>
              </div>
            </div>

            <div className="col-sm-6 col-xl-2">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="text-muted small">Overdue Tasks</span>
                    <AlertTriangle size={16} className="text-danger" />
                  </div>
                  <div className="fs-4 fw-bold text-danger">
                    {data.overdue_tasks}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Attention & Missing Reports */}
          <div className="row g-4">
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="fw-bold mb-0">
                    Students Requiring Attention (
                    {data.students_requiring_attention?.length ?? 0})
                  </h6>
                </div>
                <div className="card-body">
                  {!data.students_requiring_attention?.length ? (
                    <p className="text-muted small mb-0">
                      All active students are on track this week.
                    </p>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {data.students_requiring_attention.map((item) => (
                        <div
                          key={item.student_id}
                          className="p-2 rounded bg-warning bg-opacity-10 border border-warning border-opacity-25"
                        >
                          <div className="fw-semibold small">
                            {item.full_name}{" "}
                            <span className="text-muted">({item.student_code})</span>
                          </div>
                          <div className="small text-muted">
                            {item.reasons.join(" · ")}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="fw-bold mb-0">
                    Missing Daily Reports ({data.missing_daily_reports?.length ?? 0})
                  </h6>
                </div>
                <div className="card-body">
                  {!data.missing_daily_reports?.length ? (
                    <p className="text-muted small mb-0">
                      All active students met the weekday report target (
                      {data.expected_weekday_reports_per_student} days).
                    </p>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {data.missing_daily_reports.map((item) => (
                        <div
                          key={item.student_id}
                          className="d-flex justify-content-between align-items-center small py-2 border-bottom"
                        >
                          <div>
                            <span className="fw-semibold">{item.full_name}</span>{" "}
                            <span className="text-muted">({item.student_code})</span>
                          </div>
                          <span className="badge bg-warning text-dark">
                            {item.submitted}/{item.expected} submitted
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Per-student Activity Table */}
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-bottom py-3">
              <h6 className="fw-bold mb-0">Weekly Student Activity</h6>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Student</th>
                    <th>Attendance</th>
                    <th>Reports</th>
                    <th>Hours Logged</th>
                    <th>Tasks Completed</th>
                    <th>Overdue</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.weekly_student_activity || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-muted py-4 small">
                        No active students found.
                      </td>
                    </tr>
                  ) : (
                    data.weekly_student_activity.map((s) => (
                      <tr key={s.student_id}>
                        <td>
                          <div className="fw-semibold small">{s.full_name}</div>
                          <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                            {s.student_code}
                          </div>
                        </td>
                        <td className="small">
                          {s.attendance_rate !== null ? (
                            <span>
                              {s.attendance_present}/{s.attendance_total} ({s.attendance_rate}%)
                            </span>
                          ) : (
                            <span className="text-muted">No sessions</span>
                          )}
                        </td>
                        <td className="small">{s.reports_submitted}</td>
                        <td className="small">{s.hours_logged}h</td>
                        <td className="small">{s.tasks_completed}</td>
                        <td className="small">
                          {s.overdue_tasks > 0 ? (
                            <span className="badge bg-danger">{s.overdue_tasks}</span>
                          ) : (
                            <span className="text-muted">0</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Google Sheets Sync Queue Status */}
      {syncData && (
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="d-flex align-items-center gap-2">
              <Sheet size={18} className="text-success" />
              <h6 className="fw-bold mb-0">Google Sheets Synchronization</h6>
              <span
                className={`badge ${
                  syncData.configured ? "bg-success" : "bg-secondary"
                }`}
              >
                {syncData.configured ? "Configured" : "Not Configured"}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline-success btn-sm"
              onClick={handleRetrySheetsSync}
              disabled={retryingSync}
            >
              {retryingSync ? (
                <span className="spinner-border spinner-border-sm me-1" />
              ) : (
                <RefreshCw size={14} className="me-1" />
              )}
              Retry Pending / Failed Syncs
            </button>
          </div>
          <div className="card-body">
            <div className="d-flex flex-wrap gap-3 mb-3 small">
              <span>
                Synced: <strong className="text-success">{syncData.counts?.synced ?? 0}</strong>
              </span>
              <span>
                Pending: <strong className="text-warning">{syncData.counts?.pending ?? 0}</strong>
              </span>
              <span>
                Failed: <strong className="text-danger">{syncData.counts?.failed ?? 0}</strong>
              </span>
            </div>
            {syncData.logs?.length > 0 && (
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Entity</th>
                      <th>Action</th>
                      <th>Status</th>
                      <th>Retries</th>
                      <th>Last Error</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {syncData.logs.slice(0, 8).map((log) => (
                      <tr key={log.id}>
                        <td className="small">{log.entity_type}</td>
                        <td className="small">{log.action}</td>
                        <td>
                          <span
                            className={`badge bg-${
                              log.status === "synced"
                                ? "success"
                                : log.status === "failed"
                                  ? "danger"
                                  : "warning text-dark"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="small">{log.retry_count}</td>
                        <td className="small text-danger text-truncate" style={{ maxWidth: 260 }}>
                          {log.last_error || "—"}
                        </td>
                        <td className="small text-muted">
                          {formatDateTime(log.updated_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
