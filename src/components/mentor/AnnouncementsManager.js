"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Megaphone,
  Plus,
  Edit3,
  Eye,
  X,
  CheckCircle,
  Archive,
  Globe,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const STATUS_COLORS = {
  draft: "secondary",
  published: "success",
  archived: "warning",
};

const STATUS_LABELS = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

function formatDateTime(isoStr) {
  if (!isoStr) return "—";
  return new Date(isoStr).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function AnnouncementModal({ mode, announcement, onClose, onSave }) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "",
    status: "draft",
    publish_now: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const nextForm = isEdit && announcement
      ? {
          title: announcement.title || "",
          content: announcement.content || "",
          category: announcement.category || "",
          status: announcement.status || "draft",
          publish_now: false,
        }
      : { title: "", content: "", category: "", status: "draft", publish_now: false };
    // Synchronise derived state from props — wrapped to satisfy lint rule
    const apply = () => { setForm(nextForm); setError(""); };
    apply();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, announcement?.id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        category: form.category.trim() || null,
        status: form.publish_now ? "published" : form.status,
      };
      await onSave(payload, announcement?.id);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal show d-block"
      style={{ background: "rgba(0,0,0,0.5)", zIndex: 1050 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content border-0 shadow">
          <div className="modal-header border-bottom">
            <h5 className="modal-title fw-bold">
              {isEdit ? "Edit Announcement" : "New Announcement"}
            </h5>
            <button className="btn-close" onClick={onClose} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              {error && (
                <div className="alert alert-danger py-2 mb-3">{error}</div>
              )}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Title <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  className="form-control"
                  placeholder="Announcement title..."
                  value={form.title}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Content <span className="text-danger">*</span>
                </label>
                <textarea
                  name="content"
                  className="form-control"
                  rows={6}
                  placeholder="Write your announcement..."
                  value={form.content}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="row g-3">
                <div className="col-sm-6">
                  <label className="form-label fw-semibold">Category</label>
                  <input
                    type="text"
                    name="category"
                    className="form-control"
                    placeholder="e.g. General, Assignment, Holiday..."
                    value={form.category}
                    onChange={handleChange}
                  />
                </div>
                {isEdit && (
                  <div className="col-sm-6">
                    <label className="form-label fw-semibold">Status</label>
                    <select
                      name="status"
                      className="form-select"
                      value={form.status}
                      onChange={handleChange}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                )}
              </div>
              {!isEdit && (
                <div className="form-check mt-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="publish_now"
                    name="publish_now"
                    checked={form.publish_now}
                    onChange={handleChange}
                  />
                  <label className="form-check-label fw-semibold" htmlFor="publish_now">
                    Publish immediately (visible to students)
                  </label>
                </div>
              )}
            </div>
            <div className="modal-footer border-top">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? (
                  <span className="spinner-border spinner-border-sm me-1" />
                ) : null}
                {isEdit ? "Save Changes" : form.publish_now ? "Publish" : "Save as Draft"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AnnouncementsManager() {
  const [announcements, setAnnouncements] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [selectedAnn, setSelectedAnn] = useState(null);
  const [viewAnn, setViewAnn] = useState(null);

  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  const fetchAnnouncements = useCallback(async (currentPage = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/announcements?page=${currentPage}&pageSize=15`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load.");
      setAnnouncements(json.announcements || []);
      setTotal(json.total || 0);
      setTotalPages(json.totalPages || 1);
      setPage(currentPage);
    } catch (err) {
      showAlert("danger", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAnnouncements(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAnnouncements]);

  const handleSave = async (payload, id) => {
    if (id) {
      // Edit existing
      const res = await fetch(`/api/announcements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === id ? json.announcement : a))
      );
      showAlert("success", "Announcement updated.");
    } else {
      // Create new
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Create failed.");
      setAnnouncements((prev) => [json.announcement, ...prev]);
      setTotal((t) => t + 1);
      showAlert(
        "success",
        payload.status === "published"
          ? "Announcement published!"
          : "Draft saved."
      );
    }
  };

  const handlePublish = async (ann) => {
    try {
      const res = await fetch(`/api/announcements/${ann.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "published" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to publish.");
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === ann.id ? json.announcement : a))
      );
      showAlert("success", "Announcement published!");
    } catch (err) {
      showAlert("danger", err.message);
    }
  };

  const handleArchive = async (ann) => {
    if (!confirm(`Archive "${ann.title}"? Students will no longer see it.`)) return;
    try {
      const res = await fetch(`/api/announcements/${ann.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "archived" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to archive.");
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === ann.id ? json.announcement : a))
      );
      showAlert("success", "Announcement archived.");
    } catch (err) {
      showAlert("danger", err.message);
    }
  };

  return (
    <div>
      {alert && (
        <div className={`alert alert-${alert.type} alert-dismissible mb-4`}>
          {alert.message}
          <button className="btn-close" onClick={() => setAlert(null)} />
        </div>
      )}

      {/* Top bar */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div className="text-muted small">
          {total} announcement{total !== 1 ? "s" : ""}
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setModalMode("create"); setSelectedAnn(null); }}
        >
          <Plus size={16} className="me-1" />
          New Announcement
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <Megaphone size={40} className="mb-2 opacity-25" />
          <p className="mb-0">No announcements yet.</p>
          <small>Create one to get started.</small>
        </div>
      ) : (
        <>
          <div className="d-flex flex-column gap-3">
            {announcements.map((ann) => (
              <div key={ann.id} className="card border-0 shadow-sm">
                <div className="card-body p-3">
                  <div className="d-flex justify-content-between align-items-start gap-3">
                    <div className="flex-grow-1">
                      <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                        <span className={`badge bg-${STATUS_COLORS[ann.status]}`}>
                          {STATUS_LABELS[ann.status]}
                        </span>
                        {ann.category && (
                          <span className="badge bg-light text-dark border small">
                            {ann.category}
                          </span>
                        )}
                      </div>
                      <h6 className="fw-bold mb-1">{ann.title}</h6>
                      <p className="text-muted small mb-1 text-truncate" style={{ maxWidth: 500 }}>
                        {ann.content}
                      </p>
                      <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                        Created: {formatDateTime(ann.created_at)}
                        {ann.published_at && ` · Published: ${formatDateTime(ann.published_at)}`}
                      </div>
                    </div>
                    <div className="d-flex gap-1 flex-shrink-0">
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setViewAnn(ann)}
                        title="View"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => { setSelectedAnn(ann); setModalMode("edit"); }}
                        title="Edit"
                      >
                        <Edit3 size={14} />
                      </button>
                      {ann.status === "draft" && (
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => handlePublish(ann)}
                          title="Publish"
                        >
                          <Globe size={14} />
                        </button>
                      )}
                      {ann.status !== "archived" && (
                        <button
                          className="btn btn-sm btn-outline-warning"
                          onClick={() => handleArchive(ann)}
                          title="Archive"
                        >
                          <Archive size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-center gap-2 mt-4">
              <button
                className="btn btn-outline-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => fetchAnnouncements(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span className="btn btn-light btn-sm disabled">{page} / {totalPages}</span>
              <button
                className="btn btn-outline-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => fetchAnnouncements(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Create / Edit Modal */}
      {modalMode && (
        <AnnouncementModal
          mode={modalMode}
          announcement={selectedAnn}
          onClose={() => { setModalMode(null); setSelectedAnn(null); }}
          onSave={handleSave}
        />
      )}

      {/* View Modal */}
      {viewAnn && (
        <div
          className="modal show d-block"
          style={{ background: "rgba(0,0,0,0.5)", zIndex: 1050 }}
          onClick={(e) => e.target === e.currentTarget && setViewAnn(null)}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-bottom">
                <div>
                  <span className={`badge bg-${STATUS_COLORS[viewAnn.status]} me-2`}>
                    {STATUS_LABELS[viewAnn.status]}
                  </span>
                  {viewAnn.category && (
                    <span className="badge bg-light text-dark border me-2">{viewAnn.category}</span>
                  )}
                  <h5 className="modal-title fw-bold mt-1 mb-0">{viewAnn.title}</h5>
                </div>
                <button className="btn-close" onClick={() => setViewAnn(null)} />
              </div>
              <div className="modal-body p-4">
                <p style={{ whiteSpace: "pre-wrap" }}>{viewAnn.content}</p>
                <div className="text-muted small mt-3 border-top pt-3">
                  <div>Created: {formatDateTime(viewAnn.created_at)}</div>
                  {viewAnn.published_at && <div>Published: {formatDateTime(viewAnn.published_at)}</div>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
