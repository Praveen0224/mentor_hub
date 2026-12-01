import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole } from "@/lib/auth/session";

/**
 * GET /api/announcements
 * Mentor: all announcements ordered by created_at DESC.
 * Student: published announcements only, ordered by published_at DESC.
 *
 * POST /api/announcements (mentor only)
 * Body: { title, content, category?, status }
 * status = 'draft' | 'published'
 */

export async function GET(request) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || 20)));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from("announcements")
      .select("id, title, content, category, status, published_at, created_at, updated_at", {
        count: "exact",
      })
      .range(from, to);

    if (profile.role === "mentor") {
      query = query.order("created_at", { ascending: false });
    } else {
      query = query
        .eq("status", "published")
        .order("published_at", { ascending: false });
    }

    const { data, error, count } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      {
        announcements: data || [],
        total: count || 0,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil((count || 0) / pageSize)),
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load announcements." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const category = typeof body?.category === "string" ? body.category.trim() : null;
    const status = body?.status === "published" ? "published" : "draft";

    if (!title || title.length < 2) {
      return NextResponse.json(
        { error: "Title is required (at least 2 characters)." },
        { status: 400 }
      );
    }
    if (!content || content.length < 5) {
      return NextResponse.json(
        { error: "Content is required (at least 5 characters)." },
        { status: 400 }
      );
    }

    const payload = {
      title,
      content,
      category: category || null,
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
    };

    const { data, error } = await supabase
      .from("announcements")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ announcement: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to create announcement." },
      { status: 500 }
    );
  }
}
