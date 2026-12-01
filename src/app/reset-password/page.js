"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, Lock, CheckCircle2, AlertCircle } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }

      setDone(true);
      setTimeout(() => {
        router.replace("/login");
      }, 1500);
    } catch {
      setError("Unable to update password. Please request a new reset link.");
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
              <h1 className="h4 fw-bold mb-1">Set new password</h1>
              <p className="text-secondary small mb-0">
                Choose a strong password for your MentorHub account
              </p>
            </div>

            <div className="mh-card p-4">
              {done ? (
                <div className="text-center py-2">
                  <CheckCircle2 size={36} className="text-success mb-2" />
                  <h2 className="h6 fw-semibold">Password updated</h2>
                  <p className="text-secondary small mb-3">
                    Redirecting you to Sign In...
                  </p>
                  <Link href="/login" className="btn btn-mh-primary w-100">
                    Go to Sign In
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
                    <label htmlFor="new-password" className="form-label fw-medium small">
                      New Password
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-secondary">
                        <Lock size={16} />
                      </span>
                      <input
                        id="new-password"
                        type="password"
                        className="form-control"
                        placeholder="Minimum 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="confirm-password" className="form-label fw-medium small">
                      Confirm Password
                    </label>
                    <div className="input-group">
                      <span className="input-group-text bg-light text-secondary">
                        <Lock size={16} />
                      </span>
                      <input
                        id="confirm-password"
                        type="password"
                        className="form-control"
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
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
                    {loading ? "Updating..." : "Update Password"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
