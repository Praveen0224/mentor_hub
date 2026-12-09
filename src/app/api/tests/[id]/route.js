import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/session";
import { validateTestInput } from "@/lib/validations/test";

/**
 * PATCH /api/tests/[id]
 * Mentor-only: update test fields, questions, or status (draft/published/archived).
 */
export async function PATCH(request, { params }) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  const { id } = await params;

  try {
    const body = await request.json();

    // Allow quick status-only update
    if (
      Object.keys(body || {}).length === 1 &&
      ["draft", "published", "archived"].includes(body?.status)
    ) {
      const { data: test, error } = await supabase
        .from("tests")
        .update({ status: body.status })
        .eq("id", id)
        .select("*")
        .single();

      if (error || !test) {
        return NextResponse.json(
          { error: error?.message || "Test not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({ test }, { status: 200 });
    }

    const validation = validateTestInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { data: test, error } = await supabase
      .from("tests")
      .update(validation.data)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !test) {
      return NextResponse.json(
        { error: error?.message || "Test not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ test }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to update test." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tests/[id]
 * Mentor-only: delete a test.
 */
export async function DELETE(_request, { params }) {
  const { supabase, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const { error } = await supabase.from("tests").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
