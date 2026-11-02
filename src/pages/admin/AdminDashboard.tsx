
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Users,
  Activity,
  FileClock,
  AlertCircle,
  BriefcaseBusiness,
  ShieldCheck,
  ChevronRight,
  Clock3,
  UserPlus,
  CheckCircle2,
  MoreHorizontal,
  CalendarDays,
  ClipboardList,
} from "lucide-react";

const stats = [
  {
    label: "Registered Students",
    value: "1,284",
    detail: "+42 this month",
    icon: Users,
    style: "bg-blue-50 text-blue-600",
  },
  {
    label: "Active Users",
    value: "38",
    detail: "Recently active",
    icon: Activity,
    style: "bg-emerald-50 text-emerald-600",
  },
  {
    label: "Pending Verification",
    value: "12",
    detail: "Requires attention",
    icon: FileClock,
    style: "bg-amber-50 text-amber-600",
  },
  {
    label: "Open Issues",
    value: "08",
    detail: "3 high priority",
    icon: AlertCircle,
    style: "bg-rose-50 text-rose-600",
  },
];

const registrations = [
  { day: "Mon", value: 35 },
  { day: "Tue", value: 52 },
  { day: "Wed", value: 43 },
  { day: "Thu", value: 68 },
  { day: "Fri", value: 84 },
  { day: "Sat", value: 57 },
  { day: "Sun", value: 72 },
];

const recentUsers = [
  {
    name: "Aarav Mehta",
    email: "aarav@example.com",
    course: "BSc IT · SY",
    initials: "AM",
    status: "Pending",
  },
  {
    name: "Mira Shah",
    email: "mira@example.com",
    course: "BCom · FY",
    initials: "MS",
    status: "Pending",
  },
  {
    name: "Atharva Deshmukh",
    email: "atharva@example.com",
    course: "BSc IT · SY",
    initials: "AD",
    status: "Verified",
  },
];

const activities = [
  {
    title: "New student registered",
    detail: "Aarav Mehta · BSc IT",
    time: "12 minutes ago",
    icon: UserPlus,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Document submitted",
    detail: "Mira Shah · College ID",
    time: "35 minutes ago",
    icon: FileClock,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "Issue marked resolved",
    detail: "Computer Lab · Facilities",
    time: "1 hour ago",
    icon: CheckCircle2,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "New opportunity published",
    detail: "Frontend Developer Internship",
    time: "3 hours ago",
    icon: BriefcaseBusiness,
    color: "bg-purple-50 text-purple-600",
  },
];

export default function AdminDashboard() {
  return (
    <div className="space-y-6">

      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#123C43] px-6 py-7 text-white shadow-sm sm:px-8">
        <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />
        <div className="pointer-events-none absolute -bottom-32 right-44 h-64 w-64 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[1.5px] text-teal-100">
                CENTRAL ADMINISTRATION
              </span>
              <span className="text-xs text-teal-200/70">
                Platform overview
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Good afternoon, Admin.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-teal-100/80">
                Here's what's happening across your campus today.
                Stay on top of registrations, resources and student activity.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-teal-50">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                System operational
              </span>
              <span className="rounded-lg bg-white/10 px-3 py-1.5 text-xs text-teal-50">
                1,284 registered users
              </span>
            </div>
          </div>

          <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.07] sm:flex">
            <ShieldCheck size={43} strokeWidth={1.3} />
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
              className="group rounded-xl border border-slate-200/80 bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/50"
            >
              <div className="flex items-start justify-between">
                <div className={`rounded-xl p-2.5 ${stat.style}`}>
                  <Icon size={19} strokeWidth={1.8} />
                </div>

                <MoreHorizontal
                  size={18}
                  className="text-slate-300"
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

      {/* Analytics */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.3fr_0.7fr]">

        {/* Registration chart */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Registration activity
              </h2>
              <p className="mt-1 text-[11px] text-slate-400">
                Student registrations over the last 7 days
              </p>
            </div>

            <span className="rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-semibold text-slate-500">
              Last 7 days
            </span>
          </div>

          <div className="mt-6 flex h-44 items-end justify-between gap-3">
            {registrations.map((item, index) => (
              <div
                key={item.day}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-[10px] font-medium text-slate-500">
                  {item.value}
                </span>

                <div className="flex h-[125px] w-full items-end overflow-hidden rounded-t-md bg-slate-50">
                  <div
                    className={`w-full rounded-t-md transition-all ${
                      index === 4
                        ? "bg-teal-600"
                        : "bg-teal-500/65 hover:bg-teal-600"
                    }`}
                    style={{ height: `${item.value}%` }}
                  />
                </div>

                <span className="text-[10px] text-slate-400">
                  {item.day}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Verification overview */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-800">
            Verification overview
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Document review progress
          </p>

          <div className="mt-6 flex items-center justify-center">
            <div
              className="relative flex h-40 w-40 items-center justify-center rounded-full"
              style={{
                background:
                  "conic-gradient(#0f766e 0deg 216deg, #e9b85f 216deg 288deg, #e8edf2 288deg 360deg)",
              }}
            >
              <div className="flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full bg-white">
                <span className="text-3xl font-bold text-slate-900">
                  60%
                </span>
                <span className="text-[10px] text-slate-400">
                  Reviewed
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-slate-500">
                <span className="h-2 w-2 rounded-full bg-teal-600" />
                Verified
              </span>
              <span className="font-semibold text-slate-800">
                18
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-slate-500">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Pending
              </span>
              <span className="font-semibold text-slate-800">
                12
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-slate-500">
                <span className="h-2 w-2 rounded-full bg-slate-200" />
                Not reviewed
              </span>
              <span className="font-semibold text-slate-800">
                10
              </span>
            </div>
          </div>

          <Link
            to="/admin/verification"
            className="mt-5 flex items-center justify-center gap-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-teal-50 hover:text-teal-700"
          >
            Review documents
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>

      {/* Recent registrations + activity */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_0.85fr]">

        {/* Recent users */}
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between gap-3 p-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Recent registrations
              </h2>
              <p className="mt-1 text-[11px] text-slate-400">
                Latest students joining CampusFlow
              </p>
            </div>

            <Link
              to="/admin/users"
              className="text-xs font-semibold text-teal-700 hover:text-teal-900"
            >
              View all →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-left">
              <thead className="border-y border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Student
                  </th>
                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Course
                  </th>
                  <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {recentUsers.map((user) => (
                  <tr
                    key={user.email}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                          {user.initials}
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-slate-800">
                            {user.name}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {user.course}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          user.status === "Verified"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <span className="text-[10px] text-slate-400">
              Showing latest 3 registrations
            </span>
            <Link
              to="/admin/users"
              className="flex items-center gap-1 text-[10px] font-semibold text-teal-700"
            >
              Open directory
              <ChevronRight size={12} />
            </Link>
          </div>
        </div>

        {/* Activity feed */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Recent activity
            </h2>
            <ClipboardList size={17} className="text-slate-400" />
          </div>

          <p className="mt-1 text-[11px] text-slate-400">
            Latest platform events
          </p>

          <div className="mt-5 space-y-4">
            {activities.map((activity) => {
              const Icon = activity.icon;

              return (
                <div
                  key={activity.title}
                  className="flex items-start gap-3"
                >
                  <div className={`rounded-lg p-2 ${activity.color}`}>
                    <Icon size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800">
                      {activity.title}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {activity.detail}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[9px] text-slate-400">
                      <Clock3 size={10} />
                      {activity.time}
                    </p>
                  </div>

                  <ChevronRight
                    size={15}
                    className="mt-1 text-slate-300"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Admin shortcut */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-teal-100 bg-teal-50/70 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-teal-100 p-2.5 text-teal-700">
            <CalendarDays size={20} />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-teal-950">
              Manage campus opportunities
            </h2>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-teal-800/70">
              Publish internships, scholarships, placements and hackathons
              for students through the central Career Hub.
            </p>
          </div>
        </div>

        <Link
          to="/admin/career"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800"
        >
          Manage Career Hub
          <ArrowUpRight size={14} />
        </Link>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 pb-2 text-[10px] text-slate-400">
        <span>© 2026 CampusFlow · Administration</span>
        <span className="flex items-center gap-1">
          <ShieldCheck size={12} />
          Central Admin Workspace
        </span>
      </footer>
    </div>
  );
}
