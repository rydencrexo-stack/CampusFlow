import { useState } from "react";
import {
  Outlet,
  useLocation,
  Link,
  NavLink,
} from "react-router-dom";

import {
  Bell,
  ChevronRight,
  Menu,
  LayoutDashboard,
  MessageSquare,
  BriefcaseBusiness,
  ShieldCheck,
  UserRound,
  Users,
  FileCheck,
  Settings,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import BB8ThemeSwitch from "../components/BB8ThemeSwitch";
import { useAuth } from "../contexts/AuthContext";

interface PortalLayoutProps {
  role: "student" | "admin";
}

const pageTitles: Record<string, string> = {
  dashboard: "Dashboard",
  overview: "Overview",
  issues: "Issues & Feedback",
  campus: "Smart Campus",
  calendar: "Campus Calendar",
  career: "Career Hub",
  cybersecurity: "Cybersecurity Academy",
  certifications: "Certification Hub",
  notifications: "Notifications",
  profile: "My Profile",
  settings: "Settings",
  users: "User Management",
  "active-users": "Active Users",
  verification: "Document Verification",
  announcements: "Announcements",
  audit: "Audit Logs",
  roles: "Role Management",
};

export default function PortalLayout({ role }: PortalLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const location = useLocation();
  const { user, profile } = useAuth();

  const isStudent = role === "student";

  const currentPath =
    location.pathname.split("/").filter(Boolean).pop() ?? "";

  const pageTitle = pageTitles[currentPath] ?? "CampusFlow";

  const today = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const profilePath = isStudent
    ? "/student/profile"
    : "/admin/profile";

  const notificationPath = isStudent
    ? "/student/notifications"
    : "/admin/audit";

  const nameParts = [
    profile?.first_name,
    profile?.last_name,
  ].filter(Boolean);

  const initials = nameParts.length
    ? nameParts
        .map((part) => part?.[0] ?? "")
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : (user?.email?.slice(0, 2) ?? "CF").toUpperCase();

  const studentBottomNav = [
    {
      name: "Home",
      path: "/student/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Issues",
      path: "/student/issues",
      icon: MessageSquare,
    },
    {
      name: "Career",
      path: "/student/career",
      icon: BriefcaseBusiness,
    },
    {
      name: "CTF",
      path: "/student/cybersecurity",
      icon: ShieldCheck,
    },
    {
      name: "Profile",
      path: "/student/profile",
      icon: UserRound,
    },
  ];

  const adminBottomNav = [
    {
      name: "Overview",
      path: "/admin/overview",
      icon: LayoutDashboard,
    },
    {
      name: "Users",
      path: "/admin/users",
      icon: Users,
    },
    {
      name: "Verify",
      path: "/admin/verification",
      icon: FileCheck,
    },
    {
      name: "Career",
      path: "/admin/career",
      icon: BriefcaseBusiness,
    },
    {
      name: "Settings",
      path: "/admin/settings",
      icon: Settings,
    },
  ];

  const bottomNav = isStudent
    ? studentBottomNav
    : adminBottomNav;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F4F6FA]">

      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        role={role}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <main className="min-h-screen min-w-0 pb-[calc(76px+env(safe-area-inset-bottom))] pt-[64px] lg:pb-0 lg:pt-[72px] lg:pl-[258px]">

        {/* Topbar */}
        <header className="fixed inset-x-0 top-0 z-30 flex h-[64px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:h-[72px] sm:px-6 lg:left-[258px] lg:px-8">

          {/* Left section */}
          <div className="flex min-w-0 items-center gap-3">

            {/* Mobile hamburger */}
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 lg:hidden"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <div className="hidden items-center gap-2 text-[10px] text-slate-400 sm:flex">
                <span>CampusFlow</span>
                <ChevronRight size={12} />
                <span>
                  {isStudent ? "Student" : "Administration"}
                </span>
              </div>

              <h1 className="truncate text-base font-semibold tracking-tight text-slate-800 sm:mt-1 sm:text-lg">
                {pageTitle}
              </h1>
            </div>
          </div>

          {/* Right section */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">

            {/* Date - desktop only */}
            <div className="hidden text-xs text-slate-400 xl:block">
              {today}
            </div>

            {/* BB-8 theme switch */}
            <div className="relative h-12 w-[92px] shrink-0 overflow-visible">
              <div
                className="absolute left-1/2 top-1/2"
                style={{
                  transform: "translate(-50%, -50%) scale(0.52)",
                  transformOrigin: "center",
                }}
              >
                <BB8ThemeSwitch />
              </div>
            </div>

            {/* Notification */}
            <Link
              to={notificationPath}
              aria-label="Notifications"
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 sm:h-10 sm:w-10"
            >
              <Bell size={18} />

              <span className="absolute right-[8px] top-[7px] h-2 w-2 rounded-full border-2 border-white bg-blue-500" />
            </Link>

            {/* Clickable profile avatar */}
            <div className="border-l border-slate-200 pl-2 sm:pl-3">
              <Link
                to={profilePath}
                aria-label="Open my profile"
                title="My Profile"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition hover:ring-4 sm:h-10 sm:w-10 ${
                  isStudent
                    ? "bg-blue-100 text-blue-700 hover:ring-blue-100"
                    : "bg-teal-100 text-teal-700 hover:ring-teal-100"
                }`}
              >
                {initials}
              </Link>
            </div>
          </div>
        </header>

        {/* Page content */}
        <section className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </section>
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex h-[62px] max-w-lg items-center justify-around">
          {bottomNav.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end
                className={({ isActive }) =>
                  `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2 transition ${
                    isActive
                      ? isStudent
                        ? "text-blue-600"
                        : "text-teal-700"
                      : "text-slate-400 hover:text-slate-700"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={19}
                      strokeWidth={isActive ? 2.4 : 1.8}
                    />

                    <span className="text-[10px] font-semibold">
                      {item.name}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}