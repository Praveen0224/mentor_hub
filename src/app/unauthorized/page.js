import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { getCurrentUserWithProfile, getRoleDashboardPath } from "@/lib/auth/session";

export const metadata = {
  title: "Unauthorized — MentorHub",
};

async function UnauthorizedAction() {
  let backHref = "/login";
  let label = "Go to Sign In";

  try {
    const { profile } = await getCurrentUserWithProfile();
    if (profile) {
      backHref = getRoleDashboardPath(profile.role);
      label = "Return to Dashboard";
    }
  } catch {
    // Fallback to /login if session check fails
  }

  return (
    <Link
      href={backHref}
      className="btn btn-mh-primary d-inline-flex align-items-center gap-2 px-4"
    >
      <ArrowLeft size={16} />
      <span>{label}</span>
    </Link>
  );
}

export default function UnauthorizedPage() {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="mh-card p-4 p-md-5 text-center">
              <div
                className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                style={{
                  width: "56px",
                  height: "56px",
                  backgroundColor: "var(--mh-danger-soft)",
                  color: "var(--mh-danger)",
                }}
              >
                <ShieldAlert size={28} />
              </div>
              <h1 className="h4 fw-bold mb-2">Access Denied</h1>
              <p className="text-secondary mb-4">
                You do not have permission to view this page. MentorHub enforces
                strict role-based access control.
              </p>
              <Suspense
                fallback={
                  <Link
                    href="/login"
                    className="btn btn-mh-primary d-inline-flex align-items-center gap-2 px-4"
                  >
                    <ArrowLeft size={16} />
                    <span>Go to Sign In</span>
                  </Link>
                }
              >
                <UnauthorizedAction />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
