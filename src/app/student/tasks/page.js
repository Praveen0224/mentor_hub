import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { listStudentTaskAssignments } from "@/services/taskService";
import StudentTasksBoard from "@/components/student/StudentTasksBoard";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "My Tasks — MentorHub",
};

async function StudentTasksBody() {
  const { supabase, profile } = await requireRole("student");
  const assignments = await listStudentTaskAssignments(supabase, profile.id);
  return <StudentTasksBoard initialAssignments={assignments} />;
}

export default function StudentTasksPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={3} />}>
      <StudentTasksBody />
    </Suspense>
  );
}
