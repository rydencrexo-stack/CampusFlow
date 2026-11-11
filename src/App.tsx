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
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  ArrowLeft,
  Construction,
  LogOut,
  LoaderCircle,
} from "lucide-react";

// =====================================================
// LAYOUT
// =====================================================

import PortalLayout from "./layouts/PortalLayout";
import SettingsPage from "./pages/shared/Settings";

// =====================================================
// PUBLIC PAGES
// =====================================================

import Landing from "./pages/Landing";

// =====================================================
// AUTHENTICATION PAGES
// =====================================================

import Register from "./pages/student/Register";
import Login from "./pages/student/Login";
import ForgotPassword from "./pages/student/ForgotPassword";
import ResetPassword from "./pages/student/ResetPassword";

import DirectorLogin from "./pages/director/DirectorLogin";

// =====================================================
// DIRECTOR PAGES
// =====================================================

import DirectorDashboard from "./pages/director/DirectorDashboard";

// =====================================================
// STUDENT PAGES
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
// ADMIN PAGES
// =====================================================

import AdminDashboard from "./pages/admin/AdminDashboard";
import IssuesManagement from "./pages/admin/IssuesManagement";
import AdminAccountManagement from "./pages/admin/AdminAccountManagement";
import CareerManagement from "./pages/admin/CareerManagement";
import StudentManagement from "./pages/admin/StudentManagement";
import AdminCalendar from "./pages/admin/AdminCalendar";
import CertificationManagement from "./pages/admin/CertificationManagement";

// =====================================================
// AUTHENTICATION CONTEXT
// =====================================================

import {
  useAuth,
  type CampusProfile,
  type CampusUserRole,
} from "./contexts/AuthContext";

// =====================================================
// COMMON HELPERS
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
// SESSION ERROR / RESTRICTION SCREEN
// =====================================================

function SessionStatePage({
  message,
}: {
  message: string;
}) {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    if (busy) return;

    setBusy(true);

    try {
      await signOut();

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      console.error(
        "CampusFlow sign-out error:",
        error
      );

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
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#382A22] px-4 text-sm font-semibold text-white transition hover:bg-[#49372C] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-700 dark:hover:bg-slate-600"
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

        <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Module under development
        </div>

        <div>
          <Link
            to={homePath}
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#382A22] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#49372C] dark:bg-slate-700 dark:hover:bg-slate-600"
          >
            <ArrowLeft size={15} />
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// PROFILE BOOTSTRAP
// =====================================================

function ProfileBootstrap({
  children,
}: {
  children: ReactNode;
}) {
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
      if (loading || !user || profile) {
        return;
      }

      try {
        setRefreshError("");

        await refreshProfile();
      } catch (error) {
        console.error(
          "CampusFlow profile refresh failed:",
          error
        );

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
  }, [
    user?.id,
    profile,
    loading,
    refreshProfile,
  ]);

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
  const {
    user,
    profile,
    loading,
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Outlet />;
  }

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
        <Navigate
          to={getHomePath(profile)}
          replace
        />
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

  const {
    user,
    loading,
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
        }}
      />
    );
  }

  return (
    <ProfileBootstrap>
      <ProtectedProfileContent role={role} />
    </ProfileBootstrap>
  );
}

// =====================================================
// PROTECTED PROFILE CONTENT
// =====================================================

function ProtectedProfileContent({
  role,
}: {
  role: "student" | "admin";
}) {
  const {
    user,
    profile,
  } = useAuth();

  if (!user || !profile) {
    return <LoadingScreen />;
  }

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

  // Directors must never enter student or admin portals.
  if (profile.role === "director") {
    return (
      <Navigate
        to="/director/dashboard"
        replace
      />
    );
  }

  // Only student accounts can access student routes.
  if (role === "student" && profile.role !== "student") {
    return (
      <Navigate
        to={getHomePath(profile)}
        replace
      />
    );
  }

  // Only recognized administrator roles can access admin routes.
  if (role === "admin" && !isAdminRole(profile.role)) {
    return (
      <Navigate
        to={getHomePath(profile)}
        replace
      />
    );
  }

  return <Outlet />;
}

// =====================================================
// DIRECTOR ROUTE PROTECTION
// =====================================================

function DirectorProtectedRoute() {
  const {
    user,
    loading,
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return (
      <Navigate
        to="/director/login"
        replace
      />
    );
  }

  return (
    <ProfileBootstrap>
      <ProtectedDirectorContent />
    </ProfileBootstrap>
  );
}

// =====================================================
// PROTECTED DIRECTOR CONTENT
// =====================================================

function ProtectedDirectorContent() {
  const {
    user,
    profile,
  } = useAuth();

  if (!user || !profile) {
    return <LoadingScreen />;
  }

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

  // Strict Director role verification.
  if (profile.role !== "director") {
    return (
      <Navigate
        to={getHomePath(profile)}
        replace
      />
    );
  }

  return <Outlet />;
}

// =====================================================
// DEFAULT HOME ROUTE
// =====================================================

function HomeRedirect() {
  const {
    user,
    profile,
    loading,
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Landing />;
  }

  return (
    <ProfileBootstrap>
      {profile ? (
        profile.account_status === "active" ? (
          <Navigate
            to={getHomePath(profile)}
            replace
          />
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
// STUDENT PLACEHOLDER MODULES
// =====================================================

const studentPages = [
  {
  path: "academics",
  title: "Academics",
  description:
    "Access academic notes, assignments, practicals, timetable information and learning resources.",
  },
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
// MAIN APP ROUTES
// =====================================================

function AppRoutes() {
  return (
    <Routes>
      {/* =================================================
          PUBLIC HOME
      ================================================= */}

      <Route
        path="/"
        element={<HomeRedirect />}
      />

      {/* =================================================
          PASSWORD RECOVERY
      ================================================= */}

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      <Route
        path="/reset-password"
        element={<ResetPassword />}
      />

      {/* =================================================
          PUBLIC REGISTRATION
      ================================================= */}

      <Route
        path="/register"
        element={<Register />}
      />

      {/* =================================================
          PUBLIC LOGIN ROUTES
      ================================================= */}

      <Route element={<PublicOnly />}>
        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/director/login"
          element={<DirectorLogin />}
        />
      </Route>

      {/* =================================================
          DIRECTOR CONSOLE
          Separate from Student and Admin Portals
      ================================================= */}

      <Route element={<DirectorProtectedRoute />}>
        <Route
          path="/director"
          element={<Outlet />}
        >
          <Route
            index
            element={
              <Navigate
                to="dashboard"
                replace
              />
            }
          />

          <Route
            path="dashboard"
            element={<DirectorDashboard />}
          />
        </Route>
      </Route>

      {/* =================================================
          STUDENT PORTAL
      ================================================= */}

      <Route element={<ProtectedRoute role="student" />}>
        <Route
          path="/student"
          element={<PortalLayout role="student" />}
        >
          <Route
            index
            element={
              <Navigate
                to="dashboard"
                replace
              />
            }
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

      {/* =================================================
          ADMIN PORTAL
      ================================================= */}

      <Route element={<ProtectedRoute role="admin" />}>
        <Route
          path="/admin"
          element={<PortalLayout role="admin" />}
        >
          <Route
            index
            element={
              <Navigate
                to="overview"
                replace
              />
            }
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

      {/* =================================================
          UNKNOWN ROUTES
      ================================================= */}

      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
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