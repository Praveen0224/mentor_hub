"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

/**
 * Reusable sign-out button that clears session cookies via /api/auth/logout.
 */
export default function LogoutButton({ className = "btn btn-outline-secondary btn-sm" }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`${className} d-inline-flex align-items-center gap-2`}
    >
      <LogOut size={15} />
      <span>{loading ? "Signing out..." : "Sign Out"}</span>
    </button>
  );
}
