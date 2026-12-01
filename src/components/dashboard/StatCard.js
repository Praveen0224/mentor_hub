/**
 * Reusable KPI / metric card for Mentor and Student dashboards.
 */
export default function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = "primary",
}) {
  const toneStyles = {
    primary: { bg: "var(--mh-primary-soft)", color: "var(--mh-primary)" },
    success: { bg: "var(--mh-success-soft)", color: "var(--mh-success)" },
    warning: { bg: "var(--mh-warning-soft)", color: "var(--mh-warning)" },
    danger: { bg: "var(--mh-danger-soft)", color: "var(--mh-danger)" },
    info: { bg: "var(--mh-info-soft)", color: "var(--mh-info)" },
    neutral: { bg: "var(--mh-surface-subtle)", color: "var(--mh-text-secondary)" },
  };

  const palette = toneStyles[tone] || toneStyles.primary;

  return (
    <div className="mh-card p-3 h-100">
      <div className="d-flex align-items-start justify-content-between gap-2">
        <div>
          <div className="text-secondary small fw-medium mb-1">{label}</div>
          <div className="fs-4 fw-bold lh-1 mb-1">{value}</div>
          {sublabel && <div className="text-muted small">{sublabel}</div>}
        </div>
        {Icon && (
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
            style={{
              width: "38px",
              height: "38px",
              backgroundColor: palette.bg,
              color: palette.color,
            }}
          >
            <Icon size={18} />
          </div>
        )}
      </div>
    </div>
  );
}
