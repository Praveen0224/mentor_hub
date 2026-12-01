import { Suspense } from "react";
import { requireRole } from "@/lib/auth/session";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import AnnouncementsManager from "@/components/mentor/AnnouncementsManager";
import { Megaphone } from "lucide-react";

async function AnnouncementsContent() {
  await requireRole("mentor");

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
            Create and manage announcements for your students.
          </p>
        </div>
      </div>

      <AnnouncementsManager />
    </div>
  );
}

export default function MentorAnnouncementsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  );
}
