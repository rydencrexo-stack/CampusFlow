
import {
  LayoutDashboard,
  MessageSquare,
  Building2,
  CalendarDays,
  BriefcaseBusiness,
  Bot,
  ShieldCheck,
  GraduationCap,
  Bell,
  UserRound,
  Settings,
  Users,
  Activity,
  FileCheck,
  Megaphone,
  ClipboardList,
  UserCog,
  type LucideIcon,
} from "lucide-react";

export interface NavigationItem {
  name: string;
  icon: LucideIcon;
  path?: string;
  external?: string;
  badge?: string;
}

export interface NavigationGroup {
  heading: string;
  items: NavigationItem[];
}

export const studentNavigation: NavigationGroup[] = [
  {
    heading: "OVERVIEW",
    items: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/student/dashboard" },
    ],
  },
  {
    heading: "CAMPUS LIFE",
    items: [
      { name: "Issues & Feedback", icon: MessageSquare, path: "/student/issues" },
      { name: "Smart Campus", icon: Building2, path: "/student/campus" },
      { name: "Campus Calendar", icon: CalendarDays, path: "/student/calendar" },
    ],
  },
  {
    heading: "GROWTH & LEARNING",
    items: [
      { name: "Career Hub", icon: BriefcaseBusiness, path: "/student/career" },
      {
        name: "SI Agent",
        icon: Bot,
        external: "https://vercet.in",
      },
      {
        name: "Cybersecurity Academy",
        icon: ShieldCheck,
        path: "/student/cybersecurity",
      },
      {
        name: "Certification Hub",
        icon: GraduationCap,
        path: "/student/certifications",
      },
    ],
  },
  {
    heading: "PERSONAL",
    items: [
      { name: "Notifications", icon: Bell, path: "/student/notifications", badge: "3" },
      { name: "My Profile", icon: UserRound, path: "/student/profile" },
      { name: "Settings", icon: Settings, path: "/student/settings" },
    ],
  },
];

export const adminNavigation: NavigationGroup[] = [
  {
    heading: "OVERVIEW",
    items: [
      { name: "Overview", icon: LayoutDashboard, path: "/admin/overview" },
    ],
  },
  {
    heading: "PEOPLE & ACCESS",
    items: [
      { name: "User Management", icon: Users, path: "/admin/users" },
      { name: "Active Users", icon: Activity, path: "/admin/active-users" },
      {
        name: "Document Verification",
        icon: FileCheck,
        path: "/admin/verification",
        badge: "12",
      },
    ],
  },
  {
    heading: "CAMPUS OPERATIONS",
    items: [
      { name: "Issues Management", icon: MessageSquare, path: "/admin/issues" },
      { name: "Announcements", icon: Megaphone, path: "/admin/announcements" },
      { name: "Smart Campus", icon: Building2, path: "/admin/campus" },
      { name: "Campus Calendar", icon: CalendarDays, path: "/admin/calendar" },
    ],
  },
  {
    heading: "CAREER & LEARNING",
    items: [
      {
        name: "Career Hub Management",
        icon: BriefcaseBusiness,
        path: "/admin/career",
      },
      {
        name: "Certification Management",
        icon: GraduationCap,
        path: "/admin/certifications",
      },
      {
        name: "Cybersecurity / CTF",
        icon: ShieldCheck,
        path: "/admin/cybersecurity",
      },
    ],
  },
  {
    heading: "SYSTEM",
    items: [
      { name: "Audit Logs", icon: ClipboardList, path: "/admin/audit" },
      { name: "Role Management", icon: UserCog, path: "/admin/roles" },
      { name: "Settings", icon: Settings, path: "/admin/settings" },
    ],
  },
];
