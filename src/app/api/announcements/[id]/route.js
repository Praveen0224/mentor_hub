import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole } from "@/lib/auth/session";

/**
 * GET /api/announcements/[id]
 * Mentor: any. Student: published only.
 *
 * PATCH /api/announcements/[id] (mentor only)
 * Body: { title?, content?, category?, status? }
 * Setting status='published' auto-sets published_at if not set.
 * Setting status='archived' hides it from students.
 */

export async function GET(request, { params }) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { id } = await params;

  try {
    let query = supabase
      .from("announcements")
      .select("*")
      .eq("id", id);

    if (profile.role === "student") {
      query = query.eq("status", "published");
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Announcement not found." }, { status: 404 });
    }

    return NextResponse.json({ announcement: data }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load announcement." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  const { id } = await params;

  try {
    const body = await request.json();
    const updates = {};

    if (body?.title !== undefined) {
      const v = String(body.title).trim();
      if (v.length < 2)
        return NextResponse.json({ error: "Title too short." }, { status: 400 });
      updates.title = v;
    }
    if (body?.content !== undefined) {
      const v = String(body.content).trim();
      if (v.length < 5)
        return NextResponse.json({ error: "Content too short." }, { status: 400 });
      updates.content = v;
    }
    if (body?.category !== undefined) {
      updates.category = String(body.category).trim() || null;
    }
    if (body?.status !== undefined) {
      const allowed = ["draft", "published", "archived"];
      if (!allowed.includes(body.status)) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      updates.status = body.status;
      // Auto-set published_at when first publishing
      if (body.status === "published") {
        // Only set it if not already set — we'll do a fetch to check
        const { data: existing } = await supabase
          .from("announcements")
          .select("published_at")
          .eq("id", id)
          .maybeSingle();
        if (existing && !existing.published_at) {
          updates.published_at = new Date().toISOString();
        }
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No fields to update." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("announcements")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ announcement: data }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to update announcement." },
      { status: 500 }
    );
  }
}
