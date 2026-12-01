import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { listStudents } from "@/services/studentService";
import StudentsManager from "@/components/mentor/StudentsManager";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "Students — MentorHub",
};

async function MentorStudentsBody() {
  const { supabase } = await requireRole("mentor");
  const initialData = await listStudents(supabase, { page: 1, pageSize: 10 });
  return <StudentsManager initialData={initialData} />;
}

export default function MentorStudentsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={3} />}>
      <MentorStudentsBody />
    </Suspense>
  );
}
