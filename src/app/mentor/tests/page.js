import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import MentorTestsManager from "@/components/mentor/MentorTestsManager";

export const metadata = {
  title: "Online Tests & Quizzes — MentorHub",
};

async function MentorTestsBody() {
  const { supabase } = await requireRole("mentor");

  const [testsRes, attemptsRes] = await Promise.all([
    supabase.from("tests").select("*").order("created_at", { ascending: false }),
    supabase
      .from("test_attempts")
      .select(
        "id, test_id, student_id, score, max_score, percentage, passed, time_taken_seconds, submitted_at, profiles!test_attempts_student_id_fkey(id, full_name, student_code)"
      )
      .order("submitted_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <MentorTestsManager
      initialTests={testsRes.data || []}
      initialAttempts={attemptsRes.data || []}
    />
  );
}

export default function MentorTestsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={3} />}>
      <MentorTestsBody />
    </Suspense>
  );
}
