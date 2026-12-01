import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import AppShell from "@/components/dashboard/AppShell";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";

async function StudentLayoutGuard({ children }) {
  const { profile } = await requireRole("student");
  return <AppShell profile={profile}>{children}</AppShell>;
}

export default function StudentLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="container py-5">
          <DashboardSkeleton cards={4} />
        </div>
      }
    >
      <StudentLayoutGuard>{children}</StudentLayoutGuard>
    </Suspense>
  );
}
