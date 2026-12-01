import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createSignedFileUrl } from "@/lib/supabase/storage";
import { queueAndSyncEntity } from "@/lib/utils/sheetsSync";
import { validateReportUpdateInput } from "@/lib/validations/report";

/**
 * GET /api/reports/[id]
 * Mentor: any report. Student: own reports only.
 */
export async function GET(request, { params }) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { id } = await params;

  try {
    let query = supabase
      .from("daily_reports")
      .select(
        "id, report_date, learning_summary, completed_work, hours_spent, challenges_faced, tomorrow_plan, resource_links, attachment_path, mentor_feedback, allow_edit, reviewed_at, created_at, updated_at, student_id, profiles!daily_reports_student_id_fkey(id, full_name, student_code, email)"
      )
      .eq("id", id);

    if (profile.role === "student") {
      query = query.eq("student_id", profile.id);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        report: {
          ...data,
          attachment_url: data.attachment_path
            ? await createSignedFileUrl(supabase, data.attachment_path)
            : null,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load report." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/reports/[id]
 *
 * Mentor: can update mentor_feedback, allow_edit, mark_reviewed (sets reviewed_at + reviewed_by).
 * Student: can update report content fields ONLY if allow_edit = true.
 */
export async function PATCH(request, { params }) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { id } = await params;

  try {
    // Fetch existing report
    const { data: existing, error: fetchErr } = await supabase
      .from("daily_reports")
      .select("id, student_id, allow_edit, reviewed_at")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 400 });
    }
    if (!existing) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    const body = await request.json();
    let updates = {};

    if (profile.role === "mentor") {
      // Mentor can update: mentor_feedback, allow_edit, mark_reviewed
      if (body?.mentor_feedback !== undefined) {
        updates.mentor_feedback =
          String(body.mentor_feedback).trim() || null;
      }
      if (body?.allow_edit !== undefined) {
        updates.allow_edit = Boolean(body.allow_edit);
      }
      if (body?.mark_reviewed === true) {
        updates.reviewed_at = new Date().toISOString();
        updates.reviewed_by = profile.id;
      }

      if (Object.keys(updates).length === 0) {
        return NextResponse.json(
          { error: "No valid fields to update." },
          { status: 400 }
        );
      }
    } else {
      // Student path
      if (existing.student_id !== profile.id) {
        return NextResponse.json({ error: "Access denied." }, { status: 403 });
      }
      if (!existing.allow_edit) {
        return NextResponse.json(
          {
            error:
              "Editing is not enabled for this report. Ask your mentor to allow editing.",
          },
          { status: 403 }
        );
      }

      const validation = validateReportUpdateInput(body);
      if (!validation.valid) {
        return NextResponse.json(
          { error: validation.errors.join(" ") },
          { status: 400 }
        );
      }
      updates = validation.data;
      // Lock editing again after student edits
      updates.allow_edit = false;
    }

    const { data, error } = await supabase
      .from("daily_reports")
      .update(updates)
      .eq("id", id)
      .select(
        "id, report_date, learning_summary, completed_work, hours_spent, challenges_faced, tomorrow_plan, resource_links, attachment_path, mentor_feedback, allow_edit, reviewed_at, created_at, updated_at, student_id, profiles!daily_reports_student_id_fkey(id, full_name, student_code, email)"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await queueAndSyncEntity("daily_report", data.id, "upsert", {
      ...data,
      student_name: data.profiles?.full_name || "",
    });

    return NextResponse.json(
      {
        report: {
          ...data,
          attachment_url: data.attachment_path
            ? await createSignedFileUrl(supabase, data.attachment_path)
            : null,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to update report." },
      { status: 500 }
    );
  }
}
