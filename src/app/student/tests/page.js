import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { sanitizeTestForStudent } from "@/lib/validations/test";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import StudentTestsBoard from "@/components/student/StudentTestsBoard";

export const metadata = {
  title: "Quizzes & Online Tests — MentorHub",
};

async function StudentTestsBody() {
  const { supabase, profile } = await requireRole("student");

  const [testsRes, attemptsRes] = await Promise.all([
    supabase
      .from("tests")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    supabase
      .from("test_attempts")
      .select("*")
      .eq("student_id", profile.id)
      .order("submitted_at", { ascending: false }),
  ]);

  const sanitizedTests = (testsRes.data || []).map(sanitizeTestForStudent);

  return (
    <StudentTestsBoard
      initialTests={sanitizedTests}
      initialAttempts={attemptsRes.data || []}
    />
  );
}

export default function StudentTestsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={2} />}>
      <StudentTestsBody />
    </Suspense>
  );
}
