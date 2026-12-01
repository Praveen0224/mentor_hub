import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import AnnouncementsClient from "@/components/student/AnnouncementsClient";
import { Megaphone } from "lucide-react";

async function AnnouncementsContent() {
  await requireRole("student");

  return (
    <div className="container-fluid py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div
          className="rounded-3 d-flex align-items-center justify-content-center bg-warning bg-opacity-10"
          style={{ width: 48, height: 48 }}
        >
          <Megaphone size={24} className="text-warning" />
        </div>
        <div>
          <h4 className="mb-0 fw-bold">Announcements</h4>
          <p className="mb-0 text-muted small">
            Stay up to date with messages from your mentor.
          </p>
        </div>
      </div>

      <AnnouncementsClient />
    </div>
  );
}

export default function StudentAnnouncementsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  );
}
