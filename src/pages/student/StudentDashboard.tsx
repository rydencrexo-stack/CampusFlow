
import { useEffect, useMemo, useState } from "react";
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
  MessageSquare,
  Sparkles,
  ShieldCheck,
  Trophy,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";
import { getStudentIssues } from "../../lib/issues";
import { getPublishedOpportunities } from "../../lib/career";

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

// =====================================================
// HELPERS
// =====================================================

function getStudentInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (!parts.length) return "CF";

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

function formatDate(value?: string): string {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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
      return "bg-slate-100 text-slate-600";

    case "under-review":
      return "bg-blue-50 text-blue-700";

    case "in-progress":
      return "bg-amber-50 text-amber-700";

    case "resolved":
      return "bg-emerald-50 text-emerald-700";

    case "rejected":
      return "bg-red-50 text-red-700";

    default:
      return "bg-slate-100 text-slate-600";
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

function getErrorMessage(
  error: unknown,
  fallback: string,
): string {
  return error instanceof Error ? error.message : fallback;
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
// SECTION HEADING
// =====================================================

function SectionHeading({
  title,
  action,
}: {
  title: string;
  action?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold tracking-tight text-slate-800">
        {title}
      </h2>

      {action && (
        <Link
          to="/student/calendar"
          className="flex items-center gap-1 text-xs font-semibold text-blue-600 transition hover:text-blue-800"
        >
          {action}
          <ArrowUpRight size={14} />
        </Link>
      )}
    </div>
  );
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  iconStyle,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof MessageSquare;
  iconStyle: string;
}) {
  return (
    <div className="group rounded-xl border border-slate-200/80 bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/50">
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
        <p className="text-2xl font-bold tracking-tight text-slate-900">
          {value}
        </p>

        <p className="mt-1 text-xs font-medium text-slate-600">
          {label}
        </p>

        <p className="mt-1 text-[10px] text-slate-400">
          {detail}
        </p>
      </div>
    </div>
  );
}

// =====================================================
// MAIN STUDENT DASHBOARD
// =====================================================

export default function StudentDashboard() {
  const { user, profile, loading: authLoading } = useAuth();

  // ---------------------------------------------------
  // DATA STATES
  // ---------------------------------------------------

  const [issues, setIssues] = useState<StudentIssue[]>([]);
  const [opportunities, setOpportunities] = useState<
    CareerOpportunity[]
  >([]);

  const [issuesLoading, setIssuesLoading] = useState(true);
  const [opportunitiesLoading, setOpportunitiesLoading] =
    useState(true);

  const [issuesError, setIssuesError] = useState("");
  const [opportunitiesError, setOpportunitiesError] = useState("");

  // ---------------------------------------------------
  // HACKQUEST STATES
  // ---------------------------------------------------

  const [ctfPoints, setCtfPoints] = useState(0);
  const [hackQuestProgress, setHackQuestProgress] = useState(0);

  const [leaderboard, setLeaderboard] = useState<
    HackQuestLeaderboardEntry[]
  >([]);

  const [progressLoading, setProgressLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);

  const [progressError, setProgressError] = useState("");
  const [leaderboardError, setLeaderboardError] = useState("");

  // ---------------------------------------------------
  // AUTHENTICATION
  // ---------------------------------------------------

  const isActiveStudent =
    Boolean(user) &&
    profile?.role === "student" &&
    profile.account_status === "active";

  const firstName =
    profile?.first_name?.trim() || "Student";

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
        setIssuesLoading(false);
        setOpportunitiesLoading(false);
        setProgressLoading(false);
        setLeaderboardLoading(false);

        setIssuesError("An active student account is required.");
        setOpportunitiesError("An active student account is required.");
        setProgressError("Your HackQuest score is unavailable.");
        setLeaderboardError("Student access is required.");

        return;
      }

      setIssuesLoading(true);
      setOpportunitiesLoading(true);
      setProgressLoading(true);
      setLeaderboardLoading(true);

      setIssuesError("");
      setOpportunitiesError("");
      setProgressError("");
      setLeaderboardError("");

      // Independent requests: a failure in one module
      // should not prevent the other sections from loading.
      const results = await Promise.allSettled([
        getStudentIssues(),
        getPublishedOpportunities(),
        supabase.rpc("get_my_hackquest_progress"),
        supabase.rpc("get_hackquest_leaderboard_v2"),
      ]);

      if (cancelled) return;

      const [
        issuesResult,
        opportunitiesResult,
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

      setIssuesLoading(false);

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

      setOpportunitiesLoading(false);

      // HACKQUEST PERSONAL PROGRESS
      if (progressResult.status === "fulfilled") {
        const result = progressResult.value;

        if (result.error) {
          setCtfPoints(0);
          setHackQuestProgress(0);
          setProgressError(result.error.message);
        } else {
          const progress =
            result.data as HackQuestProgress | null;

          const completed = Number(
            progress?.completed_levels ?? 0,
          );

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

      setProgressLoading(false);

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

      setLeaderboardLoading(false);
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

  const currentUserEntry = leaderboard.find(
    (entry) => entry.is_current_user === true,
  );

  const ctfRank = currentUserEntry?.rank ?? null;

  const visibleLeaders = leaderboard.slice(0, 4);

  if (
    currentUserEntry &&
    !visibleLeaders.some(
      (entry) => entry.rank === currentUserEntry.rank,
    )
  ) {
    visibleLeaders.push(currentUserEntry);
  }

  // ---------------------------------------------------
  // DASHBOARD STATISTICS
  // ---------------------------------------------------

  const dashboardStats = [
    {
      label: "Open issues",
      value: issuesLoading
        ? "—"
        : issuesError
          ? "Unavailable"
          : String(openIssues),
      detail: issuesLoading
        ? "Loading your reports"
        : issuesError
          ? "Issue data unavailable"
          : `${issues.length} total submitted reports`,
      icon: MessageSquare,
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      label: "Opportunities",
      value: opportunitiesLoading
        ? "—"
        : opportunitiesError
          ? "Unavailable"
          : opportunities.length.toLocaleString("en-IN"),
      detail: opportunitiesLoading
        ? "Loading published listings"
        : opportunitiesError
          ? "Career data unavailable"
          : `${newOpportunitiesThisMonth} added this month`,
      icon: BriefcaseBusiness,
      iconStyle: "bg-purple-50 text-purple-600",
    },
    {
      label: "CTF points",
      value: progressLoading
        ? "—"
        : progressError
          ? "Unavailable"
          : ctfPoints.toLocaleString("en-IN"),
      detail: progressLoading
        ? "Loading official score"
        : progressError
          ? "Score unavailable"
          : ctfRank
            ? `Rank #${ctfRank}`
            : "Not ranked yet",
      icon: Trophy,
      iconStyle: "bg-amber-50 text-amber-600",
    },
    {
      label: "Learning progress",
      value: "—",
      detail: "Supabase progress integration pending",
      icon: BookOpen,
      iconStyle: "bg-emerald-50 text-emerald-600",
    },
  ];

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <div className="space-y-6">

      {/* =================================================
          WELCOME SECTION
      ================================================= */}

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
              <BookOpen size={38} strokeWidth={1.3} />
            </div>

          </div>

        </div>
      </section>

      {/* =================================================
          LIVE STATISTICS
      ================================================= */}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

        {dashboardStats.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            detail={stat.detail}
            icon={stat.icon}
            iconStyle={stat.iconStyle}
          />
        ))}

      </section>

      {/* =================================================
          CAMPUS EVENTS + CTF LEADERBOARD
      ================================================= */}

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">

        {/* CAMPUS EVENTS */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">

          <SectionHeading
            title="Upcoming on campus"
            action="View calendar"
          />

          <div className="mt-5 flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <CalendarDays size={23} />
            </div>

            <h3 className="mt-3 text-sm font-semibold text-slate-800">
              Calendar connection pending
            </h3>

            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
              Events will appear here once the Admin Calendar is connected
              to the student dashboard.
            </p>

            <Link
              to="/student/calendar"
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              Open calendar
              <ArrowUpRight size={14} />
            </Link>

          </div>
        </div>

        {/* HACKQUEST LEADERBOARD */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">

          <SectionHeading title="CTF leaderboard" />

          <div className="mt-1 flex items-center justify-between">

            <p className="text-[11px] text-slate-400">
              Official HackQuest scoreboard
            </p>

            {!leaderboardLoading && !leaderboardError && (
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                CONNECTED
              </span>
            )}

            {leaderboardError && (
              <span className="rounded-full bg-red-50 px-2 py-1 text-[9px] font-semibold text-red-600">
                CONNECTION ERROR
              </span>
            )}

          </div>

          <div className="mt-4 space-y-3">

            {leaderboardLoading ? (

              <p className="py-6 text-center text-xs text-slate-400">
                Loading official HackQuest rankings...
              </p>

            ) : leaderboardError ? (

              <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle size={14} />
                  Could not load rankings
                </div>

                <p className="mt-1 break-words">
                  {leaderboardError}
                </p>
              </div>

            ) : visibleLeaders.length === 0 ? (

              <p className="py-6 text-center text-xs text-slate-400">
                No HackQuest scores yet. Complete a level to appear here.
              </p>

            ) : (

              visibleLeaders.map((leader) => {
                const isYou = leader.is_current_user === true;

                return (
                  <div
                    key={`${leader.rank}-${leader.student_name}`}
                    className={`flex items-center gap-3 rounded-lg p-2 ${
                      isYou ? "bg-blue-50 ring-1 ring-blue-100" : ""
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

                    <span className="flex-1 text-xs font-semibold text-slate-700">

                      {leader.student_name || "CampusFlow student"}

                      {isYou && (
                        <span className="ml-1.5 rounded-full bg-blue-100 px-1.5 py-0.5 text-[9px] font-extrabold text-blue-700">
                          (YOU)
                        </span>
                      )}

                    </span>

                    <span className="text-xs font-bold tabular-nums text-slate-800">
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

          {!progressLoading && !progressError && (
            <p className="mt-3 text-[10px] text-slate-400">
              Your progress: {hackQuestProgress}/5 levels ·{" "}
              {ctfPoints.toLocaleString("en-IN")} points
            </p>
          )}

          {progressError && (
            <p className="mt-3 text-[10px] text-red-500">
              Your personal HackQuest progress is unavailable.
            </p>
          )}

          <Link
            to="/student/cybersecurity"
            className="mt-4 flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            View full scoreboard
            <ArrowUpRight size={14} />
          </Link>

        </div>
      </section>

      {/* =================================================
          RECENT ISSUES + SI AGENT
      ================================================= */}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        {/* RECENT ISSUE ACTIVITY */}

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">

          <SectionHeading title="Recent issue activity" />

          <div className="mt-4">

            {issuesLoading ? (

              <div className="py-12 text-center text-xs text-slate-400">
                Loading your issue activity...
              </div>

            ) : issuesError ? (

              <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-xs text-red-700">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle size={15} />
                  Unable to load issue activity
                </div>

                <p className="mt-2 break-words">
                  {issuesError}
                </p>
              </div>

            ) : recentIssues.length === 0 ? (

              <div className="flex min-h-44 flex-col items-center justify-center text-center">

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                  <MessageSquare size={20} />
                </div>

                <h3 className="mt-3 text-sm font-semibold text-slate-700">
                  No issue reports yet
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  Your submitted complaints and suggestions will appear here.
                </p>

              </div>

            ) : (

              <div className="space-y-4">

                {recentIssues.map((issue, index) => (

                  <div key={issue.id}>

                    <div className="flex items-start gap-3">

                      <div
                        className={`rounded-lg p-2 ${
                          issue.status === "resolved"
                            ? "bg-emerald-50 text-emerald-600"
                            : issue.status === "rejected"
                              ? "bg-red-50 text-red-600"
                              : "bg-blue-50 text-blue-600"
                        }`}
                      >
                        <Activity size={18} />
                      </div>

                      <div className="min-w-0 flex-1">

                        <h3 className="break-words text-sm font-semibold text-slate-800">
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
                      <div className="mt-4 border-t border-slate-100" />
                    )}

                  </div>

                ))}

              </div>

            )}

          </div>

        </div>

        {/* SI AGENT */}

        <div className="relative overflow-hidden rounded-xl bg-[#EAF2FF] p-5">

          <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full bg-blue-200/40 blur-2xl" />

          <div className="relative z-10 flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <Bot size={23} />
            </div>

            <div>

              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-slate-900">
                  SI Agent
                </h3>

                <Sparkles size={13} className="text-blue-600" />
              </div>

              <p className="text-[10px] text-slate-500">
                Your Super Intelligence assistant
              </p>

            </div>

          </div>

          <p className="relative z-10 mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
            Need help with assignments, concepts or college questions?
            Your AI learning companion is just one click away.
          </p>

          <a
            href="https://vercet.in"
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-10 mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700"
          >
            Open SI Agent
            <ExternalLink size={14} />
          </a>

        </div>

      </section>

      {/* =================================================
          FOOTER
      ================================================= */}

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
