import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Construction,
  FileText,
  GraduationCap,
  Home,
  LogOut,
  LoaderCircle,
  Menu,
  X,
  NotebookPen,
  Sparkles,
  Target,
  Download,
  RefreshCw,
  Search,
  AlertCircle,
} from "lucide-react";

import PortalLayout from "./layouts/PortalLayout";
import SettingsPage from "./pages/shared/Settings";

import Landing from "./pages/Landing";

import FacultyWorkspace from "./pages/faculty/FacultyWorkspace";
import FacultyModuleRouter from "./pages/faculty/FacultyModuleRouter";

import Register from "./pages/student/Register";
import Login from "./pages/student/Login";
import ForgotPassword from "./pages/student/ForgotPassword";
import ResetPassword from "./pages/student/ResetPassword";

import DirectorLogin from "./pages/director/DirectorLogin";
import DirectorDashboard from "./pages/director/DirectorDashboard";

import StudentDashboard from "./pages/student/StudentDashboard";
import Issues from "./pages/student/Issues";
import CareerHub from "./pages/student/CareerHub";
import Notifications from "./pages/student/Notifications";
import Profile from "./pages/student/Profile";
import Calendar from "./pages/student/Calendar";
import CertificationHub from "./pages/student/CertificationHub";
import CybersecurityAcademy from "./pages/student/CybersecurityAcademy";

import ResumeBuilder from "./pages/student/ResumeBuilder";
import PortfolioBuilder from "./pages/student/PortfolioBuilder";

import AcademicsLearning from "./pages/student/AcademicsLearning";
import AcademicsAI from "./pages/student/AcademicsAI";

import AdminDashboard from "./pages/admin/AdminDashboard";
import IssuesManagement from "./pages/admin/IssuesManagement";
import AdminAccountManagement from "./pages/admin/AdminAccountManagement";
import CareerManagement from "./pages/admin/CareerManagement";
import StudentManagement from "./pages/admin/StudentManagement";
import AdminCalendar from "./pages/admin/AdminCalendar";
import CertificationManagement from "./pages/admin/CertificationManagement";
import AcademicManagement from "./pages/admin/AcademicManagement";

import {
  useAuth,
  type CampusProfile,
  type CampusUserRole,
} from "./contexts/AuthContext";

import {
  getStudentAcademicNotes,
  downloadAcademicNote,
  formatNoteSize,
  type AcademicNote,
} from "./lib/academicNotes";

// =====================================================
// HELPERS
// =====================================================

const ADMIN_ROLES: CampusUserRole[] = [
  "admin",
  "hackathon-head",
  "resource-manager",
  "verification-admin",
];

function isAdminRole(role: CampusUserRole): boolean {
  return ADMIN_ROLES.includes(role);
}

function getHomePath(profile: CampusProfile): string {
  if (profile.role === "director") {
    return "/director/dashboard";
  }

  if (profile.role === "student") {
    return "/student/dashboard";
  }

  if (profile.role === "faculty") {
    return "/faculty";
  }

  return "/admin/overview";
}

// =====================================================
// LOADING SCREEN
// =====================================================

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F3EAE1] dark:bg-[#09090B]">
      <div className="flex flex-col items-center gap-3">
        <LoaderCircle
          size={32}
          className="animate-spin text-[#B96F3E] dark:text-orange-300"
        />

        <p className="text-sm text-slate-500 dark:text-slate-400">
          Loading CampusFlow...
        </p>
      </div>
    </main>
  );
}

// =====================================================
// SESSION ERROR / RESTRICTION
// =====================================================

function SessionStatePage({ message }: { message: string }) {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    if (busy) return;

    setBusy(true);

    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("CampusFlow sign-out error:", error);
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F3EAE1] px-4 dark:bg-[#09090B]">
      <div className="w-full max-w-md rounded-3xl border border-[#E5D8CC] bg-[#FFF9F2] p-7 text-center shadow-xl dark:border-[#303036] dark:bg-[#141416]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950">
          <Construction size={27} />
        </div>

        <h1 className="mt-5 text-xl font-bold text-[#382A22] dark:text-white">
          Account access unavailable
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {message}
        </p>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={busy}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#382A22] px-4 text-sm font-semibold text-white transition hover:bg-[#49372C] disabled:opacity-60"
        >
          <LogOut size={16} />
          {busy ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </main>
  );
}

// =====================================================
// PLACEHOLDER PAGE
// =====================================================

interface PlaceholderProps {
  title: string;
  description: string;
  role: "student" | "admin";
}

function PlaceholderPage({
  title,
  description,
  role,
}: PlaceholderProps) {
  const homePath =
    role === "student"
      ? "/student/dashboard"
      : "/admin/overview";

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
          <Construction size={30} strokeWidth={1.6} />
        </div>

        <h2 className="mt-5 text-2xl font-bold text-slate-900 dark:text-white">
          {title}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Module under development
        </div>

        <Link
          to={homePath}
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#382A22] px-5 py-3 text-xs font-semibold text-white"
        >
          <ArrowLeft size={15} />
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}

// =====================================================
// PROFILE BOOTSTRAP
// =====================================================

function ProfileBootstrap({ children }: { children: ReactNode }) {
  const {
    user,
    profile,
    loading,
    refreshProfile,
  } = useAuth();

  const [refreshError, setRefreshError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (loading || !user || profile) return;

      try {
        setRefreshError("");
        await refreshProfile();
      } catch (error) {
        console.error("CampusFlow profile refresh failed:", error);

        if (active) {
          setRefreshError(
            error instanceof Error
              ? error.message
              : "Unable to load your profile.",
          );
        }
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [user?.id, profile, loading, refreshProfile]);

  if (loading || (user && !profile && !refreshError)) {
    return <LoadingScreen />;
  }

  if (user && !profile && refreshError) {
    return (
      <SessionStatePage
        message={`Unable to load your CampusFlow profile: ${refreshError}`}
      />
    );
  }

  return <>{children}</>;
}

// =====================================================
// PUBLIC ROUTE PROTECTION
// =====================================================

function PublicOnly() {
  const { user, profile, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!user) return <Outlet />;

  return (
    <ProfileBootstrap>
      {profile && profile.account_status !== "active" ? (
        <SessionStatePage
          message={
            profile.verification_reason ||
            "Your account is currently restricted. Please contact college administration."
          }
        />
      ) : profile ? (
        <Navigate to={getHomePath(profile)} replace />
      ) : (
        <LoadingScreen />
      )}
    </ProfileBootstrap>
  );
}

// =====================================================
// STUDENT, FACULTY AND ADMIN ROUTE PROTECTION
// =====================================================

function ProtectedRoute({
  role,
}: {
  role: "student" | "admin" | "faculty";
}) {
  const location = useLocation();
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return (
    <ProfileBootstrap>
      <ProtectedProfileContent role={role} />
    </ProfileBootstrap>
  );
}

function ProtectedProfileContent({
  role,
}: {
  role: "student" | "admin" | "faculty";
}) {
  const { user, profile } = useAuth();

  if (!user || !profile) return <LoadingScreen />;

  if (profile.account_status !== "active") {
    return (
      <SessionStatePage
        message={
          profile.verification_reason ||
          "Your CampusFlow account is currently restricted. Contact college administration."
        }
      />
    );
  }

  if (profile.role === "director") {
    return <Navigate to="/director/dashboard" replace />;
  }

  if (role === "student" && profile.role !== "student") {
    return <Navigate to={getHomePath(profile)} replace />;
  }

  if (role === "faculty" && profile.role !== "faculty") {
    return <Navigate to={getHomePath(profile)} replace />;
  }

  if (role === "admin" && !isAdminRole(profile.role)) {
    return <Navigate to={getHomePath(profile)} replace />;
  }

  return <Outlet />;
}

// =====================================================
// DIRECTOR ROUTE PROTECTION
// =====================================================

function DirectorProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!user) {
    return <Navigate to="/director/login" replace />;
  }

  return (
    <ProfileBootstrap>
      <ProtectedDirectorContent />
    </ProfileBootstrap>
  );
}

function ProtectedDirectorContent() {
  const { user, profile } = useAuth();

  if (!user || !profile) return <LoadingScreen />;

  if (profile.account_status !== "active") {
    return (
      <SessionStatePage
        message={
          profile.verification_reason ||
          "Your Director account is currently restricted."
        }
      />
    );
  }

  if (profile.role !== "director") {
    return <Navigate to={getHomePath(profile)} replace />;
  }

  return <Outlet />;
}

// =====================================================
// DEFAULT HOME ROUTE
// =====================================================

function HomeRedirect() {
  const { user, profile, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!user) return <Landing />;

  return (
    <ProfileBootstrap>
      {profile ? (
        profile.account_status === "active" ? (
          <Navigate to={getHomePath(profile)} replace />
        ) : (
          <SessionStatePage
            message={
              profile.verification_reason ||
              "Your account is currently restricted."
            }
          />
        )
      ) : (
        <LoadingScreen />
      )}
    </ProfileBootstrap>
  );
}

// =====================================================
// ACADEMICS NAVIGATION
// =====================================================

const academicsNavigation = [
  {
    label: "Home",
    path: "/student/academics",
    icon: Home,
    end: true,
    group: "WORKSPACE",
  },
  {
    label: "Notes Library",
    path: "/student/academics/notes",
    icon: NotebookPen,
    group: "LEARNING",
  },
  {
    label: "Assignments",
    path: "/student/academics/assignments",
    icon: ClipboardList,
    group: "LEARNING",
  },
  {
    label: "Timetable",
    path: "/student/academics/timetable",
    icon: CalendarDays,
    group: "LEARNING",
  },
  {
    label: "Exam Preparation",
    path: "/student/academics/exams",
    icon: Target,
    group: "LEARNING",
  },
  {
    label: "Question Bank",
    path: "/student/academics/question-bank",
    icon: BookOpen,
    group: "LEARNING",
  },
  {
    label: "Attendance",
    path: "/student/academics/attendance",
    icon: CheckCircle2,
    group: "LEARNING",
  },
  {
    label: "AI Quiz Generator",
    path: "/student/academics/ai-quiz",
    icon: Sparkles,
    group: "AI TOOLS",
  },
  {
    label: "Study Planner",
    path: "/student/academics/study-planner",
    icon: Clock3,
    group: "PERSONAL",
  },
];

// =====================================================
// ACADEMICS LAYOUT
// =====================================================

function AcademicsLayout() {
  const { profile } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const currentPage =
    academicsNavigation.find((item) =>
      item.end
        ? location.pathname === item.path
        : location.pathname === item.path ||
          location.pathname.startsWith(`${item.path}/`),
    )?.label ?? "Academics";

  const groupedNavigation = [
    "WORKSPACE",
    "LEARNING",
    "AI TOOLS",
    "PERSONAL",
  ];

  return (
    <div className="min-h-screen bg-[#F5EFE7] text-[#35251E] dark:bg-[#151311] dark:text-[#F5EDE4]">
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close academics navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* TOP HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#E5D8C9] bg-[#FBF7F1]/95 backdrop-blur-xl dark:border-[#39302A] dark:bg-[#1C1916]/95">
        <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* MOBILE SIDEBAR BUTTON */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open academics menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8DCCE] bg-white text-[#76513C] transition hover:bg-[#F1E5D8] dark:border-[#42362D] dark:bg-[#29231E] dark:text-[#E9B991] lg:hidden"
            >
              <Menu size={19} />
            </button>

            <Link
              to="/student/dashboard"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8DCCE] bg-white text-[#76513C] transition hover:bg-[#F1E5D8] dark:border-[#42362D] dark:bg-[#29231E] dark:text-[#E9B991]"
              title="Back to Student Portal"
            >
              <ArrowLeft size={18} />
            </Link>

            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#492E25] text-[#F7E9D8]">
                <GraduationCap size={20} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold tracking-tight">
                  CampusFlow
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A17C62]">
                  Academics
                </p>
              </div>
            </div>
          </div>

          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold">
              {profile?.first_name || "Student"}
            </p>
            <p className="text-[10px] text-[#987F6C]">
              {profile?.student_navigation_number || "Student Workspace"}
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {/* DESKTOP SIDEBAR */}
        <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-[260px] shrink-0 overflow-y-auto border-r border-[#E5D8C9] bg-[#FBF7F1] px-4 py-6 dark:border-[#39302A] dark:bg-[#1C1916] lg:block">
          <div className="mb-6 px-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A47758]">
              ACADEMIC WORKSPACE
            </p>
            <p className="mt-1 text-xs text-[#987F6C]">
              {currentPage}
            </p>
          </div>

          {groupedNavigation.map((group) => {
            const items = academicsNavigation.filter(
              (item) => item.group === group,
            );

            return (
              <div key={group} className="mb-6">
                <p className="mb-2 px-3 text-[9px] font-bold tracking-[0.18em] text-[#AD9986]">
                  {group}
                </p>

                <div className="space-y-1">
                  {items.map((item) => {
                    const Icon = item.icon;

                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.end}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-3 text-xs font-semibold transition ${
                            isActive
                              ? "bg-[#EDE0D2] text-[#75452F] dark:bg-[#3B2D23] dark:text-[#E8AD83]"
                              : "text-[#8F7B69] hover:bg-[#F0E6DC] hover:text-[#654331] dark:text-[#B2A092] dark:hover:bg-[#29231E]"
                          }`
                        }
                      >
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="mt-8 rounded-2xl border border-[#E5D5C5] bg-[#F0E4D7] p-4 dark:border-[#49382C] dark:bg-[#2B231D]">
            <Sparkles size={18} className="text-[#A76C47]" />
            <p className="mt-3 text-xs font-bold">
              Learn smarter
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-[#927E6D] dark:text-[#B2A092]">
              Use AI learning tools grounded in your approved academic materials.
            </p>
          </div>
        </aside>

        {/* MOBILE SIDEBAR DRAWER */}
        <aside
          className={`fixed bottom-0 left-0 top-0 z-[70] w-[min(310px,85vw)] overflow-y-auto border-r border-[#E5D8C9] bg-[#FBF7F1] px-4 pb-8 pt-5 shadow-2xl transition-transform duration-300 dark:border-[#39302A] dark:bg-[#1C1916] lg:hidden ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          aria-hidden={!sidebarOpen}
        >
          <div className="mb-7 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#492E25] text-[#F7E9D8]">
                <GraduationCap size={21} />
              </div>
              <div>
                <p className="text-sm font-bold">CampusFlow</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A17C62]">
                  Academics
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close academics menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5D8C9] text-[#76513C] dark:border-[#42362D] dark:text-[#E9B991]"
            >
              <X size={18} />
            </button>
          </div>

          {groupedNavigation.map((group) => {
            const items = academicsNavigation.filter(
              (item) => item.group === group,
            );

            return (
              <div key={group} className="mb-6">
                <p className="mb-2 px-3 text-[9px] font-bold tracking-[0.18em] text-[#AD9986]">
                  {group}
                </p>

                <div className="space-y-1">
                  {items.map((item) => {
                    const Icon = item.icon;

                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3 py-3 text-xs font-semibold transition ${
                            isActive
                              ? "bg-[#EDE0D2] text-[#75452F] dark:bg-[#3B2D23] dark:text-[#E8AD83]"
                              : "text-[#8F7B69] hover:bg-[#F0E6DC] dark:text-[#B2A092] dark:hover:bg-[#29231E]"
                          }`
                        }
                      >
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <Link
            to="/student/dashboard"
            onClick={() => setSidebarOpen(false)}
            className="mt-4 flex items-center gap-3 rounded-xl border border-[#E5D8C9] px-3 py-3 text-xs font-semibold text-[#76513C] dark:border-[#42362D] dark:text-[#E9B991]"
          >
            <ArrowLeft size={17} />
            Back to Student Portal
          </Link>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-h-[calc(100vh-68px)] min-w-0 flex-1 px-4 pb-28 pt-7 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {/* FLOATING DUNE BOTTOM NAVIGATION */}
      <nav
        aria-label="Academics quick navigation"
        className="fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-32px)] max-w-[400px] -translate-x-1/2 lg:hidden"
      >
        <div className="flex h-[64px] items-center justify-around gap-1 rounded-full border border-[#E8DCCE] bg-[#FFFCF7]/95 px-2 shadow-[0_8px_28px_rgba(65,43,31,0.18)] backdrop-blur-2xl dark:border-[#49382C] dark:bg-[#29231E]/95">
          {academicsNavigation.slice(0, 4).map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 transition ${
                    isActive
                      ? "bg-[#EDE0D2] text-[#75452F] dark:bg-[#49382C] dark:text-[#E8AD83]"
                      : "text-[#9A897B] hover:text-[#654331] dark:text-[#B2A092]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={20}
                      strokeWidth={isActive ? 2.4 : 1.8}
                    />
                    <span className="truncate text-[9px] font-bold">
                      {item.label === "Notes Library"
                        ? "Notes"
                        : item.label}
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

// =====================================================
// ACADEMICS EMPTY STATE
// =====================================================

function AcademicEmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof FileText;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-[#DCCBBB] bg-[#FCF8F2] px-6 py-14 text-center dark:border-[#49392D] dark:bg-[#211D19]">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0E2D3] text-[#925B3D] dark:bg-[#3B2D23] dark:text-[#E6B18C]">
        <Icon size={25} />
      </div>

      <h3 className="mt-5 text-lg font-bold">{title}</h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#927E6D] dark:text-[#B2A092]">
        {description}
      </p>
    </div>
  );
}

// =====================================================
// ACADEMICS HOME
// =====================================================

function AcademicsHome() {
  const { profile } = useAuth();

  const academicCards = [
    {
      title: "Notes Library",
      description: "Access approved notes and learning materials.",
      icon: NotebookPen,
      path: "/student/academics/notes",
      number: "01",
    },
    {
      title: "Assignments",
      description: "Track coursework and submission deadlines.",
      icon: ClipboardList,
      path: "/student/academics/assignments",
      number: "02",
    },
    {
      title: "Timetable",
      description: "Stay organised with your class schedule.",
      icon: CalendarDays,
      path: "/student/academics/timetable",
      number: "03",
    },
    {
      title: "Exam Preparation",
      description: "Prepare with approved papers and practice resources.",
      icon: Target,
      path: "/student/academics/exams",
      number: "04",
    },
    {
      title: "Question Bank",
      description: "Explore curated academic questions.",
      icon: BookOpen,
      path: "/student/academics/question-bank",
      number: "05",
    },
    {
      title: "Attendance",
      description: "View your officially recorded attendance.",
      icon: CheckCircle2,
      path: "/student/academics/attendance",
      number: "06",
    },
  ];

  const aiTools = [
    {
      title: "AI Notes Summarizer",
      description: "Create summaries from approved academic notes.",
      path: "/student/academics/ai-notes",
    },
    {
      title: "AI Quiz Generator",
      description: "Practise topics with generated learning quizzes.",
      path: "/student/academics/ai-quiz",
    },
    {
      title: "AI Academic Assistant",
      description: "Ask questions using approved course materials.",
      path: "/student/academics/assistant",
    },
  ];

  return (
    <div className="space-y-8">
      {/* ACADEMICS HEADER */}
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#986B49] dark:text-[#D0A47D]">
          YOUR LEARNING SPACE
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#49382B] dark:text-[#F0E3D4] sm:text-4xl">
          Academics<span className="text-[#A96540]">.</span>
        </h1>

        <p className="mt-2 text-sm text-[#765F4B] dark:text-[#BDA991]">
          Everything you need to stay ahead in your academic journey.
        </p>
      </section>

      {/* WELCOME CARD */}
      <section className="relative overflow-hidden rounded-[28px] border border-[#6C4937]/20 bg-[#422C24] p-6 text-[#F9EDE0] shadow-sm sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-[#A87B5D]/30" />
        <div className="pointer-events-none absolute -right-4 -top-8 h-44 w-44 rounded-full border border-[#A87B5D]/30" />

        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#B48A6C]/40 bg-[#674535]/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#F0D2B5]">
            <Sparkles size={12} />
            Your academic workspace
          </span>

          <h2 className="mt-5 text-2xl font-bold leading-tight text-[#FFF7ED] sm:text-3xl">
            Keep learning.
            <br />
            Keep moving forward.
          </h2>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#E0CBB7]">
            Your notes, coursework, learning resources and academic tools,
            organised in one place.
          </p>

          <Link
            to="/student/academics/notes"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D8B99A] bg-[#F2E4D4] px-5 py-3 text-xs font-bold !text-[#422C24] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFF8EF] hover:shadow-md"
          >
            Explore notes
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* ACADEMIC PROFILE */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E7DACC] bg-[#FCF8F2] p-4 dark:border-[#3B3029] dark:bg-[#211D19]">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A08A77]">
            Course
          </p>
          <p className="mt-2 text-sm font-bold">
            {profile?.course || "Not assigned"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7DACC] bg-[#FCF8F2] p-4 dark:border-[#3B3029] dark:bg-[#211D19]">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A08A77]">
            Academic year
          </p>
          <p className="mt-2 text-sm font-bold">
            {profile?.academic_year || "Not assigned"}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#E7DACC] bg-[#FCF8F2] p-4 dark:border-[#3B3029] dark:bg-[#211D19] sm:col-span-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A08A77]">
            Student number
          </p>
          <p className="mt-2 truncate text-sm font-bold">
            {profile?.student_navigation_number || "Pending"}
          </p>
        </div>
      </section>

      {/* LEARNING MODULES */}
      <section>
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A47758]">
            LEARNING TOOLS
          </p>
          <h2 className="mt-1 text-xl font-bold">
            Your academics
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {academicCards.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.number}
                to={item.path}
                className="group rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 transition hover:-translate-y-1 hover:border-[#B68B6D] hover:shadow-lg dark:border-[#3B3029] dark:bg-[#211D19]"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0E2D3] text-[#8F5738] dark:bg-[#3B2D23] dark:text-[#E5B28E]">
                    <Icon size={21} />
                  </div>

                  <span className="text-xs font-bold text-[#B7A18E]">
                    {item.number}
                  </span>
                </div>

                <h3 className="mt-5 text-base font-bold">
                  {item.title}
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-[#958170] dark:text-[#B2A092]">
                  {item.description}
                </p>

                <div className="mt-4 flex items-center gap-2 text-xs font-bold text-[#985D3D] transition group-hover:gap-3 dark:text-[#E5B18A]">
                  Open module
                  <ArrowRight size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* PERSONAL STUDY PLANNER */}
      <Link
        to="/student/academics/study-planner"
        className="flex items-center justify-between gap-4 rounded-2xl border border-[#E5D5C5] bg-[#F0E4D7] p-5 transition hover:border-[#B68B6D] dark:border-[#49382C] dark:bg-[#2B231D]"
      >
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A7255]">
            PERSONAL PRODUCTIVITY
          </p>
          <h3 className="mt-1 text-base font-bold">
            Personal Study Planner
          </h3>
          <p className="mt-1 text-xs text-[#927E6D] dark:text-[#B2A092]">
            Organise your daily study goals and tasks.
          </p>
        </div>
        <Clock3 size={23} className="shrink-0 text-[#A76C47]" />
      </Link>

      {/* AI TOOLS */}
      <section>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#674434] text-[#F9EDE0]">
            <Sparkles size={21} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9A7255]">
              INTELLIGENT LEARNING
            </p>
            <h2 className="text-lg font-bold">
              AI Academic Tools
            </h2>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {aiTools.map((tool) => (
            <Link
              key={tool.path}
              to={tool.path}
              className="rounded-2xl border border-[#E1D0C0] bg-[#FCF8F2] p-5 transition hover:border-[#B68B6D] hover:shadow-md dark:border-[#4A382C] dark:bg-[#211D19]"
            >
              <Sparkles size={18} className="text-[#A76C47]" />
              <h3 className="mt-3 text-sm font-bold">
                {tool.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#9B8776] dark:text-[#B2A092]">
                {tool.description}
              </p>
              <p className="mt-4 text-xs font-bold text-[#985D3D] dark:text-[#E5B18A]">
                Open tool →
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

// =====================================================
// NOTES PAGE
// =====================================================

function AcademicsNotes() {
  const [notes, setNotes] = useState<AcademicNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);

  async function loadNotes() {
    setLoading(true);
    setError("");

    try {
      const result = await getStudentAcademicNotes();
      setNotes(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your notes.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadNotes();
  }, []);

  async function handleDownload(note: AcademicNote) {
    setDownloading(note.id);
    setError("");

    try {
      await downloadAcademicNote(note);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download this file.",
      );
    } finally {
      setDownloading(null);
    }
  }

  const filteredNotes = notes.filter((note) => {
    const query = search.toLowerCase();

    return (
      note.title.toLowerCase().includes(query) ||
      note.original_file_name.toLowerCase().includes(query) ||
      note.academic_subjects?.subject_name
        .toLowerCase()
        .includes(query) ||
      note.academic_subjects?.subject_code
        .toLowerCase()
        .includes(query)
    );
  });

  return (
    <div className="space-y-7">
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
          LEARNING MATERIALS
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">Notes Library</h1>
            <p className="mt-2 text-sm text-[#927E6D]">
              Teacher-approved notes and academic resources.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadNotes()}
            disabled={loading}
            className="flex h-10 items-center gap-2 rounded-xl border border-[#E4D5C7] bg-[#FCF8F2] px-4 text-xs font-semibold text-[#79543D] transition hover:bg-[#F0E4D7] disabled:opacity-50 dark:border-[#49382C] dark:bg-[#211D19] dark:text-[#E9B991]"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-4 dark:border-[#3B3029] dark:bg-[#211D19]">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A08A77]">
            Published notes
          </p>
          <p className="mt-2 text-2xl font-bold">{notes.length}</p>
        </div>

        <div className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-4 dark:border-[#3B3029] dark:bg-[#211D19]">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A08A77]">
            Subjects covered
          </p>
          <p className="mt-2 text-2xl font-bold">
            {new Set(notes.map((note) => note.subject_id)).size}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-4 dark:border-[#3B3029] dark:bg-[#211D19] sm:col-span-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A08A77]">
            Access
          </p>
          <p className="mt-2 text-sm font-bold text-[#8F5738] dark:text-[#E5B18A]">
            Enrolled cohort
          </p>
        </div>
      </section>

      <div className="relative">
        <Search
          size={17}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A18B78]"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search notes or subjects..."
          className="h-12 w-full rounded-xl border border-[#E4D5C7] bg-[#FCF8F2] pl-11 pr-4 text-sm outline-none transition focus:border-[#A47758] dark:border-[#49382C] dark:bg-[#211D19] dark:text-white"
        />
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-3xl border border-[#E6D9CC] bg-[#FCF8F2] py-16 text-sm text-[#927E6D] dark:border-[#3B3029] dark:bg-[#211D19]">
          <LoaderCircle size={20} className="animate-spin" />
          Loading your academic notes...
        </div>
      ) : filteredNotes.length === 0 ? (
        <AcademicEmptyState
          icon={NotebookPen}
          title={
            search
              ? "No matching notes"
              : notes.length === 0
                ? "No notes published yet"
                : "No matching notes"
          }
          description={
            search
              ? "Try another title, subject name or subject code."
              : "Your faculty has not published any notes for your enrolled cohort yet. Published materials will appear here."
          }
        />
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">
              Available materials
            </h2>
            <span className="text-xs text-[#927E6D]">
              {filteredNotes.length} files
            </span>
          </div>

          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-4 transition hover:border-[#B68B6D] dark:border-[#3B3029] dark:bg-[#211D19] sm:p-5"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F0E2D3] text-[#925B3D] dark:bg-[#3B2D23] dark:text-[#E6B18C]">
                  <FileText size={23} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-sm font-bold">
                    {note.title}
                  </h3>

                  <p className="mt-1 text-xs font-medium text-[#A16E4D] dark:text-[#D6A47F]">
                    {note.academic_subjects?.subject_name ||
                      "Academic subject"}
                  </p>

                  {note.academic_subjects?.subject_code && (
                    <p className="mt-1 text-[10px] text-[#A08A77]">
                      {note.academic_subjects.subject_code}
                    </p>
                  )}
                </div>
              </div>

              {note.description && (
                <p className="mt-4 text-xs leading-relaxed text-[#927E6D] dark:text-[#B2A092]">
                  {note.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDE2D7] pt-4 dark:border-[#3B3029]">
                <div className="min-w-0">
                  <p className="max-w-[220px] truncate text-[10px] text-[#927E6D]">
                    {note.original_file_name}
                  </p>
                  <p className="mt-1 text-[10px] text-[#A08A77]">
                    {formatNoteSize(note.file_size_bytes)}
                    {" · "}
                    {note.mime_type.split("/").pop()?.toUpperCase()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDownload(note)}
                  disabled={downloading === note.id}
                  className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#492E25] px-4 text-xs font-semibold text-[#F7E9D8] transition hover:bg-[#654331] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {downloading === note.id ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Download size={15} />
                  )}
                  {downloading === note.id ? "Preparing..." : "Download"}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

// =====================================================
// STUDENT PLACEHOLDER MODULES
// =====================================================

const studentPages = [
  {
    path: "calendar",
    title: "Campus Calendar",
    description:
      "Explore college events, workshops, seminars and upcoming activities.",
  },
  {
    path: "career",
    title: "Career Hub",
    description:
      "Discover internships, placements, scholarships, hackathons and career opportunities.",
  },
  {
    path: "cybersecurity",
    title: "Cybersecurity Academy",
    description:
      "Explore cybersecurity learning paths, CTF challenges and the competition scoreboard.",
  },
  {
    path: "certifications",
    title: "Certification Hub",
    description:
      "Discover free courses, paid certifications and learning resources.",
  },
  {
    path: "resume-builder",
    title: "AI Resume Builder",
    description:
      "Create, edit and export your professional resume.",
  },
  {
    path: "portfolio-builder",
    title: "AI Portfolio Builder",
    description:
      "Build and showcase your projects, skills and achievements.",
  },
  {
    path: "notifications",
    title: "Notifications",
    description:
      "Stay updated with campus announcements, issue updates and opportunity deadlines.",
  },
  {
    path: "profile",
    title: "My Profile",
    description:
      "Manage your personal information, academic details and verification status.",
  },
  {
    path: "settings",
    title: "Student Settings",
    description:
      "Manage your CampusFlow account preferences.",
  },
];

// =====================================================
// ADMIN PLACEHOLDER MODULES
// =====================================================

const adminPages = [
  {
    path: "academics",
    title: "Academic Management",
    description:
      "Manage programmes, sessions, semesters, cohorts, subjects, faculty assignments and student enrolments.",
  },
  {
    path: "users",
    title: "User Management",
    description:
      "Browse, search, filter and manage registered student accounts.",
  },
  {
    path: "active-users",
    title: "Active Users",
    description:
      "View currently active and recently seen students.",
  },
  {
    path: "verification",
    title: "Document Verification",
    description:
      "Review student photographs and college identity documents.",
  },
  {
    path: "announcements",
    title: "Announcements",
    description:
      "Create, edit and publish college announcements.",
  },
  {
    path: "calendar",
    title: "Campus Calendar",
    description:
      "Create and manage college events, workshops and activities.",
  },
  {
    path: "career",
    title: "Career Hub Management",
    description:
      "Create, edit, publish and remove internships, placements, scholarships, hackathons and other opportunities.",
  },
  {
    path: "certifications",
    title: "Certification Management",
    description:
      "Manage courses, certifications and learning resources available to students.",
  },
  {
    path: "cybersecurity",
    title: "Cybersecurity & CTF Management",
    description:
      "Manage CTF challenges, competitions, participants, scoring and leaderboards.",
  },
  {
    path: "audit",
    title: "Audit Logs",
    description:
      "Review administrative activity, verification decisions and account changes.",
  },
  {
    path: "profile",
    title: "My Profile",
    description:
      "View and manage your administrator account information.",
  },
  {
    path: "settings",
    title: "Admin Settings",
    description:
      "Configure CampusFlow administration preferences.",
  },
];

// =====================================================
// STUDENT PAGE RESOLVER
// =====================================================

function getStudentPageElement(path: string) {
  switch (path) {
    case "calendar":
      return <Calendar />;

    case "career":
      return <CareerHub />;

    case "certifications":
      return <CertificationHub />;

    case "cybersecurity":
      return <CybersecurityAcademy />;

    case "resume-builder":
      return <ResumeBuilder />;

    case "portfolio-builder":
      return <PortfolioBuilder />;

    case "notifications":
      return <Notifications />;

    case "profile":
      return <Profile />;

    case "settings":
      return <SettingsPage />;

    default:
      return null;
  }
}

// =====================================================
// ADMIN PAGE RESOLVER
// =====================================================

function getAdminPageElement(path: string) {
  switch (path) {
    case "academics":
      return <AcademicManagement />;

    case "users":
      return <StudentManagement />;

    case "calendar":
      return <AdminCalendar />;

    case "career":
      return <CareerManagement />;

    case "certifications":
      return <CertificationManagement />;

    case "profile":
      return <Profile />;

    case "settings":
      return <SettingsPage />;

    default:
      return null;
  }
}

// =====================================================
// MAIN ROUTES
// =====================================================

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      <Route
        path="/reset-password"
        element={<ResetPassword />}
      />

      <Route
        path="/register"
        element={<Register />}
      />

      <Route element={<PublicOnly />}>
        <Route path="/login" element={<Login />} />

        <Route
          path="/director/login"
          element={<DirectorLogin />}
        />
      </Route>

      {/* DIRECTOR */}
      <Route element={<DirectorProtectedRoute />}>
        <Route path="/director" element={<Outlet />}>
          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />

          <Route
            path="dashboard"
            element={<DirectorDashboard />}
          />
        </Route>
      </Route>

      {/* STUDENT */}
      <Route element={<ProtectedRoute role="student" />}>
        {/* ACADEMICS WORKSPACE */}
        <Route
          path="/student/academics"
          element={<AcademicsLayout />}
        >
          <Route index element={<AcademicsHome />} />

          <Route
            path="notes"
            element={<AcademicsNotes />}
          />

          <Route
            path="assignments"
            element={<AcademicsLearning module="assignments" />}
          />

          <Route
            path="timetable"
            element={<AcademicsLearning module="timetable" />}
          />

          <Route
            path="exams"
            element={<AcademicsLearning module="exams" />}
          />

          <Route
            path="question-bank"
            element={<AcademicsLearning module="question-bank" />}
          />

          <Route
            path="attendance"
            element={<AcademicsLearning module="attendance" />}
          />

          <Route
            path="ai-quiz"
            element={<AcademicsAI />}
          />

          <Route
            path="study-planner"
            element={<AcademicsLearning module="study-planner" />}
          />
        </Route>

        {/* EXISTING STUDENT PORTAL */}
        <Route
          path="/student"
          element={<PortalLayout role="student" />}
        >
          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />

          <Route
            path="dashboard"
            element={<StudentDashboard />}
          />

          <Route
            path="issues"
            element={<Issues />}
          />

          {studentPages.map((page) => {
            const component = getStudentPageElement(page.path);

            return (
              <Route
                key={page.path}
                path={page.path}
                element={
                  component || (
                    <PlaceholderPage
                      title={page.title}
                      description={page.description}
                      role="student"
                    />
                  )
                }
              />
            );
          })}
        </Route>
      </Route>

      {/* FACULTY */}
      <Route element={<ProtectedRoute role="faculty" />}>
        <Route
          path="/faculty"
          element={<FacultyWorkspace />}
        />
        {/* All faculty feature URLs are handled in FacultyModuleRouter.
            Add future faculty modules there, not in this file. */}
        <Route
          path="/faculty/:module"
          element={<FacultyModuleRouter />}
        />
      </Route>

      {/* ADMIN */}
      <Route element={<ProtectedRoute role="admin" />}>
        <Route
          path="/admin"
          element={<PortalLayout role="admin" />}
        >
          <Route
            index
            element={<Navigate to="overview" replace />}
          />

          <Route
            path="overview"
            element={<AdminDashboard />}
          />

          <Route
            path="issues"
            element={<IssuesManagement />}
          />

          <Route
            path="roles"
            element={<AdminAccountManagement />}
          />

          {adminPages.map((page) => {
            const component = getAdminPageElement(page.path);

            return (
              <Route
                key={page.path}
                path={page.path}
                element={
                  component || (
                    <PlaceholderPage
                      title={page.title}
                      description={page.description}
                      role="admin"
                    />
                  )
                }
              />
            );
          })}
        </Route>
      </Route>

      {/* UNKNOWN ROUTES */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}

// =====================================================
// APP ROOT
// =====================================================

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;