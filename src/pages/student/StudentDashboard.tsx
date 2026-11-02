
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
  Sparkles,
  Activity,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

const stats = [
  {
    label: "Open issues",
    value: "02",
    detail: "1 updated today",
    icon: MessageSquare,
    iconStyle: "bg-orange-50 text-orange-600 dark:bg-[#302014] dark:text-orange-300",
  },
  {
    label: "Opportunities",
    value: "08",
    detail: "New this month",
    icon: BriefcaseBusiness,
    iconStyle: "bg-violet-50 text-violet-600 dark:bg-[#251D32] dark:text-violet-300",
  },
  {
    label: "CTF points",
    value: "820",
    detail: "Rank #4",
    icon: Trophy,
    iconStyle: "bg-amber-50 text-amber-600 dark:bg-[#302716] dark:text-amber-300",
  },
  {
    label: "Learning progress",
    value: "65%",
    detail: "+12% this month",
    icon: BookOpen,
    iconStyle: "bg-emerald-50 text-emerald-600 dark:bg-[#172B22] dark:text-emerald-300",
  },
];

const events = [
  {
    day: "05",
    month: "NOV",
    title: "Web Security Workshop",
    time: "10:30 AM",
    location: "Computer Lab 2",
    color: "bg-orange-50 text-orange-700 dark:bg-[#302014] dark:text-orange-300",
  },
  {
    day: "08",
    month: "NOV",
    title: "Campus Hackathon",
    time: "09:00 AM",
    location: "College Auditorium",
    color: "bg-violet-50 text-violet-700 dark:bg-[#251D32] dark:text-violet-300",
  },
  {
    day: "12",
    month: "NOV",
    title: "Career Guidance Session",
    time: "12:00 PM",
    location: "Seminar Hall",
    color: "bg-emerald-50 text-emerald-700 dark:bg-[#172B22] dark:text-emerald-300",
  },
];

const leaders = [
  { rank: "01", name: "CyberWolf", points: "1,250", initials: "CW" },
  { rank: "02", name: "ByteHunter", points: "1,100", initials: "BH" },
  { rank: "03", name: "RootX", points: "950", initials: "RX" },
  { rank: "04", name: "Atharva", points: "820", initials: "AD" },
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
      <h2 className="text-sm font-bold tracking-tight text-slate-900">
        {title}
      </h2>

      {action && (
        <Link
          to="/student/calendar"
          className="flex items-center gap-1 text-xs font-semibold text-orange-600 transition hover:text-orange-700 dark:text-orange-300"
        >
          {action}
          <ArrowUpRight size={14} />
        </Link>
      )}
    </div>
  );
}

export default function StudentDashboard() {
  const { profile } = useAuth();

  const now = new Date();
  const hour = now.getHours();

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : "Good evening";

  const firstName = profile?.first_name || "Student";

  const course = profile?.custom_course || profile?.course;

  const academicInfo = [
    course,
    profile?.academic_year,
  ]
    .filter(Boolean)
    .join(" · ");

  const formattedDate = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  const verificationStatus =
    profile?.verification_status || "pending";

  const verificationLabel = verificationStatus
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

  return (
    <div className="space-y-6">

      {/* Welcome section */}
      <section className="relative isolate overflow-hidden rounded-[24px] border border-[#F2DFD2] bg-gradient-to-br from-[#FFF1E6] via-[#FFFAF6] to-[#FFE3D0] px-6 py-7 text-[#29211D] shadow-sm dark:border-[#33251D] dark:from-[#1C1714] dark:via-[#171412] dark:to-[#2A1B12] dark:text-white sm:px-8 sm:py-9">

        <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full border-[38px] border-orange-500/[0.06]" />

        <div className="pointer-events-none absolute -bottom-36 right-40 h-64 w-64 rounded-full bg-orange-400/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">

          <div className="max-w-2xl space-y-4">

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-orange-200 bg-white/70 px-3 py-1 text-[10px] font-bold tracking-[1.5px] text-orange-800 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-200">
                STUDENT WORKSPACE
              </span>

              <span className="text-xs text-[#8A7063] dark:text-zinc-400">
                {formattedDate}
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {greeting}, {firstName}
                <span className="ml-2">👋</span>
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#79665D] dark:text-zinc-300">
                Your campus, learning and opportunities — all in one place.
                Let's make today productive.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {academicInfo && (
                <span className="rounded-lg border border-[#F0DACE] bg-white/70 px-3 py-1.5 text-xs font-medium text-[#755747] dark:border-[#453126] dark:bg-white/5 dark:text-zinc-200">
                  {academicInfo}
                </span>
              )}

              <span className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/90 px-3 py-1.5 text-xs font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <Clock3 size={12} />
                Verification: {verificationLabel}
              </span>
            </div>
          </div>

          <div className="hidden h-28 w-28 shrink-0 items-center justify-center rounded-3xl border border-white/70 bg-white/60 shadow-sm dark:border-white/10 dark:bg-white/5 sm:flex">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-orange-100 text-orange-600 dark:bg-orange-950/50 dark:text-orange-300">
              <BookOpen size={38} strokeWidth={1.4} />
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="group rounded-2xl border border-[#EBE5E0] bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg hover:shadow-orange-900/[0.05] dark:border-[#27272A] dark:bg-[#141416] dark:hover:border-[#59351F]"
            >
              <div className="flex items-start justify-between">
                <div className={`rounded-xl p-2.5 ${stat.iconStyle}`}>
                  <Icon size={19} strokeWidth={1.8} />
                </div>

                <ArrowUpRight
                  size={16}
                  className="text-slate-300 transition group-hover:text-orange-500"
                />
              </div>

              <div className="mt-5">
                <p className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {stat.value}
                </p>

                <p className="mt-1 text-xs font-semibold text-slate-600">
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

      {/* Events and CTF */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">

        {/* Events */}
        <div className="rounded-2xl border border-[#EBE5E0] bg-white p-5 dark:border-[#27272A] dark:bg-[#141416]">
          <SectionHeading
            title="Upcoming on campus"
            action="View calendar"
          />

          <div className="mt-5 space-y-5">
            {events.map((event) => (
              <div
                key={event.title}
                className="group flex items-center gap-3"
              >
                <div
                  className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl ${event.color}`}
                >
                  <span className="text-xl font-extrabold leading-none">
                    {event.day}
                  </span>

                  <span className="mt-1 text-[9px] font-bold tracking-widest">
                    {event.month}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-bold text-slate-800 transition group-hover:text-orange-600 dark:group-hover:text-orange-300">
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
                  className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-orange-500"
                />
              </div>
            ))}
          </div>
        </div>

        {/* CTF Leaderboard */}
        <div className="rounded-2xl border border-[#EBE5E0] bg-white p-5 dark:border-[#27272A] dark:bg-[#141416]">
          <SectionHeading title="CTF leaderboard" />

          <div className="mt-2 flex items-center justify-between">
            <p className="text-[11px] text-slate-400">
              Campus cybersecurity arena
            </p>

            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700 dark:bg-[#172B22] dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              ACTIVE
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {leaders.map((leader, index) => (
              <div
                key={leader.rank}
                className={`flex items-center gap-3 rounded-xl p-2 ${
                  index === 3
                    ? "bg-orange-50 dark:bg-[#2A1C14]"
                    : ""
                }`}
              >
                <span className="w-5 text-center text-xs font-bold text-slate-400">
                  {leader.rank}
                </span>

                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold ${
                    index === 0
                      ? "bg-amber-100 text-amber-800 dark:bg-[#302716] dark:text-amber-300"
                      : index === 1
                        ? "bg-slate-200 text-slate-700"
                        : index === 2
                          ? "bg-orange-100 text-orange-800 dark:bg-[#302014] dark:text-orange-300"
                          : "bg-orange-100 text-orange-700 dark:bg-[#302014] dark:text-orange-300"
                  }`}
                >
                  {leader.initials}
                </div>

                <span className="flex-1 text-xs font-bold text-slate-700">
                  {leader.name}

                  {index === 3 && (
                    <span className="ml-1.5 text-[9px] text-orange-600 dark:text-orange-300">
                      YOU
                    </span>
                  )}
                </span>

                <span className="text-xs font-bold tabular-nums text-slate-800">
                  {leader.points}
                  <span className="ml-1 text-[9px] font-normal text-slate-400">
                    pts
                  </span>
                </span>
              </div>
            ))}
          </div>

          <Link
            to="/student/cybersecurity"
            className="mt-4 flex items-center justify-center gap-1 rounded-xl border border-[#EBE5E0] py-2.5 text-xs font-bold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 dark:border-[#303033] dark:hover:border-[#59351F] dark:hover:bg-[#2A1C14] dark:hover:text-orange-300"
          >
            View full scoreboard
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>

      {/* Recent issues and Oopsify SI Agent */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        {/* Recent issues */}
        <div className="rounded-2xl border border-[#EBE5E0] bg-white p-5 dark:border-[#27272A] dark:bg-[#141416]">
          <SectionHeading title="Recent issue activity" />

          <div className="mt-5 flex items-start gap-3">
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600 dark:bg-[#302716] dark:text-amber-300">
              <Activity size={18} />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-800">
                Canteen water cooler
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Facilities · Submitted 30 October
              </p>
            </div>

            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700 dark:bg-[#302716] dark:text-amber-300">
              In Progress
            </span>
          </div>

          <div className="my-4 border-t border-slate-100 dark:border-[#27272A]" />

          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-orange-50 p-2 text-orange-600 dark:bg-[#302014] dark:text-orange-300">
              <MessageSquare size={18} />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-800">
                Laboratory projector
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Infrastructure · Submitted 29 October
              </p>
            </div>

            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-orange-700 dark:bg-[#302014] dark:text-orange-300">
              Under Review
            </span>
          </div>
        </div>

        {/* Oopsify SI Agent */}
        <div className="si-agent-card relative isolate overflow-hidden rounded-2xl border border-[#F3D8C5] bg-gradient-to-br from-[#FFF0E5] via-[#FFF8F2] to-[#FFE4D3] p-5 dark:border-[#493020] dark:from-[#21160F] dark:via-[#1B1511] dark:to-[#2B1B11]">

          <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-orange-400/15 blur-3xl" />

          <div className="relative z-10">

            {/* Logo */}
            <div className="inline-flex max-w-full items-center rounded-xl border border-white bg-white px-3 py-2 shadow-sm dark:border-[#3B302A]">
              <img
                src="/oopsify-logo.jpg"
                alt="Oopsify"
                className="h-12 w-48 max-w-full object-contain"
              />
            </div>

            {/* Agent identity */}
            <div className="mt-4 flex items-center gap-2">
              <h3 className="si-agent-title text-lg font-extrabold tracking-tight text-[#24201D] dark:text-white">
                Oopsify SI Agent
              </h3>

              <Sparkles
                size={16}
                className="shrink-0 text-orange-500"
              />
            </div>

            <p className="si-agent-description mt-1 text-xs font-medium text-[#80685B] dark:text-zinc-300">
              Your Super Intelligence assistant
            </p>

            <p className="si-agent-description mt-4 max-w-sm text-sm leading-relaxed text-[#705D52] dark:text-zinc-300">
              Need help with assignments, concepts or college questions?
              Meet your AI learning companion, ready whenever you need it.
            </p>

            {/* Launch button */}
            <a
              href="https://vercet.in"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F36B21] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-orange-900/15 transition hover:-translate-y-0.5 hover:bg-[#DD5711] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              Open Oopsify
              <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 pb-2 pt-1 text-[10px] text-slate-400">
        <span>© 2026 CampusFlow · Student Workspace</span>

        <span className="flex items-center gap-1">
          <ShieldCheck size={12} />
          Your campus, connected.
        </span>
      </footer>
    </div>
  );
}
