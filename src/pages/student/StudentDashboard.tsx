import { useEffect, useMemo, useState, type ComponentType } from "react";
import { Link } from "react-router-dom";

import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Bot,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  GraduationCap,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

import { getStudentIssues } from "../../lib/issues";
import { getPublishedOpportunities } from "../../lib/career";
import { getPublishedCampusEvents, type CampusEvent } from "../../lib/calendar";
import {
  getStudentCertificationProgress,
  getStudentCertificateSubmissions,
  type CertificationProgressRecord,
  type CertificateSubmissionRecord,
} from "../../lib/certifications";

// =====================================================
// TYPES
// =====================================================

type HackQuestProgress = {
  completed_levels?: number;
  points?: number;
};

type HackQuestLeaderboardEntry = {
  rank: number;
  student_name: string;
  completed_levels: number;
  points: number;
  is_current_user: boolean;
};

type StudentIssue = Awaited<
  ReturnType<typeof getStudentIssues>
>[number];

type CareerOpportunity = Awaited<
  ReturnType<typeof getPublishedOpportunities>
>[number];

type IconComponent = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;

interface StatCardProps {
  label: string;
  value: string;
  detail: string;
  icon: IconComponent;
  iconStyle: string;
  to: string;
}

// =====================================================
// HELPERS
// =====================================================

function getStudentInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "CF";

  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getGreeting(): string {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";

  return "Good evening";
}

function getFormattedDate(): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function formatDate(value?: string | null): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatEventDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

function getEventStart(event: CampusEvent): Date | null {
  const date = new Date(`${event.date}T${event.startTime}:00`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatEventTime(event: CampusEvent): string {
  const start = getEventStart(event);

  if (!start) return event.startTime;

  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(start);
}

function getIssueStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    submitted: "Submitted",
    "under-review": "Under Review",
    "in-progress": "In Progress",
    resolved: "Resolved",
    rejected: "Rejected",
  };

  return labels[status] ?? status;
}

function getIssueStatusStyle(status: string): string {
  switch (status) {
    case "submitted":
      return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

    case "under-review":
      return "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300";

    case "in-progress":
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";

    case "resolved":
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";

    case "rejected":
      return "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300";

    default:
      return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
  }
}

function getVerificationStatusStyle(status?: string): string {
  switch (status) {
    case "verified":
      return "bg-emerald-400/15 text-emerald-100";

    case "rejected":
      return "bg-red-400/15 text-red-100";

    case "pending":
    default:
      return "bg-amber-400/15 text-amber-100";
  }
}

function getVerificationStatusLabel(status?: string): string {
  switch (status) {
    case "verified":
      return "Verified";

    case "rejected":
      return "Verification rejected";

    case "pending":
      return "Verification pending";

    default:
      return "Status unavailable";
  }
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

function isOpenIssue(issue: StudentIssue): boolean {
  return !["resolved", "rejected"].includes(issue.status);
}

function isCreatedThisMonth(value: string): boolean {
  const date = new Date(value);
  const now = new Date();

  return (
    !Number.isNaN(date.getTime()) &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
}

// =====================================================
// REUSABLE COMPONENTS
// =====================================================

function SectionHeading({
  title,
  action,
  to,
}: {
  title: string;
  action?: string;
  to?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold tracking-tight text-slate-800 dark:text-slate-100">
        {title}
      </h2>

      {action && to && (
        <Link
          to={to}
          className="flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-600 transition hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
        >
          {action}
          <ArrowUpRight size={14} />
        </Link>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  iconStyle,
  to,
}: StatCardProps) {
  return (
    <Link
      to={to}
      className="group rounded-xl border border-slate-200/80 bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900"
    >
      <div className="flex items-start justify-between">
        <div className={`rounded-xl p-2.5 ${iconStyle}`}>
          <Icon size={19} strokeWidth={1.8} />
        </div>

        <ArrowUpRight
          size={16}
          className="text-slate-300 transition group-hover:text-blue-500"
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

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: IconComponent;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center px-4 py-7 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon size={20} />
      </div>

      <h3 className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {title}
      </h3>

      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
        {description}
      </p>
    </div>
  );
}

function LoadingText({ children }: { children: string }) {
  return (
    <p className="py-8 text-center text-xs text-slate-400">
      {children}
    </p>
  );
}

function ErrorNotice({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-100 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
    >
      <div className="flex items-center gap-2 font-semibold">
        <AlertCircle size={14} />
        Unable to load this section
      </div>

      <p className="mt-1 break-words">{message}</p>
    </div>
  );
}

// =====================================================
// MAIN STUDENT DASHBOARD
// =====================================================

export default function StudentDashboard() {
  const { user, profile, loading: authLoading } = useAuth();

  // ---------------------------------------------------
  // DATA
  // ---------------------------------------------------

  const [issues, setIssues] = useState<StudentIssue[]>([]);
  const [opportunities, setOpportunities] = useState<CareerOpportunity[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);

  const [certificationProgress, setCertificationProgress] = useState<
    CertificationProgressRecord[]
  >([]);

  const [certificateSubmissions, setCertificateSubmissions] = useState<
    CertificateSubmissionRecord[]
  >([]);

  const [leaderboard, setLeaderboard] = useState<
    HackQuestLeaderboardEntry[]
  >([]);

  // ---------------------------------------------------
  // LOADING AND ERROR STATES
  // ---------------------------------------------------

  const [loading, setLoading] = useState(true);

  const [issuesError, setIssuesError] = useState("");
  const [opportunitiesError, setOpportunitiesError] = useState("");
  const [eventsError, setEventsError] = useState("");
  const [certificationError, setCertificationError] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [progressError, setProgressError] = useState("");
  const [leaderboardError, setLeaderboardError] = useState("");

  const [ctfPoints, setCtfPoints] = useState(0);
  const [hackQuestProgress, setHackQuestProgress] = useState(0);

  // ---------------------------------------------------
  // AUTHENTICATION
  // ---------------------------------------------------

  const isActiveStudent =
    Boolean(user) &&
    profile?.role === "student" &&
    profile.account_status === "active";

  const firstName = profile?.first_name?.trim() || "Student";

  const courseName =
    profile?.course === "Other" && profile.custom_course
      ? profile.custom_course
      : profile?.course;

  const academicDetails = [
    courseName,
    profile?.academic_year,
  ]
    .filter(Boolean)
    .join(" · ");

  const verificationStatus = profile?.verification_status;

  // ---------------------------------------------------
  // LOAD DASHBOARD DATA
  // ---------------------------------------------------

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function loadDashboardData() {
      if (!user || !isActiveStudent) {
        setLoading(false);

        setIssuesError("An active student account is required.");
        setOpportunitiesError("Student access is required.");
        setEventsError("Student access is required.");
        setCertificationError("Student access is required.");
        setSubmissionError("Student access is required.");
        setProgressError("Your HackQuest score is unavailable.");
        setLeaderboardError("Student access is required.");

        return;
      }

      setLoading(true);

      setIssuesError("");
      setOpportunitiesError("");
      setEventsError("");
      setCertificationError("");
      setSubmissionError("");
      setProgressError("");
      setLeaderboardError("");

      // Every dashboard module loads independently.
      // One failed service should not prevent other modules from rendering.
      const results = await Promise.allSettled([
        getStudentIssues(),
        getPublishedOpportunities(),
        getPublishedCampusEvents(),
        getStudentCertificationProgress(),
        getStudentCertificateSubmissions(),
        supabase.rpc("get_my_hackquest_progress"),
        supabase.rpc("get_hackquest_leaderboard_v2"),
      ]);

      if (cancelled) return;

      const [
        issuesResult,
        opportunitiesResult,
        eventsResult,
        certificationResult,
        submissionsResult,
        progressResult,
        leaderboardResult,
      ] = results;

      // ISSUES
      if (issuesResult.status === "fulfilled") {
        setIssues(issuesResult.value);
      } else {
        setIssues([]);
        setIssuesError(
          getErrorMessage(
            issuesResult.reason,
            "Unable to load your issue activity.",
          ),
        );
      }

      // CAREER OPPORTUNITIES
      if (opportunitiesResult.status === "fulfilled") {
        setOpportunities(opportunitiesResult.value);
      } else {
        setOpportunities([]);
        setOpportunitiesError(
          getErrorMessage(
            opportunitiesResult.reason,
            "Unable to load published opportunities.",
          ),
        );
      }

      // CAMPUS EVENTS
      if (eventsResult.status === "fulfilled") {
        setEvents(eventsResult.value);
      } else {
        setEvents([]);
        setEventsError(
          getErrorMessage(
            eventsResult.reason,
            "Unable to load campus events.",
          ),
        );
      }

      // CERTIFICATION PROGRESS
      if (certificationResult.status === "fulfilled") {
        setCertificationProgress(certificationResult.value);
      } else {
        setCertificationProgress([]);
        setCertificationError(
          getErrorMessage(
            certificationResult.reason,
            "Unable to load your learning progress.",
          ),
        );
      }

      // CERTIFICATE SUBMISSIONS
      if (submissionsResult.status === "fulfilled") {
        setCertificateSubmissions(submissionsResult.value);
      } else {
        setCertificateSubmissions([]);
        setSubmissionError(
          getErrorMessage(
            submissionsResult.reason,
            "Unable to load certificate verification status.",
          ),
        );
      }

      // HACKQUEST PERSONAL PROGRESS
      if (progressResult.status === "fulfilled") {
        const result = progressResult.value;

        if (result.error) {
          setCtfPoints(0);
          setHackQuestProgress(0);
          setProgressError(result.error.message);
        } else {
          const progress = result.data as HackQuestProgress | null;

          const completed = Number(progress?.completed_levels ?? 0);
          const points = Number(progress?.points ?? 0);

          if (
            Number.isInteger(completed) &&
            completed >= 0 &&
            completed <= 5 &&
            Number.isFinite(points) &&
            points >= 0
          ) {
            setHackQuestProgress(completed);
            setCtfPoints(points);
          } else {
            setCtfPoints(0);
            setHackQuestProgress(0);

            setProgressError(
              "The competition server returned invalid progress data.",
            );
          }
        }
      } else {
        setCtfPoints(0);
        setHackQuestProgress(0);

        setProgressError(
          getErrorMessage(
            progressResult.reason,
            "Could not load your official HackQuest score.",
          ),
        );
      }

      // HACKQUEST LEADERBOARD
      if (leaderboardResult.status === "fulfilled") {
        const result = leaderboardResult.value;

        if (result.error) {
          setLeaderboard([]);
          setLeaderboardError(result.error.message);
        } else {
          const rows = Array.isArray(result.data)
            ? (result.data as HackQuestLeaderboardEntry[])
            : [];

          setLeaderboard(rows);
        }
      } else {
        setLeaderboard([]);

        setLeaderboardError(
          getErrorMessage(
            leaderboardResult.reason,
            "Could not load the official HackQuest scoreboard.",
          ),
        );
      }

      setLoading(false);
    }

    void loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, isActiveStudent]);

  // ---------------------------------------------------
  // DERIVED DATA
  // ---------------------------------------------------

  const openIssues = useMemo(
    () => issues.filter(isOpenIssue).length,
    [issues],
  );

  const newOpportunitiesThisMonth = useMemo(
    () =>
      opportunities.filter((item) =>
        isCreatedThisMonth(item.createdAt),
      ).length,
    [opportunities],
  );

  const recentIssues = useMemo(
    () => issues.slice(0, 3),
    [issues],
  );

  const upcomingEvents = useMemo(() => {
    const now = new Date();

    return events
      .filter((event) => {
        if (event.status !== "Published") return false;

        const start = getEventStart(event);
        return Boolean(start && start.getTime() >= now.getTime());
      })
      .sort((a, b) => {
        const first = getEventStart(a)?.getTime() ?? 0;
        const second = getEventStart(b)?.getTime() ?? 0;

        return first - second;
      })
      .slice(0, 3);
  }, [events]);

  const completedCourses = useMemo(
    () =>
      certificationProgress.filter(
        (item) => item.status === "Completed",
      ).length,
    [certificationProgress],
  );

  const coursesInProgress = useMemo(
    () =>
      certificationProgress.filter(
        (item) => item.status === "In progress",
      ).length,
    [certificationProgress],
  );

  const verifiedCertificates = useMemo(
    () =>
      certificateSubmissions.filter(
        (item) => item.status === "Verified",
      ).length,
    [certificateSubmissions],
  );

  const currentUserEntry = leaderboard.find(
    (entry) => entry.is_current_user === true,
  );

  const ctfRank = currentUserEntry?.rank ?? null;

  const visibleLeaders = useMemo(() => {
    const leaders = leaderboard.slice(0, 4);

    if (
      currentUserEntry &&
      !leaders.some(
        (entry) => entry.rank === currentUserEntry.rank,
      )
    ) {
      leaders.push(currentUserEntry);
    }

    return leaders;
  }, [leaderboard, currentUserEntry]);

  const recentProgress = useMemo(
    () => certificationProgress.slice(0, 3),
    [certificationProgress],
  );

  const progressPercentage =
    certificationProgress.length > 0
      ? Math.round(
          (completedCourses / certificationProgress.length) * 100,
        )
      : 0;

  // ---------------------------------------------------
  // DASHBOARD STATISTICS
  // ---------------------------------------------------

  const dashboardStats: StatCardProps[] = [
    {
      label: "Open issues",
      value: loading
        ? "—"
        : issuesError
          ? "Unavailable"
          : String(openIssues),
      detail: loading
        ? "Loading your reports"
        : issuesError
          ? "Issue data unavailable"
          : `${issues.length} total submitted reports`,
      icon: MessageSquare,
      iconStyle: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300",
      to: "/student/issues",
    },
    {
      label: "Opportunities",
      value: loading
        ? "—"
        : opportunitiesError
          ? "Unavailable"
          : opportunities.length.toLocaleString("en-IN"),
      detail: loading
        ? "Loading published listings"
        : opportunitiesError
          ? "Career data unavailable"
          : `${newOpportunitiesThisMonth} added this month`,
      icon: BriefcaseBusiness,
      iconStyle: "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300",
      to: "/student/career",
    },
    {
      label: "CTF points",
      value: loading
        ? "—"
        : progressError
          ? "Unavailable"
          : ctfPoints.toLocaleString("en-IN"),
      detail: loading
        ? "Loading official score"
        : progressError
          ? "Score unavailable"
          : ctfRank
            ? `Rank #${ctfRank}`
            : "Not ranked yet",
      icon: Trophy,
      iconStyle: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300",
      to: "/student/cybersecurity",
    },
    {
      label: "Learning progress",
      value: loading
        ? "—"
        : certificationError
          ? "Unavailable"
          : `${completedCourses}/${certificationProgress.length}`,
      detail: loading
        ? "Loading your courses"
        : certificationError
          ? "Learning data unavailable"
          : `${verifiedCertificates} verified certificates`,
      icon: BookOpen,
      iconStyle: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300",
      to: "/student/certifications",
    },
  ];

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="space-y-6">

      {/* WELCOME SECTION */}

      <section className="relative overflow-hidden rounded-2xl bg-[#173A6B] px-6 py-7 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.06]" />
        <div className="pointer-events-none absolute -bottom-32 right-44 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[1.5px] text-blue-100">
                STUDENT WORKSPACE
              </span>

              <span className="text-xs text-blue-200">
                {getFormattedDate()}
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {getGreeting()}, {firstName}
                <span className="ml-2">👋</span>
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-blue-100/80">
                Your campus, learning and opportunities — all in one place.
                Let's make today productive.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {academicDetails ? (
                <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-blue-50">
                  {academicDetails}
                </span>
              ) : (
                <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-blue-100">
                  Academic details unavailable
                </span>
              )}

              <span
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs ${getVerificationStatusStyle(
                  verificationStatus,
                )}`}
              >
                {verificationStatus === "verified" ? (
                  <CheckCircle2 size={12} />
                ) : (
                  <Clock3 size={12} />
                )}

                {getVerificationStatusLabel(verificationStatus)}
              </span>
            </div>
          </div>

          <div className="hidden h-28 w-28 shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.07] sm:flex">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-400/20">
              <GraduationCap size={38} strokeWidth={1.3} />
            </div>
          </div>
        </div>
      </section>

      {/* LIVE STATISTICS */}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      {/* EVENTS + HACKQUEST */}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">

        {/* UPCOMING EVENTS */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <SectionHeading
            title="Upcoming on campus"
            action="View calendar"
            to="/student/calendar"
          />

          <div className="mt-4">
            {loading ? (
              <LoadingText>
                Loading campus events...
              </LoadingText>
            ) : eventsError ? (
              <ErrorNotice message={eventsError} />
            ) : upcomingEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming events"
                description="Published campus events will appear here when they are scheduled."
              />
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-blue-100 hover:bg-blue-50/30 dark:border-slate-800 dark:hover:border-blue-900 dark:hover:bg-blue-950/10"
                  >
                    <div className="flex min-w-[58px] flex-col items-center justify-center rounded-lg bg-blue-50 px-2 py-3 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                      <CalendarDays size={17} />
                      <span className="mt-1 text-[10px] font-bold">
                        {formatEventDate(event.date).split(",")[0]}
                      </span>
                      <span className="text-[10px]">
                        {formatEventDate(event.date).split(",")[1] ?? ""}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {event.title}
                      </h3>

                      <p className="mt-1 text-[11px] text-slate-400">
                        {event.category} · {event.location}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock3 size={11} />
                          {formatEventTime(event)}
                        </span>

                        <span>{event.organizer}</span>
                      </div>
                    </div>

                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                      Published
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* HACKQUEST LEADERBOARD */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <SectionHeading
            title="CTF leaderboard"
            action="Open Academy"
            to="/student/cybersecurity"
          />

          <div className="mt-1 flex items-center justify-between">
            <p className="text-[11px] text-slate-400">
              Official HackQuest scoreboard
            </p>

            {!loading && !leaderboardError && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                CONNECTED
              </span>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <LoadingText>
                Loading official HackQuest rankings...
              </LoadingText>
            ) : leaderboardError ? (
              <ErrorNotice message={leaderboardError} />
            ) : visibleLeaders.length === 0 ? (
              <EmptyState
                icon={Trophy}
                title="No HackQuest scores yet"
                description="Complete a level to appear on the scoreboard."
              />
            ) : (
              visibleLeaders.map((leader) => {
                const isYou = leader.is_current_user === true;

                return (
                  <div
                    key={`${leader.rank}-${leader.student_name}`}
                    className={`flex items-center gap-3 rounded-lg p-2 ${
                      isYou
                        ? "bg-blue-50 ring-1 ring-blue-100 dark:bg-blue-950/30 dark:ring-blue-900"
                        : ""
                    }`}
                  >
                    <span className="w-5 text-center text-xs font-bold text-slate-400">
                      {String(leader.rank).padStart(2, "0")}
                    </span>

                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold ${
                        leader.rank === 1
                          ? "bg-amber-100 text-amber-800"
                          : leader.rank === 2
                            ? "bg-slate-200 text-slate-700"
                            : leader.rank === 3
                              ? "bg-orange-100 text-orange-800"
                              : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {getStudentInitials(
                        leader.student_name || "CampusFlow",
                      )}
                    </div>

                    <span className="flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {leader.student_name || "CampusFlow student"}

                      {isYou && (
                        <span className="ml-1.5 rounded-full bg-blue-100 px-1.5 py-0.5 text-[9px] font-extrabold text-blue-700 dark:bg-blue-900 dark:text-blue-200">
                          (YOU)
                        </span>
                      )}
                    </span>

                    <span className="text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                      {Number(leader.points || 0).toLocaleString("en-IN")}

                      <span className="ml-1 text-[9px] font-normal text-slate-400">
                        pts
                      </span>
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {!loading && !progressError && (
            <div className="mt-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Your HackQuest progress
                </span>

                <span className="font-bold text-slate-800 dark:text-white">
                  {hackQuestProgress}/5 levels
                </span>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{
                    width: `${(hackQuestProgress / 5) * 100}%`,
                  }}
                />
              </div>

              <p className="mt-2 text-[10px] text-slate-400">
                {ctfPoints.toLocaleString("en-IN")} official points
                {ctfRank ? ` · Rank #${ctfRank}` : ""}
              </p>
            </div>
          )}

          {progressError && (
            <p className="mt-3 text-[10px] text-red-500">
              Your personal HackQuest progress is unavailable.
            </p>
          )}
        </div>
      </section>

      {/* ISSUES + CERTIFICATION PROGRESS */}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        {/* RECENT ISSUES */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <SectionHeading
            title="Recent issue activity"
            action="View all"
            to="/student/issues"
          />

          <div className="mt-4">
            {loading ? (
              <LoadingText>
                Loading your issue activity...
              </LoadingText>
            ) : issuesError ? (
              <ErrorNotice message={issuesError} />
            ) : recentIssues.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No issue reports yet"
                description="Your submitted complaints and suggestions will appear here."
              />
            ) : (
              <div className="space-y-4">
                {recentIssues.map((issue, index) => (
                  <div key={issue.id}>
                    <div className="flex items-start gap-3">
                      <div
                        className={`rounded-lg p-2 ${
                          issue.status === "resolved"
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : issue.status === "rejected"
                              ? "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300"
                              : "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300"
                        }`}
                      >
                        <Activity size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {issue.title}
                        </h3>

                        <p className="mt-1 text-xs text-slate-400">
                          {issue.category || "General"} · Submitted{" "}
                          {formatDate(issue.createdAt)}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${getIssueStatusStyle(
                          issue.status,
                        )}`}
                      >
                        {getIssueStatusLabel(issue.status)}
                      </span>
                    </div>

                    {index !== recentIssues.length - 1 && (
                      <div className="mt-4 border-t border-slate-100 dark:border-slate-800" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CERTIFICATION PROGRESS */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <SectionHeading
            title="Learning & certifications"
            action="Open Certification Hub"
            to="/student/certifications"
          />

          {loading ? (
            <LoadingText>
              Loading your certification progress...
            </LoadingText>
          ) : certificationError ? (
            <div className="mt-4">
              <ErrorNotice message={certificationError} />
            </div>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/30">
                  <p className="text-xl font-bold text-blue-700 dark:text-blue-300">
                    {certificationProgress.length}
                  </p>
                  <p className="mt-1 text-[10px] text-blue-600 dark:text-blue-400">
                    Courses tracked
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/30">
                  <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">
                    {completedCourses}
                  </p>
                  <p className="mt-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                    Completed
                  </p>
                </div>

                <div className="rounded-xl bg-purple-50 p-3 dark:bg-purple-950/30">
                  <p className="text-xl font-bold text-purple-700 dark:text-purple-300">
                    {verifiedCertificates}
                  </p>
                  <p className="mt-1 text-[10px] text-purple-600 dark:text-purple-400">
                    Verified
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    Course completion
                  </span>

                  <span className="font-bold text-slate-800 dark:text-white">
                    {progressPercentage}%
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{
                      width: `${progressPercentage}%`,
                    }}
                  />
                </div>

                <p className="mt-2 text-[10px] text-slate-400">
                  {coursesInProgress} currently in progress ·{" "}
                  {completedCourses} completed
                </p>
              </div>

              {recentProgress.length > 0 && (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Recently updated learning
                  </p>

                  {recentProgress.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {item.course_title}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-slate-400">
                          {item.provider}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${
                          item.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {submissionError && (
                <p className="mt-3 text-[10px] text-amber-600 dark:text-amber-400">
                  Certificate review information is currently unavailable.
                </p>
              )}

              {!submissionError && certificateSubmissions.length > 0 && (
                <p className="mt-3 text-[10px] text-slate-400">
                  {certificateSubmissions.filter(
                    (item) => item.status === "Pending",
                  ).length}{" "}
                  certificate submissions awaiting review.
                </p>
              )}

              {certificationProgress.length === 0 && (
                <Link
                  to="/student/certifications"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400"
                >
                  Explore learning resources
                  <ArrowUpRight size={13} />
                </Link>
              )}
            </>
          )}
        </div>
      </section>

      {/* CAREER OPPORTUNITIES + SI AGENT */}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        {/* CAREER OPPORTUNITIES */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <SectionHeading
            title="Career opportunities"
            action="Explore Career Hub"
            to="/student/career"
          />

          <div className="mt-4">
            {loading ? (
              <LoadingText>
                Loading career opportunities...
              </LoadingText>
            ) : opportunitiesError ? (
              <ErrorNotice message={opportunitiesError} />
            ) : opportunities.length === 0 ? (
              <EmptyState
                icon={BriefcaseBusiness}
                title="No published opportunities"
                description="New internships, placements and scholarships will appear here when published."
              />
            ) : (
              <div className="space-y-3">
                {opportunities.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {item.title}
                        </h3>

                        <p className="mt-1 text-[11px] text-slate-400">
                          {item.organization}
                        </p>
                      </div>

                      <span className="shrink-0 rounded-full bg-purple-50 px-2 py-1 text-[9px] font-semibold text-purple-700 dark:bg-purple-950/40 dark:text-purple-300">
                        {item.category}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-slate-500 dark:text-slate-400">
                      <span>{item.workMode}</span>
                      {item.deadline && (
                        <span>Deadline: {formatDate(item.deadline)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* SI AGENT */}

        <div className="relative overflow-hidden rounded-2xl border border-[#E7D8C7] bg-[#F4E9DC] p-5 dark:border-[#44372C] dark:bg-[#211B16]">
  {/* Subtle decorative background */}
  <div className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-[#D8BFA4]/30 blur-2xl dark:bg-[#806044]/10" />

  <div className="relative z-10 flex items-center gap-3">
    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D8C2AA] bg-[#E8D5C0] text-[#72543B] dark:border-[#554333] dark:bg-[#34281E] dark:text-[#D7B797]">
      <Bot size={22} />
    </div>

    <div>
      <div className="flex items-center gap-1.5">
        <h3 className="text-sm font-bold tracking-tight text-[#49382B] dark:text-[#F0E3D4]">
          SI Agent
        </h3>

        <Sparkles
          size={13}
          className="text-[#A47A50] dark:text-[#C5A078]"
        />
      </div>

      <p className="text-[10px] font-medium text-[#92785F] dark:text-[#B7A18A]">
        Powered by Oopsify
      </p>
    </div>
  </div>

  <div className="relative z-10 mt-4">
    <h4 className="max-w-sm text-lg font-semibold leading-snug tracking-tight text-[#49382B] dark:text-[#F0E3D4]">
      A little help, whenever you need it.
    </h4>

    <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#806A55] dark:text-[#BDA991]">
      Need help with assignments, concepts or college questions?
      Your campus companion is always within reach.
    </p>
  </div>

  <div className="relative z-10 mt-5 flex items-center justify-between gap-3">
    <span className="text-[10px] font-medium tracking-wide text-[#9A8068] dark:text-[#A9947C]">
      YOUR CAMPUS. YOUR COMPANION.
    </span>

    <a
      href="https://vercet.in"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#72543B] bg-[#72543B] px-4 py-2.5 text-xs font-semibold text-[#FFF8EF] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#5E4430] hover:shadow-md dark:border-[#B18C68] dark:bg-[#A17B57] dark:text-[#17110C] dark:hover:bg-[#B18C68]"
    >
      Open SI Agent
      <ExternalLink size={13} />
    </a>
  </div>
</div>
      </section>

      {/* QUICK LINKS */}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            title: "Campus Calendar",
            description: "Events and activities",
            icon: CalendarDays,
            to: "/student/calendar",
          },
          {
            title: "Issues & Feedback",
            description: "Track your reports",
            icon: MessageSquare,
            to: "/student/issues",
          },
          {
            title: "Certification Hub",
            description: "Courses and certificates",
            icon: GraduationCap,
            to: "/student/certifications",
          },
          {
            title: "Cybersecurity Academy",
            description: "HackQuest and learning",
            icon: ShieldCheck,
            to: "/student/cybersecurity",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.title}
              to={item.to}
              className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:bg-blue-50/30 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900 dark:hover:bg-blue-950/20"
            >
              <Icon size={19} className="text-blue-600 dark:text-blue-400" />
              <p className="mt-3 text-xs font-semibold text-slate-800 dark:text-slate-100">
                {item.title}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {item.description}
              </p>
            </Link>
          );
        })}
      </section>

      {/* FOOTER */}

      <footer className="flex flex-wrap items-center justify-between gap-2 pb-2 pt-1 text-[10px] text-slate-400">
        <span>
          © {new Date().getFullYear()} CampusFlow · Student Workspace
        </span>

        <span className="flex items-center gap-1">
          <ShieldCheck size={12} />
          Your campus, connected.
        </span>
      </footer>
    </div>
  );
}