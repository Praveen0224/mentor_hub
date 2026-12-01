import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import { createSignedFileUrl } from "@/lib/supabase/storage";
import StudentProfileForm from "@/components/student/StudentProfileForm";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

export const metadata = {
  title: "My Profile — MentorHub",
};

async function StudentProfileBody() {
  const { supabase, profile } = await requireRole("student");
  const photoUrl = await createSignedFileUrl(supabase, profile.photo_path);

  return <StudentProfileForm initialProfile={{ ...profile, photoUrl }} />;
}

export default function StudentProfilePage() {
  return (
    <Suspense fallback={<DashboardSkeleton cards={2} />}>
      <StudentProfileBody />
    </Suspense>
  );
}
