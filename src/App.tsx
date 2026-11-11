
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
  NotebookPen,
  Sparkles,
  Target,
} from "lucide-react";

// =====================================================
// LAYOUTS
// =====================================================

import PortalLayout from "./layouts/PortalLayout";
import SettingsPage from "./pages/shared/Settings";

// =====================================================
// PUBLIC PAGES
// =====================================================

import Landing from "./pages/Landing";

// =====================================================
// AUTHENTICATION
// =====================================================

import Register from "./pages/student/Register";
import Login from "./pages/student/Login";
import ForgotPassword from "./pages/student/ForgotPassword";
import ResetPassword from "./pages/student/ResetPassword";

import DirectorLogin from "./pages/director/DirectorLogin";

// =====================================================
// DIRECTOR
// =====================================================

import DirectorDashboard from "./pages/director/DirectorDashboard";

// =====================================================
// STUDENT
// =====================================================

import StudentDashboard from "./pages/student/StudentDashboard";
import Issues from "./pages/student/Issues";
import CareerHub from "./pages/student/CareerHub";
import Notifications from "./pages/student/Notifications";
import Profile from "./pages/student/Profile";
import Calendar from "./pages/student/Calendar";
import CertificationHub from "./pages/student/CertificationHub";
import CybersecurityAcademy from "./pages/student/CybersecurityAcademy";

// =====================================================
// ADMIN
// =====================================================

import AdminDashboard from "./pages/admin/AdminDashboard";
import IssuesManagement from "./pages/admin/IssuesManagement";
import AdminAccountManagement from "./pages/admin/AdminAccountManagement";
import CareerManagement from "./pages/admin/CareerManagement";
import StudentManagement from "./pages/admin/StudentManagement";
import AdminCalendar from "./pages/admin/AdminCalendar";
import CertificationManagement from "./pages/admin/CertificationManagement";

// =====================================================
// AUTH CONTEXT
// =====================================================

import {
  useAuth,
  type CampusProfile,
  type CampusUserRole,
} from "./contexts/AuthContext";

// =====================================================
// HELPERS
// =====================================================

const ADMIN_ROLES: CampusUserRole[] = [
  "admin",
  "faculty",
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
              : "Unable to load your profile."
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
// STUDENT AND ADMIN ROUTE PROTECTION
// =====================================================

function ProtectedRoute({
  role,
}: {
  role: "student" | "admin";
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
  role: "student" | "admin";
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
// ACADEMICS WORKSPACE
// Separate from PortalLayout
// =====================================================

const academicsNavigation = [
  {
    label: "Home",
    path: "/student/academics",
    icon: Home,
    end: true,
  },
  {
    label: "Notes",
    path: "/student/academics/notes",
    icon: NotebookPen,
    end: false,
  },
  {
    label: "Assignments",
    path: "/student/academics/assignments",
    icon: ClipboardList,
    end: false,
  },
  {
    label: "Timetable",
    path: "/student/academics/timetable",
    icon: CalendarDays,
    end: false,
  },
];

function AcademicsLayout() {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-[#F5EFE7] text-[#35251E] dark:bg-[#151311] dark:text-[#F5EDE4]">
      {/* TOP HEADER */}

      <header className="sticky top-0 z-40 border-b border-[#E5D8C9] bg-[#FBF7F1]/95 backdrop-blur-xl dark:border-[#39302A] dark:bg-[#1C1916]/95">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/student/dashboard"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8DCCE] bg-white text-[#76513C] transition hover:bg-[#F1E5D8] dark:border-[#42362D] dark:bg-[#29231E] dark:text-[#E9B991]"
              title="Back to Student Portal"
            >
              <ArrowLeft size={18} />
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#492E25] text-[#F7E9D8]">
                <GraduationCap size={20} />
              </div>

              <div>
                <p className="text-[15px] font-bold tracking-tight">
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

      {/* CONTENT */}

      <main className="mx-auto min-h-[calc(100vh-100px)] max-w-7xl px-4 pb-32 pt-7 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      {/* FLOATING ACADEMICS NAVIGATION */}
      <nav
        aria-label="Academics navigation"
        className="fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-40px)] max-w-[400px] -translate-x-1/2"
      >
        <div className="flex h-[68px] items-center justify-around gap-1 rounded-full border border-[#E6D9CC] bg-[#FFFDF9]/95 px-2 shadow-[0_8px_28px_rgba(66,44,36,0.18)] backdrop-blur-2xl dark:border-[#4A382C] dark:bg-[#211D19]/95">
          {academicsNavigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                aria-label={item.label}
                className="group flex h-full min-w-0 flex-1 items-center justify-center"
              >
                {({ isActive }) => (
                  <div
                    className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2 transition-all duration-200 ${
                      isActive
                        ? "-translate-y-1 bg-[#704632] text-[#FFF7ED] shadow-[0_5px_14px_rgba(112,70,50,0.28)] dark:bg-[#B77B55] dark:text-[#211711]"
                        : "text-[#9A897B] hover:bg-[#F2E7DC] hover:text-[#654331] dark:text-[#B2A092] dark:hover:bg-[#382B23]"
                    }`}
                  >
                    <Icon size={20} strokeWidth={isActive ? 2.4 : 1.8} />
                    <span className="truncate text-[10px] font-semibold">
                      {item.label}
                    </span>
                  </div>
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
      description: "Access your academic notes and learning materials.",
      icon: NotebookPen,
      path: "/student/academics/notes",
      number: "01",
    },
    {
      title: "Assignments",
      description: "Keep track of coursework and submissions.",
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
      description: "Prepare using approved papers and question banks.",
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
      description: "View your recorded attendance.",
      icon: CheckCircle2,
      path: "/student/academics/attendance",
      number: "06",
    },
    {
      title: "Study Planner",
      description: "Plan your weekly study goals and revision sessions.",
      icon: Clock3,
      path: "/student/academics/study-planner",
      number: "07",
    },
  ];

  return (
    <div className="space-y-8">
      {/* INTRO */}

      <section>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#A47758]">
          YOUR LEARNING SPACE
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Academics<span className="text-[#A96540]">.</span>
        </h1>

        <p className="mt-2 text-sm text-[#8E7969] dark:text-[#B2A092]">
          Everything you need to stay ahead in your academic journey.
        </p>
      </section>

      {/* WELCOME CARD */}

      <section className="relative overflow-hidden rounded-[28px] bg-[#422C24] p-6 text-[#F9EDE0] sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-[#A87B5D]/30" />
        <div className="pointer-events-none absolute -right-4 -top-8 h-44 w-44 rounded-full border border-[#A87B5D]/30" />

        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#B48A6C]/40 bg-[#674535]/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#EBC8A7]">
            <Sparkles size={12} />
            Your academic workspace
          </span>

          <h2 className="mt-5 text-2xl font-bold leading-tight sm:text-3xl">
            Keep learning.
            <br />
            Keep moving forward.
          </h2>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#D5BDA8]">
            Your notes, coursework, learning resources and academic tools,
            organised in one place.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/student/academics/notes"
              className="inline-flex items-center gap-2 rounded-xl bg-[#F2E4D4] px-5 py-3 text-xs font-bold text-[#422C24] transition hover:bg-white"
            >
              Explore notes
              <ArrowRight size={15} />
            </Link>
          </div>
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

      {/* MODULES */}

      <section>
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A47758]">
              LEARNING TOOLS
            </p>
            <h2 className="mt-1 text-xl font-bold">
              Your academics
            </h2>
          </div>

          <span className="text-xs text-[#9B8776]">
            7 modules
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

      {/* AI TOOLS */}

      <section className="rounded-3xl border border-[#E4D5C6] bg-[#F0E4D7] p-6 dark:border-[#45352A] dark:bg-[#2B231D] sm:p-7">
        <div className="flex items-center gap-3">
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

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            {
              name: "AI Notes Summarizer",
              description: "Summarise teacher-approved notes with source references.",
              path: "/student/academics/ai-notes-summarizer",
            },
            {
              name: "AI Quiz Generator",
              description: "Generate practice quizzes from approved learning material.",
              path: "/student/academics/ai-quiz-generator",
            },
            {
              name: "AI Academic Assistant",
              description: "Get answers grounded in your assigned academic resources.",
              path: "/student/academics/ai-assistant",
            },
          ].map((tool) => (
            <Link
              key={tool.path}
              to={tool.path}
              className="rounded-xl border border-[#E1D0C0] bg-[#FCF8F2] p-4 transition hover:-translate-y-0.5 hover:border-[#B68B6D] hover:shadow-md dark:border-[#4A382C] dark:bg-[#211D19]"
            >
              <Sparkles size={17} className="text-[#A76C47]" />
              <p className="mt-3 text-sm font-semibold">{tool.name}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-[#9B8776]">
                {tool.description}
              </p>
              <p className="mt-3 text-[10px] font-bold text-[#985D3D] dark:text-[#E5B18A]">
                Explore tool →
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
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
          LEARNING MATERIALS
        </p>
        <h1 className="mt-2 text-3xl font-bold">Notes Library</h1>
        <p className="mt-2 text-sm text-[#927E6D]">
          Teacher-approved notes and academic resources.
        </p>
      </section>

      <AcademicEmptyState
        icon={NotebookPen}
        title="Your notes will appear here"
        description="Approved notes and learning materials assigned to your course will be available here."
      />
    </div>
  );
}

// =====================================================
// ASSIGNMENTS PAGE
// =====================================================

function AcademicsAssignments() {
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
          COURSEWORK
        </p>
        <h1 className="mt-2 text-3xl font-bold">Assignments</h1>
        <p className="mt-2 text-sm text-[#927E6D]">
          Track your academic work and submission deadlines.
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {["All", "Pending", "Submitted"].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-4 text-center text-sm font-semibold dark:border-[#3B3029] dark:bg-[#211D19]"
          >
            {item}
          </div>
        ))}
      </div>

      <AcademicEmptyState
        icon={ClipboardList}
        title="No assignments yet"
        description="Assignments published by your assigned faculty will appear here."
      />
    </div>
  );
}

// =====================================================
// TIMETABLE PAGE
// =====================================================

function AcademicsTimetable() {
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
          CLASS SCHEDULE
        </p>
        <h1 className="mt-2 text-3xl font-bold">Timetable</h1>
        <p className="mt-2 text-sm text-[#927E6D]">
          Your weekly lectures and practical sessions.
        </p>
      </section>

      <AcademicEmptyState
        icon={CalendarDays}
        title="Timetable not published"
        description="Your college timetable will appear here once it has been published."
      />
    </div>
  );
}

// =====================================================
// OTHER ACADEMICS MODULES
// =====================================================

function AcademicsModule({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: typeof BookOpen;
}) {
  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
          ACADEMIC RESOURCES
        </p>
        <h1 className="mt-2 text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-[#927E6D]">{description}</p>
      </section>

      <AcademicEmptyState
        icon={icon}
        title={`${title} is being prepared`}
        description="This module will be connected to your approved academic resources and records."
      />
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
      {/* PUBLIC HOME */}

      <Route path="/" element={<HomeRedirect />} />

      {/* PASSWORD RECOVERY */}

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      <Route
        path="/reset-password"
        element={<ResetPassword />}
      />

      {/* REGISTRATION */}

      <Route
        path="/register"
        element={<Register />}
      />

      {/* LOGIN */}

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

      {/* STUDENT AUTHENTICATION */}

      <Route element={<ProtectedRoute role="student" />}>
        {/* INDEPENDENT ACADEMICS WORKSPACE */}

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
            element={<AcademicsAssignments />}
          />

          <Route
            path="timetable"
            element={<AcademicsTimetable />}
          />

          <Route
            path="exams"
            element={
              <AcademicsModule
                title="Exam Preparation"
                description="Previous-year papers, model papers and approved practice resources."
                icon={Target}
              />
            }
          />

          <Route
            path="question-bank"
            element={
              <AcademicsModule
                title="Question Bank"
                description="Explore approved and source-attributed academic questions."
                icon={BookOpen}
              />
            }
          />

          <Route
            path="attendance"
            element={
              <AcademicsModule
                title="Attendance Tracker"
                description="View attendance records published by your college."
                icon={CheckCircle2}
              />
            }
          />

          <Route
            path="study-planner"
            element={
              <AcademicsModule
                title="Study Planner"
                description="Organise your personal study goals and tasks."
                icon={Clock3}
              />
            }
          />
          <Route
            path="ai-notes-summarizer"
            element={
              <AcademicsModule
                title="AI Notes Summarizer"
                description="Summarise teacher-approved notes and PDFs with references to the original learning material."
                icon={Sparkles}
              />
            }
          />
          <Route
            path="ai-quiz-generator"
            element={
              <AcademicsModule
                title="AI Quiz Generator"
                description="Create topic-based practice quizzes from approved academic content. Generated practice questions are kept separate from official examination questions."
                icon={Target}
              />
            }
          />
          <Route
            path="ai-assistant"
            element={
              <AcademicsModule
                title="AI Academic Assistant"
                description="Get answers grounded only in teacher-approved notes, FAQs, assignment instructions and course materials, with source references."
                icon={Sparkles}
              />
            }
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
