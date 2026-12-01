import Link from "next/link";
import {
  GraduationCap,
  CheckCircle2,
  ClipboardList,
  CalendarCheck,
  BookOpen,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-vh-100 d-flex flex-column">
      <header className="bg-white border-bottom">
        <div className="container py-3 d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
              style={{
                width: "36px",
                height: "36px",
                backgroundColor: "var(--mh-primary)",
              }}
            >
              <GraduationCap size={20} />
            </div>
            <span className="fw-bold fs-5 tracking-tight">MentorHub</span>
          </div>
          <Link href="/login" className="btn btn-mh-primary px-3 py-2 d-inline-flex align-items-center gap-2">
            <span>Sign In</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </header>

      <main className="flex-grow-1 d-flex align-items-center py-5">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-9">
              <div className="mh-card p-4 p-md-5">
                <span className="mh-badge mh-badge-primary mb-3">
                  <ShieldCheck size={14} />
                  Private Mentoring Workspace
                </span>
                <h1 className="display-6 fw-bold mb-3">
                  Structured mentoring, progress tracking, and daily accountability.
                </h1>
                <p className="text-secondary fs-5 mb-4">
                  MentorHub centralizes student profiles, course sessions, attendance,
                  task reviews, and daily learning reports in one focused workspace.
                </p>

                <div className="row g-3 mb-4">
                  <div className="col-sm-6 col-md-3">
                    <div className="p-3 rounded-3 border bg-light-subtle h-100">
                      <BookOpen size={20} className="text-primary mb-2" />
                      <div className="fw-semibold small">Courses &amp; Sessions</div>
                      <div className="text-muted small">
                        Track remaining sessions from real attendance.
                      </div>
                    </div>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="p-3 rounded-3 border bg-light-subtle h-100">
                      <CalendarCheck size={20} className="text-success mb-2" />
                      <div className="fw-semibold small">Attendance</div>
                      <div className="text-muted small">
                        Session-linked present and absent records.
                      </div>
                    </div>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="p-3 rounded-3 border bg-light-subtle h-100">
                      <ClipboardList size={20} className="text-warning mb-2" />
                      <div className="fw-semibold small">Tasks &amp; Reviews</div>
                      <div className="text-muted small">
                        Submissions, feedback, and revisions.
                      </div>
                    </div>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="p-3 rounded-3 border bg-light-subtle h-100">
                      <CheckCircle2 size={20} className="text-info mb-2" />
                      <div className="fw-semibold small">Daily Reports</div>
                      <div className="text-muted small">
                        Consistent daily learning summaries.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <Link href="/login" className="btn btn-mh-primary px-4 py-2 d-inline-flex align-items-center gap-2">
                    <span>Go to Login</span>
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-top bg-white py-3">
        <div className="container text-center text-muted small">
          MentorHub &mdash; Private Student Management &amp; Learning Progress Platform
        </div>
      </footer>
    </div>
  );
}
