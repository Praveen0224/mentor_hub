"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileText,
  Megaphone,
  BarChart3,
  UserCircle,
  Menu,
  HelpCircle,
} from "lucide-react";
import LogoutButton from "@/components/common/LogoutButton";

const NAV_ITEMS = {
  mentor: [
    { href: "/mentor/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/mentor/students", label: "Students", icon: Users },
    { href: "/mentor/courses", label: "Courses", icon: BookOpen },
    { href: "/mentor/attendance", label: "Attendance", icon: CalendarCheck },
    { href: "/mentor/tasks", label: "Tasks", icon: ClipboardList },
    { href: "/mentor/tests", label: "Online Tests", icon: HelpCircle },
    { href: "/mentor/reports", label: "Daily Reports", icon: FileText },
    { href: "/mentor/announcements", label: "Announcements", icon: Megaphone },
    { href: "/mentor/weekly-summary", label: "Weekly Summary", icon: BarChart3 },
  ],
  student: [
    { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/student/courses", label: "My Courses", icon: BookOpen },
    { href: "/student/attendance", label: "Attendance", icon: CalendarCheck },
    { href: "/student/tasks", label: "My Tasks", icon: ClipboardList },
    { href: "/student/tests", label: "Quizzes & Tests", icon: HelpCircle },
    { href: "/student/daily-report", label: "Daily Report", icon: FileText },
    { href: "/student/announcements", label: "Announcements", icon: Megaphone },
    { href: "/student/profile", label: "Profile", icon: UserCircle },
  ],
};

function SidebarContent({ role, pathname, onNavigate }) {
  const items = NAV_ITEMS[role] || [];
  const homeHref = role === "mentor" ? "/mentor/dashboard" : "/student/dashboard";

  return (
    <div className="d-flex flex-column h-100 p-3">
      <Link
        href={homeHref}
        className="d-flex align-items-center gap-2 px-2 py-2 mb-3 text-decoration-none"
        onClick={onNavigate}
      >
        <div
          className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
          style={{
            width: "32px",
            height: "32px",
            backgroundColor: "var(--mh-primary)",
          }}
        >
          <GraduationCap size={18} />
        </div>
        <div>
          <div className="fw-bold text-dark lh-1">MentorHub</div>
          <div className="text-muted" style={{ fontSize: "0.7rem" }}>
            {role === "mentor" ? "Mentor Workspace" : "Student Portal"}
          </div>
        </div>
      </Link>

      <nav className="nav flex-column gap-1 flex-grow-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`mh-nav-link ${isActive ? "active" : ""}`}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="pt-3 border-top mt-3 d-lg-none">
        <LogoutButton className="btn btn-outline-secondary btn-sm w-100" />
      </div>
    </div>
  );
}

/**
 * Responsive application shell with desktop sidebar, mobile offcanvas drawer, and topbar.
 */
export default function AppShell({ profile, children }) {
  const pathname = usePathname();
  const role = profile?.role === "mentor" ? "mentor" : "student";
  const initials = (profile?.full_name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <div className="mh-shell">
      {/* Desktop Sidebar */}
      <aside className="mh-sidebar d-none d-lg-block">
        <SidebarContent role={role} pathname={pathname} />
      </aside>

      {/* Mobile Offcanvas Sidebar */}
      <div
        className="offcanvas offcanvas-start d-lg-none"
        tabIndex={-1}
        id="mhMobileSidebar"
        aria-labelledby="mhMobileSidebarLabel"
        style={{ width: "260px" }}
      >
        <div className="offcanvas-header border-bottom py-2">
          <span className="fw-bold small" id="mhMobileSidebarLabel">
            Navigation
          </span>
          <button
            type="button"
            className="btn-close"
            data-bs-dismiss="offcanvas"
            aria-label="Close"
          />
        </div>
        <div className="offcanvas-body p-0">
          <SidebarContent role={role} pathname={pathname} />
        </div>
      </div>

      {/* Main Content Column */}
      <div className="flex-grow-1 d-flex flex-column min-w-0">
        <header className="mh-topbar px-3 px-lg-4 d-flex align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-lg-none d-inline-flex align-items-center"
              data-bs-toggle="offcanvas"
              data-bs-target="#mhMobileSidebar"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <span className="text-secondary small fw-medium d-none d-sm-inline">
              {role === "mentor" ? "Mentor Administration" : "Learning Dashboard"}
            </span>
          </div>

          <div className="d-flex align-items-center gap-3">
            <div className="d-flex align-items-center gap-2">
              <div
                className="rounded-circle d-inline-flex align-items-center justify-content-center fw-semibold small"
                style={{
                  width: "32px",
                  height: "32px",
                  backgroundColor: "var(--mh-primary-soft)",
                  color: "var(--mh-primary)",
                }}
              >
                {initials}
              </div>
              <div className="d-none d-md-block lh-sm">
                <div className="small fw-semibold">{profile?.full_name}</div>
                <div className="text-muted" style={{ fontSize: "0.72rem" }}>
                  {role === "mentor" ? "Mentor" : profile?.student_code || "Student"}
                </div>
              </div>
            </div>
            <div className="d-none d-lg-block">
              <LogoutButton />
            </div>
          </div>
        </header>

        <main className="flex-grow-1 p-3 p-lg-4">{children}</main>
      </div>
    </div>
  );
}
