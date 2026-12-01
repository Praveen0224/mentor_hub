import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import AppShell from "@/components/dashboard/AppShell";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

async function MentorLayoutGuard({ children }) {
  const { profile } = await requireRole("mentor");
  return <AppShell profile={profile}>{children}</AppShell>;
}

export default function MentorLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="container py-5">
          <DashboardSkeleton cards={4} />
        </div>
      }
    >
      <MentorLayoutGuard>{children}</MentorLayoutGuard>
    </Suspense>
  );
}
