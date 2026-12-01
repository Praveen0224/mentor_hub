import Link from "next/link";

/**
 * Clean empty state component for lists, tables, and dashboard sections.
 */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionHref,
  actionLabel,
}) {
  return (
    <div className="text-center py-4 px-3">
      {Icon && (
        <div
          className="d-inline-flex align-items-center justify-content-center rounded-circle mb-2"
          style={{
            width: "44px",
            height: "44px",
            backgroundColor: "var(--mh-surface-subtle)",
            color: "var(--mh-text-muted)",
          }}
        >
          <Icon size={20} />
        </div>
      )}
      <div className="fw-semibold small text-dark mb-1">{title}</div>
      {description && (
        <p className="text-muted small mb-0 mx-auto" style={{ maxWidth: "360px" }}>
          {description}
        </p>
      )}
      {actionHref && actionLabel && (
        <Link href={actionHref} className="btn btn-sm btn-mh-primary mt-3">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
