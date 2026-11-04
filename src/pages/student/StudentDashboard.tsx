import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Clock3,
  MessageSquare,
  BriefcaseBusiness,
  Trophy,
  BookOpen,
  ShieldCheck,
  ChevronRight,
  MapPin,
  Bot,
  Sparkles,
  Activity,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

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

function getStudentInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "CF";
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const stats = [
  {
    label: "Open issues",
    value: "02",
    detail: "1 updated today",
    icon: MessageSquare,
    iconStyle: "bg-blue-50 text-blue-600",
  },
  {
    label: "Opportunities",
    value: "08",
    detail: "New this month",
    icon: BriefcaseBusiness,
    iconStyle: "bg-purple-50 text-purple-600",
  },
  {
    label: "CTF points",
    value: "—",
    detail: "Loading official score",
    icon: Trophy,
    iconStyle: "bg-amber-50 text-amber-600",
  },
  {
    label: "Learning progress",
    value: "65%",
    detail: "+12% this month",
    icon: BookOpen,
    iconStyle: "bg-emerald-50 text-emerald-600",
  },
];

const events = [
  {
    day: "05",
    month: "NOV",
    title: "Web Security Workshop",
    time: "10:30 AM",
    location: "Computer Lab 2",
    color: "bg-blue-50 text-blue-700",
  },
  {
    day: "08",
    month: "NOV",
    title: "Campus Hackathon",
    time: "09:00 AM",
    location: "College Auditorium",
    color: "bg-purple-50 text-purple-700",
  },
  {
    day: "12",
    month: "NOV",
    title: "Career Guidance Session",
    time: "12:00 PM",
    location: "Seminar Hall",
    color: "bg-emerald-50 text-emerald-700",
  },
];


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

export default function StudentDashboard() {
  const { user, profile, loading: authLoading } = useAuth();

  const [ctfPoints, setCtfPoints] = useState(0);
  const [hackQuestProgress, setHackQuestProgress] = useState(0);
  const [leaderboard, setLeaderboard] = useState<HackQuestLeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [progressError, setProgressError] = useState("");

  const isActiveStudent =
    Boolean(user) &&
    profile?.role === "student" &&
    profile.account_status === "active";

  const firstName = profile?.first_name?.trim() || "Student";

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function loadHackQuestDashboardData() {
      if (!user || !isActiveStudent) {
        setCtfPoints(0);
        setHackQuestProgress(0);
        setLeaderboard([]);
        setLeaderboardError("Sign in with an active student account to view HackQuest rankings.");
        setLeaderboardLoading(false);
        return;
      }

      setLeaderboardLoading(true);
      setLeaderboardError("");
      setProgressError("");

      try {
        const [progressResult, leaderboardResult] = await Promise.all([
          supabase.rpc("get_my_hackquest_progress"),
          supabase.rpc("get_hackquest_leaderboard_v2"),
        ]);

        if (cancelled) return;

        if (progressResult.error) {
          setCtfPoints(0);
          setHackQuestProgress(0);
          setProgressError(progressResult.error.message);
        } else {
          const progress = progressResult.data as HackQuestProgress | null;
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
            setProgressError("The competition server returned invalid progress data.");
          }
        }

        if (leaderboardResult.error) {
          setLeaderboard([]);
          setLeaderboardError(leaderboardResult.error.message);
        } else {
          const rows = Array.isArray(leaderboardResult.data)
            ? (leaderboardResult.data as HackQuestLeaderboardEntry[])
            : [];
          setLeaderboard(rows);
        }
      } catch {
        if (!cancelled) {
          setProgressError("Could not load your official HackQuest score.");
          setLeaderboardError("Could not load the official HackQuest scoreboard.");
        }
      } finally {
        if (!cancelled) setLeaderboardLoading(false);
      }
    }

    void loadHackQuestDashboardData();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, isActiveStudent]);

  const currentUserEntry = leaderboard.find((entry) => entry.is_current_user === true);
  const ctfRank = currentUserEntry?.rank ?? null;

  const dashboardStats = stats.map((stat) =>
    stat.label === "CTF points"
      ? {
          ...stat,
          value: leaderboardLoading ? "—" : ctfPoints.toLocaleString("en-IN"),
          detail: leaderboardLoading
            ? "Loading official score"
            : progressError
              ? "Score unavailable"
              : ctfRank
                ? `Rank #${ctfRank}`
                : "Not ranked yet",
        }
      : stat,
  );

  const visibleLeaders = leaderboard.slice(0, 4);
  if (
    currentUserEntry &&
    !visibleLeaders.some((entry) => entry.rank === currentUserEntry.rank)
  ) {
    visibleLeaders.push(currentUserEntry);
  }

  return (
    <div className="space-y-6">

      {/* Welcome section */}
      <section className="relative overflow-hidden rounded-2xl bg-[#173A6B] px-6 py-7 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.06]" />
        <div className="pointer-events-none absolute -bottom-32 right-44 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[1.5px] text-blue-100">
                STUDENT WORKSPACE
              </span>
              <span className="text-xs text-blue-200">
                Sunday, 1 November 2026
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Good morning, {firstName}
                <span className="ml-2">ðŸ‘‹</span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-blue-100/80">
                Your campus, learning and opportunities â€” all in one place.
                Let's make today productive.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-blue-50">
                B.Sc IT Â· SY
              </span>
              <span className="flex items-center gap-1.5 rounded-lg bg-amber-400/15 px-3 py-1.5 text-xs text-amber-100">
                <Clock3 size={12} />
                Profile verification pending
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

      {/* Stats */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="group rounded-xl border border-slate-200/80 bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/50"
            >
              <div className="flex items-start justify-between">
                <div className={`rounded-xl p-2.5 ${stat.iconStyle}`}>
                  <Icon size={19} strokeWidth={1.8} />
                </div>
                <ArrowUpRight
                  size={16}
                  className="text-slate-300 transition group-hover:text-blue-500"
                />
              </div>

              <div className="mt-4">
                <p className="text-2xl font-bold tracking-tight text-slate-900">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  {stat.label}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {stat.detail}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Events + CTF */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">

        {/* Events */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <SectionHeading title="Upcoming on campus" action="View calendar" />

          <div className="mt-5 space-y-4">
            {events.map((event) => (
              <div
                key={event.title}
                className="group flex items-center gap-3"
              >
                <div
                  className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl ${event.color}`}
                >
                  <span className="text-xl font-bold leading-none">
                    {event.day}
                  </span>
                  <span className="mt-1 text-[9px] font-bold tracking-widest">
                    {event.month}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-slate-800 transition group-hover:text-blue-600">
                    {event.title}
                  </h3>

                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock3 size={12} />
                      {event.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={12} />
                      {event.location}
                    </span>
                  </div>
                </div>

                <ChevronRight
                  size={17}
                  className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-500"
                />
              </div>
            ))}
          </div>
        </div>

        {/* CTF leaderboard */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <SectionHeading title="CTF leaderboard" />

          <div className="mt-1 flex items-center justify-between">
            <p className="text-[11px] text-slate-400">
              Official HackQuest scoreboard
            </p>
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              ACTIVE
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {leaderboardLoading ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Loading official HackQuest rankings…
              </p>
            ) : leaderboardError ? (
              <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
                Could not load rankings. {leaderboardError}
              </p>
            ) : visibleLeaders.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No HackQuest scores yet. Complete a level to appear here.
              </p>
            ) : (
              visibleLeaders.map((leader) => {
                const isYou = leader.is_current_user === true;

                return (
                  <div
                    key={leader.rank}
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
                      {getStudentInitials(leader.student_name || "CampusFlow")}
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

          {!leaderboardLoading && !leaderboardError && (
            <p className="mt-3 text-[10px] text-slate-400">
              Your progress: {hackQuestProgress}/5 levels · {ctfPoints.toLocaleString("en-IN")} points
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

      {/* Bottom section */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        {/* Recent issues */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <SectionHeading title="Recent issue activity" />

          <div className="mt-4 flex items-start gap-3">
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Activity size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-800">
                Canteen water cooler
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Facilities Â· Submitted 30 October
              </p>
            </div>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
              In Progress
            </span>
          </div>

          <div className="my-4 border-t border-slate-100" />

          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <MessageSquare size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-800">
                Laboratory projector
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Infrastructure Â· Submitted 29 October
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700">
              Under Review
            </span>
          </div>
        </div>

        {/* SI Agent */}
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
            <ArrowUpRight size={14} />
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 pb-2 pt-1 text-[10px] text-slate-400">
        <span>Â© 2026 CampusFlow Â· Student Workspace</span>
        <span className="flex items-center gap-1">
          <ShieldCheck size={12} />
          Your campus, connected.
        </span>
      </footer>
    </div>
  );
}
