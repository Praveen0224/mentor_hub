import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Returns the default dashboard path for a given user role.
 */
export function getRoleDashboardPath(role) {
  return role === "mentor" ? "/mentor/dashboard" : "/student/dashboard";
}

/**
 * Retrieves the currently authenticated Supabase user and their profile row.
 * Always verifies the JWT with supabase.auth.getUser() on the server.
 */
export async function getCurrentUserWithProfile() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { supabase, user: null, profile: null };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "id, role, full_name, email, phone_number, qualification, college_name, department, photo_path, student_code, joining_date, status"
    )
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return { supabase, user, profile: null };
  }

  return { supabase, user, profile };
}

/**
 * Server Component guard: ensures user is authenticated and active.
 */
export async function requireAuth() {
  const { supabase, user, profile } = await getCurrentUserWithProfile();

  if (!user || !profile) {
    redirect("/login");
  }

  if (profile.status !== "active") {
    redirect("/login?error=inactive");
  }

  return { supabase, user, profile };
}

/**
 * Server Component guard: ensures user has the required role ('mentor' | 'student').
 */
export async function requireRole(allowedRole) {
  const context = await requireAuth();

  if (context.profile.role !== allowedRole) {
    redirect("/unauthorized");
  }

  return context;
}

/**
 * API Route Handler guard: verifies authentication and active status.
 * Never trusts client-supplied user IDs or roles.
 */
export async function requireApiAuth() {
  const { supabase, user, profile } = await getCurrentUserWithProfile();

  if (!user || !profile) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (profile.status !== "active") {
    return {
      errorResponse: NextResponse.json(
        { error: "Account is inactive. Contact your mentor." },
        { status: 403 }
      ),
    };
  }

  return { supabase, user, profile, errorResponse: null };
}

/**
 * API Route Handler guard: verifies authentication, active status, and role.
 */
export async function requireApiRole(allowedRole) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) {
    return auth;
  }

  if (auth.profile.role !== allowedRole) {
    return {
      errorResponse: NextResponse.json(
        { error: "Forbidden: insufficient permissions." },
        { status: 403 }
      ),
    };
  }

  return auth;
}
