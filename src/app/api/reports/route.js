import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole } from "@/lib/auth/session";
import { createSignedFileUrl } from "@/lib/supabase/storage";
import { queueAndSyncEntity } from "@/lib/utils/sheetsSync";
import {
  validateDailyReportInput,
  validateReportUpdateInput,
} from "@/lib/validations/report";

/**
 * GET /api/reports
 * Mentor: all reports, filterable by studentId, startDate, endDate.
 * Student: only their own reports.
 */
export async function GET(request) {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || 20)));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from("daily_reports")
      .select(
        "id, report_date, learning_summary, completed_work, hours_spent, challenges_faced, tomorrow_plan, resource_links, attachment_path, mentor_feedback, allow_edit, reviewed_at, created_at, updated_at, student_id, profiles!daily_reports_student_id_fkey(id, full_name, student_code, email)",
        { count: "exact" }
      )
      .order("report_date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (profile.role === "student") {
      query = query.eq("student_id", profile.id);
    } else if (studentId) {
      query = query.eq("student_id", studentId);
    }

    if (startDate) query = query.gte("report_date", startDate);
    if (endDate) query = query.lte("report_date", endDate);

    const { data, error, count } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const reports = await Promise.all(
      (data || []).map(async (r) => ({
        ...r,
        attachment_url: r.attachment_path
          ? await createSignedFileUrl(supabase, r.attachment_path)
          : null,
      }))
    );

    let missingStudents = [];
    if (
      profile.role === "mentor" &&
      searchParams.get("includeMissing") === "true"
    ) {
      const targetDate =
        startDate && endDate && startDate === endDate
          ? startDate
          : new Date().toISOString().slice(0, 10);

      const [{ data: activeStudents }, { data: submittedRows }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, student_code")
            .eq("role", "student")
            .eq("status", "active")
            .order("full_name"),
          supabase
            .from("daily_reports")
            .select("student_id")
            .eq("report_date", targetDate),
        ]);

      const submittedIds = new Set(
        (submittedRows || []).map((row) => row.student_id)
      );
      missingStudents = (activeStudents || []).filter(
        (s) => !submittedIds.has(s.id)
      );
    }

    return NextResponse.json(
      {
        reports,
        missingStudents,
        total: count || 0,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil((count || 0) / pageSize)),
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load reports." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/reports
 * Student-only: submit a daily report. Prevents duplicates per date.
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiRole("student");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const validation = validateDailyReportInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    // Check for duplicate on same date
    const { data: existing } = await supabase
      .from("daily_reports")
      .select("id, allow_edit")
      .eq("student_id", profile.id)
      .eq("report_date", validation.data.report_date)
      .maybeSingle();

    if (existing) {
      if (!existing.allow_edit) {
        return NextResponse.json(
          {
            error:
              "A report for this date already exists. Ask your mentor to allow editing.",
          },
          { status: 409 }
        );
      }
      // Mentor allowed edit — update instead
      const { data: updated, error: updateErr } = await supabase
        .from("daily_reports")
        .update({ ...validation.data, allow_edit: false })
        .eq("id", existing.id)
        .eq("student_id", profile.id)
        .select("*")
        .single();

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 400 });
      }
      await queueAndSyncEntity("daily_report", updated.id, "upsert", {
        ...updated,
        student_name: profile.full_name || "",
      });
      return NextResponse.json(
        {
          report: {
            ...updated,
            attachment_url: updated.attachment_path
              ? await createSignedFileUrl(supabase, updated.attachment_path)
              : null,
          },
        },
        { status: 200 }
      );
    }

    const { data: report, error } = await supabase
      .from("daily_reports")
      .insert({ ...validation.data, student_id: profile.id })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await queueAndSyncEntity("daily_report", report.id, "upsert", {
      ...report,
      student_name: profile.full_name || "",
    });

    return NextResponse.json(
      {
        report: {
          ...report,
          attachment_url: report.attachment_path
            ? await createSignedFileUrl(supabase, report.attachment_path)
            : null,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit daily report." },
      { status: 500 }
    );
  }
}
