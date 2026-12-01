import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { listCoursesWithEnrollments } from "@/services/courseService";
import CoursesManager from "@/components/mentor/CoursesManager";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "Courses — MentorHub",
};

async function MentorCoursesBody() {
  const { supabase } = await requireRole("mentor");
  const [courses, studentsRes] = await Promise.all([
    listCoursesWithEnrollments(supabase),
    supabase
      .from("profiles")
      .select("id, full_name, email, student_code")
      .eq("role", "student")
      .eq("status", "active")
      .order("full_name", { ascending: true }),
  ]);

  return (
    <CoursesManager
      initialCourses={courses}
      students={studentsRes.data || []}
    />
  );
}

export default function MentorCoursesPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={3} />}>
      <MentorCoursesBody />
    </Suspense>
  );
}
