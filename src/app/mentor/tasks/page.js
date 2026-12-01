import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { listMentorTaskAssignments } from "@/services/taskService";
import MentorTasksManager from "@/components/mentor/MentorTasksManager";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "Tasks — MentorHub",
};

async function MentorTasksBody() {
  const { supabase } = await requireRole("mentor");
  const [assignments, studentsRes] = await Promise.all([
    listMentorTaskAssignments(supabase),
    supabase
      .from("profiles")
      .select("id, full_name, student_code")
      .eq("role", "student")
      .eq("status", "active")
      .order("full_name", { ascending: true }),
  ]);

  return (
    <MentorTasksManager
      initialAssignments={assignments}
      students={studentsRes.data || []}
    />
  );
}

export default function MentorTasksPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={3} />}>
      <MentorTasksBody />
    </Suspense>
  );
}
