import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ChevronUp,
  FileCheck,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Settings,
  UserRound,
  Users,
  Megaphone,
  ClipboardList,
  Trophy,
  Award,
  History,
  UserCog,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import ProfileAvatar from "./ProfileAvatar";

interface SidebarProps {
  role: "student" | "admin";
  isOpen: boolean;
  onClose: () => void;
}

interface NavigationItem {
  label: string;
  path?: string;
  icon: LucideIcon;
  badge?: string;
  external?: boolean;
  externalUrl?: string;
}

interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

const studentNavigation: NavigationGroup[] = [
  {
    label: "MAIN MENU",
    items: [
      { label: "Dashboard", path: "/student/dashboard", icon: LayoutDashboard },
      { label: "Issues & Feedback", path: "/student/issues", icon: MessageSquare },
      { label: "Campus Calendar", path: "/student/calendar", icon: CalendarDays },
      { label: "Career Hub", path: "/student/career", icon: BriefcaseBusiness },
    ],
  },
  {
    label: "LEARNING & DEVELOPMENT",
    items: [
      {
        label: "SI Agent",
        icon: GraduationCap,
        external: true,
        externalUrl: "https://vercet.in",
      },
      { label: "Cybersecurity Academy", path: "/student/cybersecurity", icon: ShieldCheck },
      { label: "Certification Hub", path: "/student/certifications", icon: BookOpen },
      { label: "AI Resume Builder", path: "/student/resume-builder", icon: FileText },
      { label: "AI Portfolio Builder", path: "/student/portfolio-builder", icon: Globe },
    ],
  },
];

const adminNavigation: NavigationGroup[] = [
  {
    label: "OVERVIEW",
    items: [
      { label: "Overview", path: "/admin/overview", icon: LayoutDashboard },
      { label: "User Management", path: "/admin/users", icon: Users },
      { label: "Active Users", path: "/admin/active-users", icon: UserRound },
      { label: "Document Verification", path: "/admin/verification", icon: FileCheck, badge: "12" },
    ],
  },
  {
    label: "CAMPUS OPERATIONS",
    items: [
      { label: "Issues Management", path: "/admin/issues", icon: ClipboardList },
      { label: "Announcements", path: "/admin/announcements", icon: Megaphone },
      { label: "Campus Calendar", path: "/admin/calendar", icon: CalendarDays },
    ],
  },
  {
    label: "ACADEMICS",
    items: [
      { label: "Academic Management", path: "/admin/academics", icon: BookOpen },
    ],
  },
  {
    label: "MANAGEMENT",
    items: [
      { label: "Career Hub Management", path: "/admin/career", icon: BriefcaseBusiness },
      { label: "Certification Management", path: "/admin/certifications", icon: Award },
      { label: "Cybersecurity / CTF", path: "/admin/cybersecurity", icon: Trophy },
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      { label: "Audit Logs", path: "/admin/audit", icon: History },
      { label: "Admin Accounts & Roles", path: "/admin/roles", icon: UserCog },
    ],
  },
];

export default function Sidebar({ role, isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const { user, profile } = useAuth();
  const isAdmin = role === "admin";

  const isCentralAdmin =
    isAdmin &&
    profile?.role === "admin" &&
    profile?.is_primary_admin === true &&
    profile?.account_status === "active";

  const navigation = isAdmin
    ? adminNavigation.filter(
        (group) => group.label !== "ACADEMICS" || isCentralAdmin,
      )
    : studentNavigation;

  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const fullName = [profile?.first_name, profile?.middle_name, profile?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();

  const displayName =
    fullName ||
    (isAdmin
      ? profile?.is_primary_admin
        ? "Central Admin"
        : "Administrator"
      : user?.email?.split("@")[0] || "Student");

  const roleLabel = isAdmin
    ? profile?.is_primary_admin
      ? "Central Administrator"
      : "Administrator"
    : profile?.academic_year && profile?.course
      ? `${profile.academic_year} · ${profile.course}`
      : "Student account";

  useEffect(() => {
    if (!profileMenuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        profileMenuRef.current &&
        event.target instanceof Node &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname]);

  const refreshCount = useCallback(async () => {
    if (!user || role !== "student") {
      setUnreadNotificationCount(0);
      return;
    }

    try {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", user.id)
        .is("read_at", null);

      if (error) throw error;

      setUnreadNotificationCount(count ?? 0);
    } catch (error) {
      console.error("Unable to retrieve unread notifications:", error);
    }
  }, [user, role]);

  useEffect(() => {
    if (role !== "student" || !user) {
      setUnreadNotificationCount(0);
      return;
    }

    let active = true;

    const refresh = () => void refreshCount();

    refresh();

    window.addEventListener("focus", refresh);
    window.addEventListener("campusflow-notifications-updated", refresh);

    const channel = supabase
      .channel(`campusflow-sidebar-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          if (active) refresh();
        },
      )
      .subscribe();

    return () => {
      active = false;

      window.removeEventListener("focus", refresh);
      window.removeEventListener("campusflow-notifications-updated", refresh);

      void supabase.removeChannel(channel);
    };
  }, [role, user?.id, refreshCount]);

  useEffect(() => {
    void refreshCount();
  }, [location.pathname, refreshCount]);

  const notificationPath = isAdmin ? "/admin/audit" : "/student/notifications";
  const profilePath = isAdmin ? "/admin/profile" : "/student/profile";
  const settingsPath = isAdmin ? "/admin/settings" : "/student/settings";

  const accentColor = isAdmin ? "text-teal-600" : "text-blue-600";

  const activeBackground = isAdmin
    ? "bg-teal-50 text-teal-700"
    : "bg-blue-50 text-blue-700";

  function renderProfileMenuItem(
    label: string,
    path: string,
    Icon: LucideIcon,
    badge?: string,
  ) {
    return (
      <NavLink
        key={path}
        to={path}
        role="menuitem"
        onClick={() => {
          setProfileMenuOpen(false);
          onClose();
        }}
        className={({ isActive }) =>
          `flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition ${
            isActive
              ? activeBackground
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              size={18}
              className={isActive ? accentColor : "text-slate-400"}
            />

            <span className="flex-1">{label}</span>

            {badge && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-100 px-1.5 text-[10px] font-bold text-blue-700">
                {badge}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  }

  function renderNavigationItem(item: NavigationItem) {
    const Icon = item.icon;

    if (item.external && item.externalUrl) {
      return (
        <a
          key={item.label}
          href={item.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClose}
          className="group flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Icon
            size={18}
            strokeWidth={1.8}
            className="shrink-0 text-slate-400 transition group-hover:text-slate-700"
          />

          <span className="min-w-0 flex-1 truncate">{item.label}</span>

          <ArrowUpRight size={14} className="shrink-0 text-slate-400" />
        </a>
      );
    }

    if (!item.path) return null;

    const isNotificationsItem = item.path === "/student/notifications";

    const dynamicBadge = isNotificationsItem
      ? unreadNotificationCount > 0
        ? unreadNotificationCount > 99
          ? "99+"
          : String(unreadNotificationCount)
        : undefined
      : item.badge;

    return (
      <NavLink
        key={item.path}
        to={item.path}
        onClick={onClose}
        className={({ isActive }) =>
          `group flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
            isActive
              ? `${activeBackground} shadow-sm`
              : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              size={18}
              strokeWidth={1.8}
              className={`shrink-0 transition ${
                isActive
                  ? accentColor
                  : "text-slate-400 group-hover:text-slate-700"
              }`}
            />

            <span className="min-w-0 flex-1 truncate">{item.label}</span>

            {dynamicBadge && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-500">
                {dynamicBadge}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  }

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-300 ease-in-out lg:w-[258px] lg:translate-x-0 lg:shadow-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${
                isAdmin ? "bg-teal-700" : "bg-blue-600"
              }`}
            >
              <GraduationCap size={23} />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-bold tracking-tight text-slate-900">
                CampusFlow
              </h1>

              <p className="text-[9px] font-semibold tracking-[1.5px] text-slate-400">
                YOUR CAMPUS. CONNECTED.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        <div className="mx-4 mt-5 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              isAdmin
                ? "bg-teal-100 text-teal-700"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {isAdmin ? <ShieldCheck size={18} /> : <GraduationCap size={18} />}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-800">
              {isAdmin ? "Administration" : "Student Portal"}
            </p>

            <p className="mt-0.5 text-[10px] text-slate-400">
              {isAdmin ? "Administrative workspace" : "Student workspace"}
            </p>
          </div>

          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isAdmin ? "bg-teal-500" : "bg-blue-500"
            }`}
          />
        </div>

        <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-6">
          {navigation.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[9px] font-bold tracking-[1.4px] text-slate-400">
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map(renderNavigationItem)}
              </div>
            </div>
          ))}
        </nav>

        <div
          ref={profileMenuRef}
          className="relative shrink-0 border-t border-slate-100 bg-white p-3"
        >
          {profileMenuOpen && (
            <div
              id="sidebar-profile-menu"
              role="menu"
              aria-label="Account menu"
              className="absolute bottom-[calc(100%+8px)] left-3 right-3 z-[60] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_12px_40px_rgba(15,23,42,0.16)]"
            >
              <div className="px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-slate-400">
                  Account
                </p>
              </div>

              {renderProfileMenuItem(
                "Notifications",
                notificationPath,
                Bell,
                !isAdmin && unreadNotificationCount > 0
                  ? unreadNotificationCount > 99
                    ? "99+"
                    : String(unreadNotificationCount)
                  : undefined,
              )}

              {renderProfileMenuItem("My Profile", profilePath, UserRound)}

              {renderProfileMenuItem("Settings", settingsPath, Settings)}
            </div>
          )}

          <button
            type="button"
            onClick={() => setProfileMenuOpen((open) => !open)}
            aria-label="Open account menu"
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            aria-controls="sidebar-profile-menu"
            className={`flex min-h-[58px] w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
              profileMenuOpen
                ? "border-slate-200 bg-slate-50"
                : "border-transparent bg-white hover:border-slate-200 hover:bg-slate-50"
            }`}
          >
            <ProfileAvatar
              size="md"
              accent={isAdmin ? "teal" : "blue"}
              className="h-9 w-9 text-[10px]"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-800">
                {displayName}
              </p>

              <p className="mt-0.5 truncate text-[10px] text-slate-400">
                {roleLabel}
              </p>
            </div>

            <ChevronUp
              size={17}
              className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                profileMenuOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </aside>
    </>
  );
}
