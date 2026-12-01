const STATUS_MAP = {
  active: { label: "Active", cls: "mh-badge-success" },
  inactive: { label: "Inactive", cls: "mh-badge-neutral" },
  present: { label: "Present", cls: "mh-badge-success" },
  absent: { label: "Absent", cls: "mh-badge-danger" },
  assigned: { label: "Assigned", cls: "mh-badge-neutral" },
  in_progress: { label: "In Progress", cls: "mh-badge-primary" },
  submitted: { label: "Submitted", cls: "mh-badge-warning" },
  revision_required: { label: "Revision Required", cls: "mh-badge-danger" },
  approved: { label: "Approved", cls: "mh-badge-success" },
  low: { label: "Low", cls: "mh-badge-neutral" },
  medium: { label: "Medium", cls: "mh-badge-warning" },
  high: { label: "High", cls: "mh-badge-danger" },
  published: { label: "Published", cls: "mh-badge-success" },
  draft: { label: "Draft", cls: "mh-badge-neutral" },
  archived: { label: "Archived", cls: "mh-badge-neutral" },
  completed: { label: "Completed", cls: "mh-badge-success" },
  dropped: { label: "Dropped", cls: "mh-badge-danger" },
};

/**
 * Semantic status pill badge.
 */
export default function StatusBadge({ status }) {
  const key = typeof status === "string" ? status.toLowerCase() : "";
  const config = STATUS_MAP[key] || {
    label: status || "Unknown",
    cls: "mh-badge-neutral",
  };

  return <span className={`mh-badge ${config.cls}`}>{config.label}</span>;
}
