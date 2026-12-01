import { Suspense } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import LoginForm from "@/components/forms/LoginForm";

export const metadata = {
  title: "Sign In — MentorHub",
};

export default function LoginPage() {
  return (
    <div className="min-vh-100 d-flex flex-column justify-content-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-sm-10 col-md-7 col-lg-5 col-xl-4">
            <div className="text-center mb-4">
              <Link
                href="/"
                className="d-inline-flex align-items-center gap-2 text-decoration-none"
              >
                <div
                  className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
                  style={{
                    width: "40px",
                    height: "40px",
                    backgroundColor: "var(--mh-primary)",
                  }}
                >
                  <GraduationCap size={22} />
                </div>
                <span className="fw-bold fs-4 text-dark">MentorHub</span>
              </Link>
              <p className="text-secondary small mt-2 mb-0">
                Sign in with your mentor or student account
              </p>
            </div>

            <div className="mh-card p-4">
              <Suspense
                fallback={
                  <div className="text-center text-muted small py-3">
                    Loading sign-in form...
                  </div>
                }
              >
                <LoginForm />
              </Suspense>
            </div>

            <p className="text-center text-muted small mt-3 mb-0">
              Private platform &mdash; student accounts are created by the mentor.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
