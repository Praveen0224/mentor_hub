/**
 * Loading skeleton for dashboard cards and tables.
 */
export default function DashboardSkeleton({ cards = 4 }) {
  return (
    <div className="placeholder-glow">
      <div className="row g-3 mb-4">
        {Array.from({ length: cards }).map((_, idx) => (
          <div key={idx} className="col-sm-6 col-xl-3">
            <div className="mh-card p-3">
              <span className="placeholder col-6 mb-2 rounded" />
              <span className="placeholder col-4 d-block fs-4 rounded" />
            </div>
          </div>
        ))}
      </div>
      <div className="row g-3">
        <div className="col-lg-7">
          <div className="mh-card p-4">
            <span className="placeholder col-4 mb-3 rounded" />
            <span className="placeholder col-12 mb-2 rounded" />
            <span className="placeholder col-10 mb-2 rounded" />
            <span className="placeholder col-8 rounded" />
          </div>
        </div>
        <div className="col-lg-5">
          <div className="mh-card p-4">
            <span className="placeholder col-5 mb-3 rounded" />
            <span className="placeholder col-12 mb-2 rounded" />
            <span className="placeholder col-9 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
