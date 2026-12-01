"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, LogIn, AlertCircle } from "lucide-react";

/**
 * Client login form for Mentor and Student accounts.
 * Public sign-up is intentionally disabled; accounts are provisioned by the mentor.
 */
export default function LoginForm() {
  const searchParams = useSearchParams();
  const inactiveParam = searchParams.get("error") === "inactive";
  const redirectParam = searchParams.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    inactiveParam
      ? "Your account is currently inactive. Please contact your mentor."
      : ""
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Invalid email or password.");
        setLoading(false);
        return;
      }

      const rolePrefix = data?.user?.role === "mentor" ? "/mentor" : "/student";
      const safeRedirect =
        redirectParam && redirectParam.startsWith(rolePrefix)
          ? redirectParam
          : data.redirectTo;

      window.location.assign(safeRedirect);
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {error && (
        <div
          className="alert alert-danger d-flex align-items-center gap-2 py-2 small"
          role="alert"
        >
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mb-3">
        <label htmlFor="email" className="form-label fw-medium small">
          Email Address
        </label>
        <div className="input-group">
          <span className="input-group-text bg-light text-secondary">
            <Mail size={16} />
          </span>
          <input
            id="email"
            type="email"
            className="form-control"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            disabled={loading}
          />
        </div>
      </div>

      <div className="mb-3">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <label htmlFor="password" className="form-label fw-medium small mb-0">
            Password
          </label>
          <Link href="/forgot-password" className="small text-primary text-decoration-none">
            Forgot password?
          </Link>
        </div>
        <div className="input-group">
          <span className="input-group-text bg-light text-secondary">
            <Lock size={16} />
          </span>
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            className="form-control"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            disabled={loading}
          />
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        className="btn btn-mh-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
        disabled={loading}
      >
        <LogIn size={16} />
        <span>{loading ? "Signing in..." : "Sign In"}</span>
      </button>
    </form>
  );
}
