import { useEffect, useMemo, useState, type ComponentType } from "react";
import { Link } from "react-router-dom";

import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  FileClock,
  GraduationCap,
  LoaderCircle,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Users,
  UserPlus,
  BriefcaseBusiness,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

import { getAllIssues } from "../../lib/issues";
import { getAllCampusEvents, type CampusEvent } from "../../lib/calendar";
import {
  getAdminCertificationData,
  type AdminCertificationData,
} from "../../lib/certifications";

// =====================================================
// TYPES
// =====================================================

type VerificationStatus = "pending" | "verified" | "rejected";
type AccountStatus = "active" | "restricted" | "inactive";

interface StudentRecord {
  id: string;
  email: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  full_name: string;
  course: string | null;
  custom_course: string | null;
  academic_year: string | null;
  verification_status: VerificationStatus;
  account_status: AccountStatus;
  created_at: string;
  last_seen: string | null;
}

interface StudentListResponse {
  students: StudentRecord[];
  total: number;
  offset: number;
  pageSize: number;
}

type CampusIssue = Awaited<
  ReturnType<typeof getAllIssues>
>[number];

type IconComponent = ComponentType<{
  size?: number;
  strokeWidth?: number;
  className?: string;
}>;

interface DashboardStat {
  label: string;
  value: string;
  detail: string;
  icon: IconComponent;
  style: string;
  to: string;
}

interface RegistrationDay {
  day: string;
  date: string;
  count: number;
}

interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  date: string;
  icon: IconComponent;
  color: string;
}

// =====================================================
// CONSTANTS
// =====================================================

const PAGE_SIZE_FALLBACK = 100;
const MAX_STUDENT_DIRECTORY_RECORDS = 10000;

// =====================================================
// HELPERS
// =====================================================

function getGreeting(): string {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";

  return "Good evening";
}

function getStudentName(student: StudentRecord): string {
  return (
    student.full_name?.trim() ||
    [
      student.first_name,
      student.middle_name,
      student.last_name,
    ]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    "Unnamed student"
  );
}

function getCourseLabel(student: StudentRecord): string {
  const course =
    student.course === "Other"
      ? student.custom_course
      : student.course;

  return [course, student.academic_year]
    .filter(Boolean)
    .join(" · ") || "Academic details unavailable";
}

function formatDate(value?: string | null): string {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not provided";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value?: string | null): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getEventStart(event: CampusEvent): Date | null {
  const date = new Date(`${event.date}T${event.startTime}:00`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatEventTime(event: CampusEvent): string {
  const date = getEventStart(event);

  if (!date) return event.startTime;

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getStudentManagementError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unable to load student management data.";
}

// =====================================================
// STUDENT MANAGEMENT EDGE FUNCTION
// =====================================================

async function loadStudentDirectory(): Promise<{
  students: StudentRecord[];
  total: number;
}> {
  const allStudents: StudentRecord[] = [];

  let offset = 0;
  let total = 0;
  let pageSize = PAGE_SIZE_FALLBACK;

  do {
    const { data, error } = await supabase.functions.invoke(
      "admin-student-management",
      {
        body: {
          action: "list",
          offset,
        },
      },
    );

    if (error) {
      let message =
        error.message || "Student directory request failed.";

      const context = (
        error as unknown as { context?: unknown }
      ).context;

      if (context instanceof Response) {
        try {
          const body = (await context.clone().json()) as {
            error?: string;
          };

          if (body.error?.trim()) {
            message = body.error;
          }
        } catch {
          // Preserve the original Edge Function error.
        }
      }

      throw new Error(message);
    }

    if (!data || typeof data !== "object") {
      throw new Error(
        "The student management service returned an empty response.",
      );
    }

    const response = data as StudentListResponse & {
      error?: string;
    };

    if (response.error) {
      throw new Error(response.error);
    }

    if (!Array.isArray(response.students)) {
      throw new Error(
        "The student management service returned an invalid student list.",
      );
    }

    allStudents.push(...response.students);

    const reportedTotal = Number(response.total);

    total = Number.isFinite(reportedTotal)
      ? reportedTotal
      : allStudents.length;

    const reportedPageSize = Number(response.pageSize);

    pageSize =
      Number.isInteger(reportedPageSize) &&
      reportedPageSize > 0
        ? reportedPageSize
        : PAGE_SIZE_FALLBACK;

    if (response.students.length === 0) {
      break;
    }

    offset += pageSize;
  } while (
    allStudents.length < total &&
    pageSize > 0 &&
    offset < MAX_STUDENT_DIRECTORY_RECORDS
  );

  return {
    students: allStudents,
    total,
  };
}

// =====================================================
// REUSABLE COMPONENTS
// =====================================================

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  style,
  to,
}: DashboardStat) {
  return (
    <Link
      to={to}
      className="group rounded-xl border border-slate-200/80 bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between">
        <div className={`rounded-xl p-2.5 ${style}`}>
          <Icon size={19} strokeWidth={1.8} />
        </div>

        <ArrowUpRight
          size={16}
          className="text-slate-300 transition group-hover:text-teal-600"
        />
      </div>

      <div className="mt-4">
        <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {value}
        </p>

        <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </p>

        <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
          {detail}
        </p>
      </div>
    </Link>
  );
}

function ErrorNotice({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
    >
      <div className="flex items-center gap-2 font-semibold">
        <AlertCircle size={14} />
        Unable to load this data
      </div>

      <p className="mt-1 break-words">{message}</p>
    </div>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-400">
      <LoaderCircle size={16} className="animate-spin" />
      {label}
    </div>
  );
}

// =====================================================
// MAIN ADMIN DASHBOARD
// =====================================================

export default function AdminDashboard() {
  const {
    user,
    profile,
    loading: authLoading,
  } = useAuth();

  // ---------------------------------------------------
  // PERMISSIONS
  // ---------------------------------------------------

  const isCentralAdmin =
    profile?.role === "admin" &&
    profile?.is_primary_admin === true &&
    profile?.account_status === "active";

  const isVerificationAdmin =
    profile?.role === "verification-admin" &&
    profile?.account_status === "active";

  const canReviewStudents =
    isCentralAdmin || isVerificationAdmin;

  const adminName =
    profile?.first_name?.trim() || "Admin";

  // ---------------------------------------------------
  // DATA
  // ---------------------------------------------------

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [studentTotal, setStudentTotal] = useState(0);

  const [issues, setIssues] = useState<CampusIssue[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);

  const [certificationData, setCertificationData] =
    useState<AdminCertificationData>({
      progress: [],
      submissions: [],
      students: [],
    });

  // ---------------------------------------------------
  // LOADING AND ERROR STATES
  // ---------------------------------------------------

  const [loading, setLoading] = useState(true);

  const [studentsError, setStudentsError] = useState("");
  const [issuesError, setIssuesError] = useState("");
  const [eventsError, setEventsError] = useState("");
  const [certificationError, setCertificationError] = useState("");

  const [lastUpdated, setLastUpdated] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // ---------------------------------------------------
  // LOAD ADMIN DASHBOARD DATA
  // ---------------------------------------------------

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function loadDashboard() {
      if (!user || !profile) {
        setLoading(false);

        setStudentsError("Administrator sign-in is required.");
        setIssuesError("Administrator sign-in is required.");
        setEventsError("Administrator sign-in is required.");
        setCertificationError("Administrator sign-in is required.");

        return;
      }

      setLoading(true);

      setStudentsError("");
      setIssuesError("");
      setEventsError("");
      setCertificationError("");

      const studentRequest = canReviewStudents
        ? loadStudentDirectory()
        : Promise.reject(
            new Error(
              "Only the Central Admin or Verification Admin can view student directory statistics.",
            ),
          );

      const certificationRequest = isCentralAdmin
        ? getAdminCertificationData()
        : Promise.reject(
            new Error(
              "Certificate review statistics are available to the Central Admin.",
            ),
          );

      const results = await Promise.allSettled([
        studentRequest,
        getAllIssues(),
        getAllCampusEvents(),
        certificationRequest,
      ]);

      if (cancelled) return;

      const [
        studentResult,
        issueResult,
        eventResult,
        certificationResult,
      ] = results;

      // STUDENT DIRECTORY
      if (studentResult.status === "fulfilled") {
        setStudents(studentResult.value.students);
        setStudentTotal(studentResult.value.total);
      } else {
        setStudents([]);
        setStudentTotal(0);
        setStudentsError(
          getStudentManagementError(studentResult.reason),
        );
      }

      // CAMPUS ISSUES
      if (issueResult.status === "fulfilled") {
        setIssues(issueResult.value);
      } else {
        setIssues([]);
        setIssuesError(
          getStudentManagementError(issueResult.reason),
        );
      }

      // CAMPUS EVENTS
      if (eventResult.status === "fulfilled") {
        setEvents(eventResult.value);
      } else {
        setEvents([]);
        setEventsError(
          getStudentManagementError(eventResult.reason),
        );
      }

      // CERTIFICATION DATA
      if (certificationResult.status === "fulfilled") {
        setCertificationData(certificationResult.value);
      } else {
        setCertificationData({
          progress: [],
          submissions: [],
          students: [],
        });

        setCertificationError(
          getStudentManagementError(certificationResult.reason),
        );
      }

      setLastUpdated(new Date().toISOString());
      setLoading(false);
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    user,
    profile,
    canReviewStudents,
    isCentralAdmin,
    refreshKey,
  ]);

  // ---------------------------------------------------
  // DERIVED STUDENT STATISTICS
  // ---------------------------------------------------

  const activeAccounts = useMemo(
    () =>
      students.filter(
        (student) => student.account_status === "active",
      ).length,
    [students],
  );

  const pendingVerification = useMemo(
    () =>
      students.filter(
        (student) => student.verification_status === "pending",
      ).length,
    [students],
  );

  const verifiedStudents = useMemo(
    () =>
      students.filter(
        (student) => student.verification_status === "verified",
      ).length,
    [students],
  );

  const rejectedStudents = useMemo(
    () =>
      students.filter(
        (student) => student.verification_status === "rejected",
      ).length,
    [students],
  );

  // ---------------------------------------------------
  // ISSUE STATISTICS
  // ---------------------------------------------------

  const openIssues = useMemo(
    () =>
      issues.filter(
        (issue) =>
          !["resolved", "rejected"].includes(issue.status),
      ).length,
    [issues],
  );

  // ---------------------------------------------------
  // EVENT STATISTICS
  // ---------------------------------------------------

  const upcomingEvents = useMemo(() => {
    const now = new Date();

    return events
      .filter((event) => {
        if (event.status !== "Published") return false;

        const start = getEventStart(event);

        return Boolean(
          start && start.getTime() >= now.getTime(),
        );
      })
      .sort((a, b) => {
        const first = getEventStart(a)?.getTime() ?? 0;
        const second = getEventStart(b)?.getTime() ?? 0;

        return first - second;
      });
  }, [events]);

  // ---------------------------------------------------
  // CERTIFICATION STATISTICS
  // ---------------------------------------------------

  const pendingCertificates = useMemo(
    () =>
      certificationData.submissions.filter(
        (item) => item.status === "Pending",
      ).length,
    [certificationData],
  );

  const verifiedCertificates = useMemo(
    () =>
      certificationData.submissions.filter(
        (item) => item.status === "Verified",
      ).length,
    [certificationData],
  );

  const rejectedCertificates = useMemo(
    () =>
      certificationData.submissions.filter(
        (item) => item.status === "Rejected",
      ).length,
    [certificationData],
  );

  // ---------------------------------------------------
  // REGISTRATION CHART
  // ---------------------------------------------------

  const registrationDays = useMemo<RegistrationDay[]>(() => {
    const today = new Date();

    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);

      date.setHours(0, 0, 0, 0);
      date.setDate(today.getDate() - (6 - index));

      const dateKey = getLocalDateKey(date);

      const count = students.filter((student) => {
        const created = new Date(student.created_at);

        if (Number.isNaN(created.getTime())) return false;

        return getLocalDateKey(created) === dateKey;
      }).length;

      return {
        day: new Intl.DateTimeFormat("en-IN", {
          weekday: "short",
        }).format(date),
        date: dateKey,
        count,
      };
    });

    return days;
  }, [students]);

  const maximumRegistrationCount = Math.max(
    1,
    ...registrationDays.map((item) => item.count),
  );

  // ---------------------------------------------------
  // VERIFICATION CHART
  // ---------------------------------------------------

  const verificationTotal =
    verifiedStudents +
    pendingVerification +
    rejectedStudents;

  const verifiedDegrees =
    verificationTotal > 0
      ? (verifiedStudents / verificationTotal) * 360
      : 0;

  const pendingDegrees =
    verificationTotal > 0
      ? ((verifiedStudents + pendingVerification) /
          verificationTotal) *
        360
      : 0;

  const verificationGradient =
    verificationTotal === 0
      ? "conic-gradient(#e2e8f0 0deg 360deg)"
      : `conic-gradient(
          #0f766e 0deg ${verifiedDegrees}deg,
          #eab308 ${verifiedDegrees}deg ${pendingDegrees}deg,
          #ef4444 ${pendingDegrees}deg 360deg
        )`;

  const verifiedPercentage =
    verificationTotal > 0
      ? Math.round(
          (verifiedStudents / verificationTotal) * 100,
        )
      : 0;

  // ---------------------------------------------------
  // RECENT REGISTRATIONS
  // ---------------------------------------------------

  const recentStudents = useMemo(
    () =>
      [...students]
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime(),
        )
        .slice(0, 5),
    [students],
  );

  // ---------------------------------------------------
  // RECENT ACTIVITY
  // Only actual registrations and issue submissions are shown.
  // This is not presented as a complete audit log.
  // ---------------------------------------------------

  const recentActivity = useMemo<ActivityItem[]>(() => {
    const registrationItems: ActivityItem[] = students.map(
      (student) => ({
        id: `registration-${student.id}`,
        title: "New student registered",
        detail: `${getStudentName(student)} · ${getCourseLabel(student)}`,
        date: student.created_at,
        icon: UserPlus,
        color: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300",
      }),
    );

    const issueItems: ActivityItem[] = issues.map((issue) => ({
      id: `issue-${issue.id}`,
      title: issue.isConfidential
        ? "Confidential issue submitted"
        : "New issue submitted",
      detail: issue.isConfidential
        ? "Student identity protected"
        : `${issue.category} · ${issue.title}`,
      date: issue.createdAt,
      icon: MessageSquare,
      color: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300",
    }));

    return [...registrationItems, ...issueItems]
      .filter((item) => !Number.isNaN(new Date(item.date).getTime()))
      .sort(
        (a, b) =>
          new Date(b.date).getTime() -
          new Date(a.date).getTime(),
      )
      .slice(0, 6);
  }, [students, issues]);

  // ---------------------------------------------------
  // DASHBOARD STATISTICS
  // ---------------------------------------------------

  const dashboardStats: DashboardStat[] = [
    {
      label: "Registered students",
      value: loading
        ? "—"
        : studentsError
          ? "Unavailable"
          : studentTotal.toLocaleString("en-IN"),
      detail: loading
        ? "Loading student directory"
        : studentsError
          ? "Student statistics unavailable"
          : "Registered student accounts",
      icon: Users,
      style: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300",
      to: "/admin/users",
    },
    {
      label: "Active accounts",
      value: loading
        ? "—"
        : studentsError
          ? "Unavailable"
          : activeAccounts.toLocaleString("en-IN"),
      detail: "Accounts with active status",
      icon: Activity,
      style: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300",
      to: "/admin/active-users",
    },
    {
      label: "Pending verification",
      value: loading
        ? "—"
        : studentsError
          ? "Unavailable"
          : pendingVerification.toLocaleString("en-IN"),
      detail: "Requires document review",
      icon: FileClock,
      style: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300",
      to: "/admin/verification",
    },
    {
      label: "Open issues",
      value: loading
        ? "—"
        : issuesError
          ? "Unavailable"
          : openIssues.toLocaleString("en-IN"),
      detail: "Awaiting resolution or rejection",
      icon: MessageSquare,
      style: "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300",
      to: "/admin/issues",
    },
    {
      label: "Upcoming events",
      value: loading
        ? "—"
        : eventsError
          ? "Unavailable"
          : upcomingEvents.length.toLocaleString("en-IN"),
      detail: "Published campus events",
      icon: CalendarDays,
      style: "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300",
      to: "/admin/calendar",
    },
    {
      label: "Pending certificates",
      value: loading
        ? "—"
        : certificationError
          ? "Unavailable"
          : pendingCertificates.toLocaleString("en-IN"),
      detail: "Awaiting Central Admin review",
      icon: GraduationCap,
      style: "bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300",
      to: "/admin/certifications",
    },
  ];

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="space-y-6">

      {/* WELCOME BANNER */}

      <section className="relative overflow-hidden rounded-2xl bg-[#123C43] px-6 py-7 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />
        <div className="pointer-events-none absolute -bottom-32 right-44 h-64 w-64 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[1.5px] text-teal-100">
                CENTRAL ADMINISTRATION
              </span>

              <span className="text-xs text-teal-200/70">
                Platform overview
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {getGreeting()}, {adminName}.
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-teal-100/80">
                Here's what's happening across your campus today.
                Stay on top of registrations, resources and student activity.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-teal-50">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Supabase-connected dashboard
              </span>

              {lastUpdated && (
                <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-teal-50">
                  Updated {formatDateTime(lastUpdated)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:flex-col sm:items-center">
            <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.07] sm:flex">
              <ShieldCheck size={43} strokeWidth={1.3} />
            </div>

            <button
              type="button"
              onClick={() => setRefreshKey((value) => value + 1)}
              disabled={loading}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin" : ""}
              />
              Refresh dashboard
            </button>
          </div>
        </div>
      </section>

      {/* STATISTICS */}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {dashboardStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      {/* REGISTRATION + VERIFICATION ANALYTICS */}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.3fr_0.7fr]">

        {/* REGISTRATION CHART */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Registration activity
              </h2>

              <p className="mt-1 text-[11px] text-slate-400">
                Student registrations over the last 7 days
              </p>
            </div>

            <span className="rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              Last 7 days
            </span>
          </div>

          {loading ? (
            <LoadingState label="Loading registration activity..." />
          ) : studentsError ? (
            <div className="mt-5">
              <ErrorNotice message={studentsError} />
            </div>
          ) : (
            <div className="mt-6 flex h-48 items-end justify-between gap-3">
              {registrationDays.map((item) => {
                const height =
                  item.count === 0
                    ? 3
                    : Math.max(
                        8,
                        (item.count / maximumRegistrationCount) * 100,
                      );

                return (
                  <div
                    key={item.date}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {item.count}
                    </span>

                    <div className="flex h-[125px] w-full items-end overflow-hidden rounded-t-md bg-slate-50 dark:bg-slate-800">
                      <div
                        className="w-full rounded-t-md bg-teal-600 transition-all"
                        style={{ height: `${height}%` }}
                        title={`${item.count} registrations`}
                      />
                    </div>

                    <span className="text-[10px] text-slate-400">
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-3 text-[10px] text-slate-400">
            Based on student profile registration dates.
          </p>
        </div>

        {/* VERIFICATION OVERVIEW */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Verification overview
          </h2>

          <p className="mt-1 text-[11px] text-slate-400">
            Student document review status
          </p>

          {loading ? (
            <LoadingState label="Loading verification statistics..." />
          ) : studentsError ? (
            <div className="mt-5">
              <ErrorNotice message={studentsError} />
            </div>
          ) : (
            <>
              <div className="mt-6 flex items-center justify-center">
                <div
                  className="relative flex h-40 w-40 items-center justify-center rounded-full"
                  style={{
                    background: verificationGradient,
                  }}
                >
                  <div className="flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full bg-white dark:bg-slate-900">
                    <span className="text-3xl font-bold text-slate-900 dark:text-white">
                      {verifiedPercentage}%
                    </span>

                    <span className="text-[10px] text-slate-400">
                      Verified
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-teal-600" />
                    Verified
                  </span>

                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {verifiedStudents}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Pending
                  </span>

                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {pendingVerification}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    Rejected
                  </span>

                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {rejectedStudents}
                  </span>
                </div>
              </div>
            </>
          )}

          <Link
            to="/admin/verification"
            className="mt-5 flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-teal-950/30 dark:hover:text-teal-300"
          >
            Review documents
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>

      {/* RECENT STUDENTS + RECENT ACTIVITY */}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">

        {/* RECENT REGISTRATIONS */}

        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-3 p-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Recent registrations
              </h2>

              <p className="mt-1 text-[11px] text-slate-400">
                Latest students joining CampusFlow
              </p>
            </div>

            <Link
              to="/admin/users"
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 dark:text-teal-400"
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <LoadingState label="Loading student registrations..." />
          ) : studentsError ? (
            <div className="px-5 pb-5">
              <ErrorNotice message={studentsError} />
            </div>
          ) : recentStudents.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Users size={25} className="mx-auto text-slate-300" />

              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                No registered students
              </p>

              <p className="mt-1 text-xs text-slate-400">
                New registrations will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left">
                <thead className="border-y border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Student
                    </th>

                    <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Course
                    </th>

                    <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Verification
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {recentStudents.map((student) => (
                    <tr
                      key={student.id}
                      className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                    >
                      <td className="px-5 py-3.5">
                        <div>
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {getStudentName(student)}
                          </p>

                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {student.email || student.id}
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                        {getCourseLabel(student)}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                            student.verification_status === "verified"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : student.verification_status === "rejected"
                                ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                                : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                          }`}
                        >
                          {student.verification_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !studentsError && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 dark:border-slate-800">
              <span className="text-[10px] text-slate-400">
                Showing {recentStudents.length} of{" "}
                {studentTotal.toLocaleString("en-IN")} students
              </span>

              <Link
                to="/admin/users"
                className="flex items-center gap-1 text-[10px] font-semibold text-teal-700 dark:text-teal-400"
              >
                Open directory
                <ArrowUpRight size={12} />
              </Link>
            </div>
          )}
        </div>

        {/* RECENT ACTIVITY */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Recent campus activity
            </h2>

            <Activity size={17} className="text-slate-400" />
          </div>

          <p className="mt-1 text-[11px] text-slate-400">
            Latest registrations and issue submissions
          </p>

          <div className="mt-5 space-y-4">
            {loading ? (
              <LoadingState label="Loading recent activity..." />
            ) : recentActivity.length === 0 ? (
              <div className="py-10 text-center">
                <Activity
                  size={24}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  No recent activity
                </p>
              </div>
            ) : (
              recentActivity.map((activity) => {
                const Icon = activity.icon;

                return (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3"
                  >
                    <div className={`rounded-lg p-2 ${activity.color}`}>
                      <Icon size={16} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {activity.title}
                      </p>

                      <p className="mt-1 break-words text-[10px] text-slate-400">
                        {activity.detail}
                      </p>

                      <p className="mt-1 flex items-center gap-1 text-[9px] text-slate-400">
                        <Clock3 size={10} />
                        {formatDateTime(activity.date)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <p className="mt-4 border-t border-slate-100 pt-3 text-[10px] text-slate-400 dark:border-slate-800">
            This feed includes registrations and issue submissions, not a complete audit log.
          </p>
        </div>
      </section>

      {/* UPCOMING EVENTS + CERTIFICATION OVERVIEW */}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        {/* UPCOMING CAMPUS EVENTS */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Upcoming campus events
              </h2>

              <p className="mt-1 text-[11px] text-slate-400">
                Published events from Campus Calendar
              </p>
            </div>

            <Link
              to="/admin/calendar"
              className="text-xs font-semibold text-teal-700 dark:text-teal-400"
            >
              Manage →
            </Link>
          </div>

          <div className="mt-4">
            {loading ? (
              <LoadingState label="Loading campus events..." />
            ) : eventsError ? (
              <ErrorNotice message={eventsError} />
            ) : upcomingEvents.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No upcoming published events.
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.slice(0, 4).map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                  >
                    <div className="rounded-lg bg-teal-50 p-2 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                      <CalendarDays size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {event.title}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {event.category} · {event.location}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                        {formatDate(event.date)} ·{" "}
                        {formatEventTime(event)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CERTIFICATION OVERVIEW */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Certification overview
              </h2>

              <p className="mt-1 text-[11px] text-slate-400">
                Student learning progress and certificate reviews
              </p>
            </div>

            <Link
              to="/admin/certifications"
              className="text-xs font-semibold text-teal-700 dark:text-teal-400"
            >
              Manage →
            </Link>
          </div>

          {!isCentralAdmin ? (
            <div className="mt-5 rounded-xl border border-amber-100 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
              Certification review statistics are available to the Central Admin.
            </div>
          ) : loading ? (
            <LoadingState label="Loading certification statistics..." />
          ) : certificationError ? (
            <div className="mt-4">
              <ErrorNotice message={certificationError} />
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
                  <p className="text-xl font-bold text-teal-700 dark:text-teal-300">
                    {certificationData.progress.length}
                  </p>

                  <p className="mt-1 text-[10px] text-teal-700/80 dark:text-teal-400">
                    Learning records
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/30">
                  <p className="text-xl font-bold text-amber-700 dark:text-amber-300">
                    {pendingCertificates}
                  </p>

                  <p className="mt-1 text-[10px] text-amber-700/80 dark:text-amber-400">
                    Pending
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/30">
                  <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">
                    {verifiedCertificates}
                  </p>

                  <p className="mt-1 text-[10px] text-emerald-700/80 dark:text-emerald-400">
                    Verified
                  </p>
                </div>

                <div className="rounded-xl bg-red-50 p-3 dark:bg-red-950/30">
                  <p className="text-xl font-bold text-red-700 dark:text-red-300">
                    {rejectedCertificates}
                  </p>

                  <p className="mt-1 text-[10px] text-red-700/80 dark:text-red-400">
                    Rejected
                  </p>
                </div>
              </div>

              <p className="mt-4 text-[10px] leading-relaxed text-slate-400">
                Learning completion is student-reported. Verified certificate
                counts reflect evidence reviewed by the Central Admin.
              </p>

              <Link
                to="/admin/certifications"
                className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-teal-950/30 dark:hover:text-teal-300"
              >
                Open Certification Management
                <ArrowUpRight size={14} />
              </Link>
            </>
          )}
        </div>
      </section>

      {/* QUICK ADMIN ACTIONS */}

      <section className="rounded-xl border border-teal-100 bg-teal-50/70 p-5 dark:border-teal-900 dark:bg-teal-950/20">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-teal-100 p-2.5 text-teal-700 dark:bg-teal-900 dark:text-teal-300">
            <ShieldCheck size={20} />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-teal-950 dark:text-teal-200">
              Administration shortcuts
            </h2>

            <p className="mt-1 text-xs text-teal-800/70 dark:text-teal-300/70">
              Access the most-used campus management sections.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            {
              label: "Student directory",
              to: "/admin/users",
              icon: Users,
            },
            {
              label: "Document review",
              to: "/admin/verification",
              icon: FileClock,
            },
            {
              label: "Issues",
              to: "/admin/issues",
              icon: MessageSquare,
            },
            {
              label: "Career Hub",
              to: "/admin/career",
              icon: BriefcaseBusiness,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.label}
                to={item.to}
                className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-teal-100 bg-white px-3 py-2 text-center text-[11px] font-semibold text-teal-800 transition hover:border-teal-300 hover:bg-teal-50 dark:border-teal-900 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-teal-950/30"
              >
                <Icon size={14} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </section>

      {/* FOOTER */}

      <footer className="flex flex-wrap items-center justify-between gap-2 pb-2 text-[10px] text-slate-400">
        <span>
          © {new Date().getFullYear()} CampusFlow · Administration
        </span>

        <span className="flex items-center gap-1">
          <ShieldCheck size={12} />
          Central Admin Workspace
        </span>
      </footer>
    </div>
  );
}