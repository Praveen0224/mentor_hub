import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

/**
 * Next.js 16 Proxy (formerly middleware.js):
 * Refreshes Supabase auth session cookies and enforces route-level protection
 * and role-based redirects for /mentor/*, /student/*, and /login.
 */
export async function proxy(request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isMentorRoute = pathname.startsWith("/mentor");
  const isStudentRoute = pathname.startsWith("/student");
  const isLoginRoute = pathname === "/login";

  if ((isMentorRoute || isStudentRoute) && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (isMentorRoute || isStudentRoute || isLoginRoute)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", user.id)
      .single();

    if (!profile || profile.status !== "active") {
      if (isMentorRoute || isStudentRoute) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("error", "inactive");
        return NextResponse.redirect(loginUrl);
      }
      return response;
    }

    if (isLoginRoute) {
      const target =
        profile.role === "mentor" ? "/mentor/dashboard" : "/student/dashboard";
      return NextResponse.redirect(new URL(target, request.url));
    }

    if (isMentorRoute && profile.role !== "mentor") {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    if (isStudentRoute && profile.role !== "student") {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
