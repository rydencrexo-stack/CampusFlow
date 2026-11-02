import { useState } from "react";

import { Link } from "react-router-dom";

import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";

const features = [
  {
    number: "01",
    title: "Issues & Feedback",
    description:
      "Report campus problems, share suggestions and follow every update from the administration.",
    icon: MessageSquare,
    color: "bg-blue-50 text-blue-700",
  },
  {
    number: "02",
    title: "Career Hub",
    description:
      "Explore internships, placements, scholarships, hackathons and learning opportunities.",
    icon: BriefcaseBusiness,
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    number: "03",
    title: "SI Agent",
    description:
      "Get academic guidance and assistance through our connected AI learning assistant.",
    icon: Sparkles,
    color: "bg-amber-50 text-amber-700",
  },
  {
    number: "04",
    title: "Cybersecurity Academy",
    description:
      "Practice cybersecurity concepts through learning paths and safe CTF challenges.",
    icon: ShieldCheck,
    color: "bg-rose-50 text-rose-700",
  },
  {
    number: "05",
    title: "Certification Hub",
    description:
      "Find courses and certification resources to build skills beyond the classroom.",
    icon: Award,
    color: "bg-cyan-50 text-cyan-700",
  },
];

const benefits = [
  "One student account",
  "Connected campus services",
  "Issue tracking and responses",
  "Career and learning resources",
];

export default function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-slate-900">

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">

          {/* Brand */}
          <Link
            to="/"
            onClick={closeMobileMenu}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20">
              <GraduationCap size={23} />
            </div>

            <div>
              <p className="text-[18px] font-extrabold tracking-tight text-slate-900">
                CampusFlow
              </p>

              <p className="text-[8px] font-bold tracking-[2px] text-slate-400">
                YOUR CAMPUS. CONNECTED.
              </p>
            </div>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-xs font-medium text-slate-500 transition hover:text-blue-700"
            >
              Features
            </a>

            <a
              href="#about"
              className="text-xs font-medium text-slate-500 transition hover:text-blue-700"
            >
              About
            </a>

            <a
              href="#how-it-works"
              className="text-xs font-medium text-slate-500 transition hover:text-blue-700"
            >
              How it works
            </a>
          </nav>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Sign in
            </Link>

            <Link
              to="/register"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              Get started
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() =>
              setMobileMenuOpen((previous) => !previous)
            }
            aria-label={
              mobileMenuOpen
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 md:hidden"
          >
            {mobileMenuOpen ? (
              <X size={20} />
            ) : (
              <Menu size={20} />
            )}
          </button>
        </div>

        {/* Mobile navigation */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white p-5 shadow-lg md:hidden">
            <nav className="flex flex-col gap-1">
              <a
                href="#features"
                onClick={closeMobileMenu}
                className="rounded-lg px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Features
              </a>

              <a
                href="#about"
                onClick={closeMobileMenu}
                className="rounded-lg px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                About
              </a>

              <a
                href="#how-it-works"
                onClick={closeMobileMenu}
                className="rounded-lg px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                How it works
              </a>
            </nav>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
              <Link
                to="/login"
                onClick={closeMobileMenu}
                className="flex min-h-11 items-center justify-center rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Sign in
              </Link>

              <Link
                to="/register"
                onClick={closeMobileMenu}
                className="flex min-h-11 items-center justify-center rounded-xl bg-blue-600 text-xs font-semibold text-white"
              >
                Get started
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>

        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-100 bg-slate-50/70">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-100/60 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-32">

            {/* Hero content */}
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />

                <span className="text-[10px] font-semibold tracking-wide text-blue-700">
                  ONE CAMPUS. ONE CONNECTED EXPERIENCE.
                </span>
              </div>

              <h1 className="mt-7 text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-950 sm:text-5xl lg:text-[60px]">
                Your entire campus,
                <span className="block text-blue-600">
                  in one flow.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
                CampusFlow brings student services, campus resources,
                career opportunities, learning tools and college
                administration together in one connected platform.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/register"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-600/15 transition hover:-translate-y-0.5 hover:bg-blue-700"
                >
                  Get started
                  <ArrowRight size={17} />
                </Link>

                <a
                  href="#features"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50/50"
                >
                  Explore features
                  <ChevronRight size={16} />
                </a>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-200 pt-6">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  Student-focused
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  Connected services
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  One platform
                </div>
              </div>
            </div>

            {/* Product preview */}
            <div className="relative mx-auto w-full max-w-[540px]">
              <div className="absolute -inset-5 rounded-[32px] bg-blue-100/50 blur-2xl" />

              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/50">

                {/* Preview header */}
                <div className="flex h-14 items-center justify-between border-b border-slate-100 px-4 sm:px-5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                      <GraduationCap size={17} />
                    </div>

                    <span className="text-xs font-bold text-slate-800">
                      CampusFlow
                    </span>
                  </div>

                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-semibold text-emerald-700">
                    Student Portal
                  </span>
                </div>

                {/* Preview content */}
                <div className="p-4 sm:p-6">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-600">
                    STUDENT DASHBOARD
                  </p>

                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    Welcome to your campus.
                  </h2>

                  <p className="mt-1 text-[11px] text-slate-400">
                    Everything important, just a little closer.
                  </p>

                  {/* Preview stats */}
                  <div className="mt-6 grid grid-cols-3 gap-2">
                    {[
                      {
                        label: "My Issues",
                        value: "02",
                        icon: MessageSquare,
                        color: "text-blue-600",
                      },
                      {
                        label: "Activities",
                        value: "04",
                        icon: CalendarDays,
                        color: "text-violet-600",
                      },
                      {
                        label: "Updates",
                        value: "03",
                        icon: Bell,
                        color: "text-amber-600",
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.label}
                          className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                        >
                          <Icon
                            size={16}
                            className={item.color}
                          />

                          <p className="mt-3 text-lg font-bold text-slate-900">
                            {item.value}
                          </p>

                          <p className="mt-0.5 text-[9px] text-slate-400">
                            {item.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Preview activity */}
                  <div className="mt-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-800">
                        Your campus, connected
                      </h3>

                      <span className="text-[9px] font-medium text-blue-600">
                        Explore
                      </span>
                    </div>

                    <div className="mt-3 space-y-2">
                      {[
                        {
                          title: "Issues & Feedback",
                          description: "Submit and track campus requests",
                          icon: MessageSquare,
                          color: "bg-blue-50 text-blue-600",
                        },
                        {
                          title: "Career Hub",
                          description: "Discover opportunities",
                          icon: BriefcaseBusiness,
                          color: "bg-emerald-50 text-emerald-600",
                        },
                        {
                          title: "Learning & Certifications",
                          description: "Build skills beyond the classroom",
                          icon: BookOpen,
                          color: "bg-violet-50 text-violet-600",
                        },
                      ].map((item) => {
                        const Icon = item.icon;

                        return (
                          <div
                            key={item.title}
                            className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.color}`}
                            >
                              <Icon size={17} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[11px] font-semibold text-slate-800">
                                {item.title}
                              </p>

                              <p className="mt-0.5 truncate text-[9px] text-slate-400">
                                {item.description}
                              </p>
                            </div>

                            <ChevronRight
                              size={15}
                              className="text-slate-300"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Preview footer */}
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-3 sm:px-6">
                  <span className="text-[9px] font-medium text-slate-400">
                    Your campus. Your journey.
                  </span>

                  <span className="flex items-center gap-1 text-[9px] font-semibold text-blue-600">
                    Powered by CampusFlow
                    <Sparkles size={11} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="scroll-mt-24 px-5 py-20 sm:px-8 lg:px-10 lg:py-24"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-[10px] font-bold uppercase tracking-[2px] text-blue-600">
                EVERYTHING IN ONE PLACE
              </span>

              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                More connected.
                <span className="block text-blue-600">
                  Less complicated.
                </span>
              </h2>

              <p className="mt-4 text-sm leading-7 text-slate-500">
                From reporting a classroom issue to discovering your
                next opportunity, CampusFlow keeps your campus
                experience connected.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.number}
                    className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/50"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.color}`}
                      >
                        <Icon size={22} />
                      </div>

                      <span className="text-xs font-bold tracking-wider text-slate-300">
                        {feature.number}
                      </span>
                    </div>

                    <h3 className="mt-6 text-base font-bold text-slate-900">
                      {feature.title}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-slate-500">
                      {feature.description}
                    </p>

                    <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-blue-600 opacity-0 transition group-hover:opacity-100">
                      Explore CampusFlow
                      <ArrowRight size={13} />
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* About */}
        <section
          id="about"
          className="scroll-mt-24 border-y border-slate-100 bg-slate-50/70 px-5 py-20 sm:px-8 lg:px-10 lg:py-24"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">

            <div>
              <span className="text-[10px] font-bold uppercase tracking-[2px] text-blue-600">
                THE CAMPUSFLOW EXPERIENCE
              </span>

              <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">
                Designed around the
                <span className="block text-blue-600">
                  student journey.
                </span>
              </h2>

              <p className="mt-5 max-w-lg text-sm leading-7 text-slate-500">
                College life involves more than classes. Students need
                access to information, resources, opportunities and
                support. CampusFlow brings these experiences together
                in a single digital environment.
              </p>

              <Link
                to="/register"
                className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                Join CampusFlow
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {benefits.map((benefit, index) => (
                <div
                  key={benefit}
                  className={`flex min-h-[110px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 ${
                    index === 0 || index === 3
                      ? "sm:translate-y-4"
                      : ""
                  }`}
                >
                  <CheckCircle2
                    size={20}
                    className="text-emerald-600"
                  />

                  <p className="text-sm font-bold text-slate-800">
                    {benefit}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="scroll-mt-24 px-5 py-20 sm:px-8 lg:px-10 lg:py-24"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-[10px] font-bold uppercase tracking-[2px] text-blue-600">
                GET STARTED
              </span>

              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Your journey starts here.
              </h2>

              <p className="mt-4 text-sm leading-7 text-slate-500">
                Getting connected to your campus is simple.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Create your account",
                  description:
                    "Register using your details, verify your phone and provide your academic information.",
                  icon: Users,
                },
                {
                  step: "02",
                  title: "Explore your portal",
                  description:
                    "Access campus services, student resources, learning tools and opportunities.",
                  icon: LayoutDashboard,
                },
                {
                  step: "03",
                  title: "Stay connected",
                  description:
                    "Track requests, receive updates and stay informed about campus activities.",
                  icon: Bell,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.step}
                    className="relative rounded-2xl border border-slate-200 p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-extrabold text-blue-100">
                        {item.step}
                      </span>

                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                        <Icon size={21} />
                      </div>
                    </div>

                    <h3 className="mt-6 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-slate-500">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-5 pb-20 sm:px-8 lg:px-10 lg:pb-24">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-slate-950 px-6 py-14 text-center sm:px-12 sm:py-16">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-300">
              <GraduationCap size={25} />
            </div>

            <h2 className="mx-auto mt-6 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Make your campus experience more connected.
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-400">
              Start your CampusFlow journey and bring your campus
              experience into one place.
            </p>

            <Link
              to="/register"
              className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Create your account
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/"
            className="flex items-center gap-2.5"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <GraduationCap size={18} />
            </div>

            <span className="text-sm font-extrabold tracking-tight text-slate-900">
              CampusFlow
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-5 text-[10px] font-medium text-slate-400">
            <Link
              to="/login"
              className="transition hover:text-blue-600"
            >
              Sign in
            </Link>

            <Link
              to="/register"
              className="transition hover:text-blue-600"
            >
              Register
            </Link>

            <a
              href="https://vercet.in"
              target="_blank"
              rel="noopener noreferrer"
              className="transition hover:text-blue-600"
            >
              SI Agent
            </a>
          </div>

          <p className="text-[10px] text-slate-400">
            © 2026 CampusFlow. Your campus. Connected.
          </p>
        </div>
      </footer>
    </div>
  );
}