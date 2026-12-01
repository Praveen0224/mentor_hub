"use client";

import { useState, useEffect } from "react";
import {
  Megaphone,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

function formatDateTime(isoStr) {
  if (!isoStr) return "";
  return new Date(isoStr).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function AnnouncementCard({ ann }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = ann.content && ann.content.length > 200;

  return (
    <div className="card border-0 shadow-sm mb-3">
      <div className="card-body p-4">
        <div className="d-flex justify-content-between align-items-start gap-2">
          <div className="flex-grow-1">
            <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
              {ann.category && (
                <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25">
                  {ann.category}
                </span>
              )}
              <span className="text-muted small">{formatDateTime(ann.published_at)}</span>
            </div>
            <h6 className="fw-bold mb-2">{ann.title}</h6>
            <p
              className="text-muted mb-0"
              style={{
                whiteSpace: "pre-wrap",
                overflow: "hidden",
                maxHeight: !isLong || expanded ? "none" : "80px",
              }}
            >
              {ann.content}
            </p>
            {isLong && (
              <button
                className="btn btn-link btn-sm text-primary p-0 mt-1"
                onClick={() => setExpanded((p) => !p)}
              >
                {expanded ? (
                  <>
                    <ChevronUp size={14} className="me-1" />
                    Show less
                  </>
                ) : (
                  <>
                    <ChevronDown size={14} className="me-1" />
                    Read more
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudentAnnouncementsClient() {
  const [announcements, setAnnouncements] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPage = async (p) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/announcements?page=${p}&pageSize=10`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load.");
      setAnnouncements(json.announcements || []);
      setTotal(json.total || 0);
      setTotalPages(json.totalPages || 1);
      setPage(p);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/announcements?page=1&pageSize=10");
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load.");
        if (cancelled) return;
        setAnnouncements(json.announcements || []);
        setTotal(json.total || 0);
        setTotalPages(json.totalPages || 1);
        setPage(1);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="text-center py-5 text-muted">
          <Megaphone size={40} className="mb-2 opacity-25" />
          <p className="mb-0">No announcements yet.</p>
          <small>Check back later for updates from your mentor.</small>
        </div>
      ) : (
        <>
          <div className="text-muted small mb-3">
            {total} announcement{total !== 1 ? "s" : ""}
          </div>
          {announcements.map((ann) => (
            <AnnouncementCard key={ann.id} ann={ann} />
          ))}

          {totalPages > 1 && (
            <div className="d-flex justify-content-center gap-2 mt-4">
              <button
                className="btn btn-outline-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => fetchPage(page - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span className="btn btn-light btn-sm disabled">{page} / {totalPages}</span>
              <button
                className="btn btn-outline-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => fetchPage(page + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
