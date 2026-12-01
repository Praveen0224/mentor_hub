"use client";

import { useState } from "react";
import Link from "next/link";
import { GraduationCap, Mail, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const origin = window.location.origin;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${origin}/reset-password`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        setLoading(false);
        return;
      }

      setSent(true);
    } catch {
      setError("Unable to send password reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-vh-100 d-flex flex-column justify-content-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-sm-10 col-md-7 col-lg-5 col-xl-4">
            <div className="text-center mb-4">
              <div
                className="d-inline-flex align-items-center justify-content-center rounded-3 text-white mb-2"
                style={{
                  width: "40px",
                  height: "40px",
                  backgroundColor: "var(--mh-primary)",
                }}
              >
                <GraduationCap size={22} />
              </div>
              <h1 className="h4 fw-bold mb-1">Reset your password</h1>
              <p className="text-secondary small mb-0">
                Enter your account email to receive a recovery link
              </p>
            </div>

            <div className="mh-card p-4">
              {sent ? (
                <div className="text-center py-2">
                  <CheckCircle2 size={36} className="text-success mb-2" />
                  <h2 className="h6 fw-semibold">Check your inbox</h2>
                  <p className="text-secondary small mb-3">
                    If an account exists for <strong>{email}</strong>, a password
                    reset link has been sent.
                  </p>
                  <Link href="/login" className="btn btn-mh-primary w-100">
                    Back to Sign In
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  {error && (
                    <div
                      className="alert alert-danger d-flex align-items-center gap-2 py-2 small"
                      role="alert"
                    >
                      <AlertCircle size={16} />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="mb-3">
                    <label htmlFor="reset-email" className="form-label fw-medium small">
                      Email Address
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-secondary">
                        <Mail size={16} />
                      </span>
                      <input
                        id="reset-email"
                        type="email"
                        className="form-control"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-mh-primary w-100 py-2"
                    disabled={loading}
                  >
                    {loading ? "Sending..." : "Send Reset Link"}
                  </button>
                </form>
              )}
            </div>

            <div className="text-center mt-3">
              <Link
                href="/login"
                className="small text-secondary text-decoration-none d-inline-flex align-items-center gap-1"
              >
                <ArrowLeft size={14} />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
