import { NextResponse } from "next/server";
import { requireApiAuth, requireApiRole } from "@/lib/auth/session";
import {
  listMentorTaskAssignments,
  listStudentTaskAssignments,
} from "@/services/taskService";
import { validateCreateTaskInput } from "@/lib/validations/task";
import { queueAndSyncEntity } from "@/lib/utils/sheetsSync";

/**
 * GET /api/tasks
 * Mentor receives all task assignments; Student receives only their own.
 */
export async function GET() {
  const { supabase, profile, errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  try {
    const assignments =
      profile.role === "mentor"
        ? await listMentorTaskAssignments(supabase)
        : await listStudentTaskAssignments(supabase, profile.id);

    return NextResponse.json({ assignments }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load tasks." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tasks
 * Mentor-only: create a task and assign it to one or multiple students.
 */
export async function POST(request) {
  const { supabase, profile, errorResponse } = await requireApiRole("mentor");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const validation = validateCreateTaskInput(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors.join(" ") },
        { status: 400 }
      );
    }

    const { task: taskPayload, student_ids } = validation.data;

    const { data: task, error: taskError } = await supabase
      .from("tasks")
      .insert({ ...taskPayload, created_by: profile.id })
      .select("*")
      .single();

    if (taskError || !task) {
      return NextResponse.json(
        { error: taskError?.message || "Failed to create task." },
        { status: 400 }
      );
    }

    const assignmentRows = student_ids.map((student_id) => ({
      task_id: task.id,
      student_id,
      status: "assigned",
    }));

    const { data: insertedAssignments, error: assignError } = await supabase
      .from("task_assignments")
      .insert(assignmentRows)
      .select("*");

    if (assignError) {
      await supabase.from("tasks").delete().eq("id", task.id);
      return NextResponse.json(
        { error: assignError.message || "Failed to assign task to students." },
        { status: 400 }
      );
    }

    await Promise.all(
      (insertedAssignments || []).map((asgn) =>
        queueAndSyncEntity("task_assignment", asgn.id, "upsert", {
          ...asgn,
          task_title: task.title,
          category: task.category,
          priority: task.priority,
          due_date: task.due_date,
        })
      )
    );

    return NextResponse.json({ task }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create task." },
      { status: 500 }
    );
  }
}
