import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  GraduationCap,
  Menu,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";

const primaryAction =
  "inline-flex min-h-11 items-center justify-center gap-3 rounded-xl border border-[#D8BD7B]/50 bg-gradient-to-br from-[#1B5944] via-[#0B392D] to-[#06271F] px-6 text-[12px] font-semibold !text-[#FFF9E9] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_24px_rgba(11,57,45,0.20)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_12px_28px_rgba(11,57,45,0.28)]";

const secondaryAction =
  "inline-flex min-h-11 items-center justify-center gap-3 rounded-xl border border-[#CFC5AD]/80 bg-white/65 px-6 text-[12px] font-semibold !text-[#173C30] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_18px_rgba(54,68,54,0.08)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B58A39] hover:bg-white/90";

const features = [
  {
    number: "01",
    title: "Issues & Feedback",
    description:
      "Report campus problems, share suggestions and follow the progress of your requests.",
    icon: MessageSquare,
  },
  {
    number: "02",
    title: "Campus Calendar",
    description:
      "Keep track of college events, academic dates, activities and important deadlines.",
    icon: CalendarDays,
  },
  {
    number: "03",
    title: "Career Hub",
    description:
      "Discover internships, placements, scholarships, hackathons and career opportunities.",
    icon: BriefcaseBusiness,
  },
  {
    number: "04",
    title: "SI Agent",
    description:
      "Connect with AI-powered learning assistance through the Oopsify integration.",
    icon: Sparkles,
  },
  {
    number: "05",
    title: "Cybersecurity Academy",
    description:
      "Develop cybersecurity skills through HackQuest challenges and practical learning.",
    icon: ShieldCheck,
  },
  {
    number: "06",
    title: "Certification Hub",
    description:
      "Explore certification courses and learning resources beyond the classroom.",
    icon: Award,
  },
];

const roles = [
  {
    number: "01",
    title: "Students",
    description:
      "A central place to access campus services, follow academic updates, raise issues and discover opportunities.",
    icon: GraduationCap,
  },
  {
    number: "02",
    title: "Faculty",
    description:
      "A dedicated workspace for assigned subjects, academic resources, assignments and student communication.",
    icon: BookOpen,
  },
  {
    number: "03",
    title: "Administration",
    description:
      "Tools to manage users, verify documents, coordinate academic operations and oversee campus activities.",
    icon: Users,
  },
];

const steps = [
  {
    number: "01",
    title: "Create your account",
    description:
      "Register with your details and submit the required academic and identity information.",
  },
  {
    number: "02",
    title: "Get verified",
    description:
      "Your submitted documents are reviewed before access is granted to the appropriate portal.",
  },
  {
    number: "03",
    title: "Stay connected",
    description:
      "Access your role-specific workspace and keep up with campus services and updates.",
  },
];

function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-[#0B392D] text-[#F8EBCB] ${
        small ? "h-9 w-9" : "h-11 w-11"
      }`}
      aria-hidden="true"
    >
      <GraduationCap size={small ? 19 : 23} strokeWidth={1.8} />
    </div>
  );
}

export default function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  const navLinks = [
    { label: "Platform", href: "#about" },
    { label: "Features", href: "#features" },
    { label: "How it works", href: "#how-it-works" },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8F5EC] text-[#172D25]">
      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-[#DCD8CB] bg-[#F8F5EC]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
          <Link
            to="/"
            onClick={closeMobileMenu}
            className="flex items-center gap-3"
          >
            <BrandMark />

            <div>
              <span className="block font-serif text-[23px] font-bold leading-none tracking-tight text-[#103B2E]">
                Campus<span className="text-[#B58A39]">Flow</span>
              </span>

              <span className="mt-1 block text-[8px] font-semibold uppercase tracking-[2.4px] text-[#817B6C]">
                Your connected campus
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-9 md:flex">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-[12px] font-medium text-[#625F54] transition-colors hover:text-[#0B392D]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <Link
              to="/login"
              className="text-[12px] font-semibold !text-[#29483B] transition-colors hover:!text-[#B58A39]"
            >
              Sign in
            </Link>

            <Link to="/register" className={primaryAction}>
              Get started
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center border border-[#DCD8CB] text-[#173C30] md:hidden"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile navigation */}
        {mobileMenuOpen && (
          <div className="border-t border-[#DCD8CB] bg-[#F8F5EC] px-5 py-5 md:hidden">
            <nav className="flex flex-col">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={closeMobileMenu}
                  className="border-b border-[#E6E1D5] py-4 text-sm text-[#465B4E]"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                to="/login"
                onClick={closeMobileMenu}
                className={`${secondaryAction} min-h-11`}
              >
                Sign in
              </Link>

              <Link
                to="/register"
                onClick={closeMobileMenu}
                className={primaryAction}
              >
                Get started
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="relative border-b border-[#DCD8CB]">
          <div className="mx-auto grid max-w-[1440px] items-stretch lg:grid-cols-[1.05fr_0.95fr]">
            <div className="flex flex-col justify-center px-6 py-20 sm:px-10 sm:py-24 lg:px-16 lg:py-28">
              <div className="flex items-center gap-3">
                <span className="h-px w-9 bg-[#B58A39]" />

                <p className="text-[10px] font-semibold uppercase tracking-[2.5px] text-[#8B733F]">
                  One college. One connected experience.
                </p>
              </div>

              <h1 className="mt-8 max-w-[680px] font-serif text-[54px] font-medium leading-[1.04] tracking-[-2.5px] text-[#103B2E] sm:text-[68px] lg:text-[76px]">
                Your campus.
                <br />
                <span className="italic text-[#B58A39]">
                  Connected.
                </span>
              </h1>

              <p className="mt-7 max-w-[510px] text-[15px] leading-8 text-[#68665B]">
                College life involves more than classrooms. CampusFlow brings
                student services, academic resources, career opportunities and
                administration together in one digital campus.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className={primaryAction}>
                  Get started
                  <ArrowRight size={16} />
                </Link>

                <a href="#features" className={secondaryAction}>
                  Explore the platform
                  <ChevronRight size={15} />
                </a>
              </div>

              <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#DDD8CA] pt-6">
                <span className="text-[10px] font-medium uppercase tracking-[1.2px] text-[#817B6C]">
                  Built around
                </span>

                <span className="text-[11px] font-semibold text-[#345344]">
                  Students
                </span>

                <span className="h-1 w-1 rounded-full bg-[#B58A39]" />

                <span className="text-[11px] font-semibold text-[#345344]">
                  Faculty
                </span>

                <span className="h-1 w-1 rounded-full bg-[#B58A39]" />

                <span className="text-[11px] font-semibold text-[#345344]">
                  Administration
                </span>
              </div>
            </div>

            {/* Product showcase */}
            <div className="relative flex min-h-[510px] items-center bg-[#0B392D] px-6 py-14 sm:px-12 lg:px-14">
              <div className="absolute right-0 top-0 h-full w-2 bg-[#B58A39]" />

              <div className="mx-auto w-full max-w-[520px]">
                <div className="flex items-center justify-between border-b border-white/20 pb-5">
                  <div className="flex items-center gap-3">
                    <BrandMark small />

                    <div>
                      <p className="font-serif text-lg font-semibold text-[#FFF5DC]">
                        CampusFlow
                      </p>

                      <p className="text-[8px] uppercase tracking-[2px] text-[#B9C8BA]">
                        Student workspace
                      </p>
                    </div>
                  </div>

                  <span className="border border-[#B58A39]/60 px-3 py-1.5 text-[9px] font-medium uppercase tracking-[1.3px] text-[#E8D5A7]">
                    The platform
                  </span>
                </div>

                <div className="py-9">
                  <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#D7BB7B]">
                    Everything in one place
                  </p>

                  <h2 className="mt-3 max-w-[390px] font-serif text-3xl leading-tight text-[#FFF5DC] sm:text-4xl">
                    A clearer way to navigate college life.
                  </h2>

                  <p className="mt-4 max-w-[400px] text-[12px] leading-6 text-[#C5D1C8]">
                    Move between the services and information that make up
                    your campus experience.
                  </p>
                </div>

                <div className="border-t border-white/20">
                  {[
                    {
                      icon: MessageSquare,
                      title: "Issues & Feedback",
                      detail: "Requests and resolutions",
                    },
                    {
                      icon: CalendarDays,
                      title: "Campus Calendar",
                      detail: "Events and important dates",
                    },
                    {
                      icon: BriefcaseBusiness,
                      title: "Career Hub",
                      detail: "Opportunities and placements",
                    },
                    {
                      icon: ShieldCheck,
                      title: "Cybersecurity Academy",
                      detail: "HackQuest and practical learning",
                    },
                  ].map((item, index) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.title}
                        className="flex items-center gap-4 border-b border-white/15 py-4"
                      >
                        <span className="font-serif text-sm text-[#B58A39]">
                          0{index + 1}
                        </span>

                        <div className="flex h-9 w-9 items-center justify-center border border-white/20 text-[#E6D3A5]">
                          <Icon size={17} strokeWidth={1.6} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-semibold text-[#FFF5DC]">
                            {item.title}
                          </p>

                          <p className="mt-1 text-[10px] text-[#B9C8BA]">
                            {item.detail}
                          </p>
                        </div>

                        <ChevronRight size={15} className="text-[#B58A39]" />
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <span className="text-[9px] uppercase tracking-[1.5px] text-[#B9C8BA]">
                    Your campus. Your journey.
                  </span>

                  <span className="h-px w-12 bg-[#B58A39]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform roles */}
        <section
          id="about"
          className="scroll-mt-24 border-b border-[#DCD8CB] bg-[#F1EDE2]"
        >
          <div className="mx-auto max-w-[1440px] px-6 py-20 sm:px-10 lg:px-16 lg:py-24">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#B58A39]" />

                  <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#8B733F]">
                    One ecosystem
                  </p>
                </div>

                <h2 className="mt-5 max-w-md font-serif text-4xl leading-tight text-[#103B2E] sm:text-5xl">
                  Different roles.
                  <br />
                  <span className="italic">One campus.</span>
                </h2>
              </div>

              <p className="max-w-xl text-sm leading-7 text-[#68665B] lg:justify-self-end">
                CampusFlow brings the people who make a college work into a
                shared digital environment, with dedicated experiences for
                their different responsibilities.
              </p>
            </div>

            <div className="mt-14 grid border-y border-[#CFC9B9] md:grid-cols-3">
              {roles.map((role, index) => {
                const Icon = role.icon;

                return (
                  <article
                    key={role.number}
                    className={`py-8 md:px-7 lg:py-10 ${
                      index !== 0
                        ? "border-t border-[#CFC9B9] md:border-l md:border-t-0"
                        : ""
                    } ${index === 0 ? "md:pl-0" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm text-[#B58A39]">
                        {role.number}
                      </span>

                      <Icon
                        size={23}
                        strokeWidth={1.5}
                        className="text-[#315744]"
                      />
                    </div>

                    <h3 className="mt-8 font-serif text-2xl text-[#103B2E]">
                      {role.title}
                    </h3>

                    <p className="mt-3 max-w-[320px] text-[12px] leading-6 text-[#68665B]">
                      {role.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="scroll-mt-24 bg-[#F8F5EC] px-6 py-20 sm:px-10 lg:px-16 lg:py-28"
        >
          <div className="mx-auto max-w-[1440px]">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#B58A39]" />

                  <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#8B733F]">
                    The platform
                  </p>
                </div>

                <h2 className="mt-5 max-w-xl font-serif text-4xl leading-tight text-[#103B2E] sm:text-5xl">
                  The services your
                  <br />
                  <span className="italic text-[#B58A39]">campus needs.</span>
                </h2>
              </div>

              <p className="max-w-md text-sm leading-7 text-[#68665B]">
                From student support to learning and career development,
                explore the services brought together by CampusFlow.
              </p>
            </div>

            <div className="mt-14 grid border-l border-t border-[#DCD8CB] sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.number}
                    className="group flex min-h-[245px] flex-col border-b border-r border-[#DCD8CB] p-6 transition-colors hover:bg-[#F1EDE2] sm:p-8"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm text-[#B58A39]">
                        {feature.number}
                      </span>

                      <Icon
                        size={22}
                        strokeWidth={1.5}
                        className="text-[#315744] transition-transform group-hover:-translate-y-1"
                      />
                    </div>

                    <div className="mt-auto pt-10">
                      <h3 className="font-serif text-xl text-[#103B2E]">
                        {feature.title}
                      </h3>

                      <p className="mt-3 max-w-[340px] text-[12px] leading-6 text-[#68665B]">
                        {feature.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Student Navigation Number */}
        <section className="bg-[#0B392D] text-[#FFF5DC]">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-16 sm:px-10 lg:grid-cols-[1fr_1fr] lg:items-center lg:px-16 lg:py-20">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#D3B56F]" />

                <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#D3B56F]">
                  A campus-wide identity
                </p>
              </div>

              <h2 className="mt-5 font-serif text-4xl leading-tight sm:text-5xl">
                One identity.
                <br />
                <span className="italic text-[#D3B56F]">
                  Connected services.
                </span>
              </h2>

              <p className="mt-5 max-w-lg text-sm leading-7 text-[#C5D1C8]">
                The Student Navigation Number (SNN) is a unique identifier
                assigned to each verified student, helping connect their
                identity across CampusFlow services.
              </p>
            </div>

            <div className="border border-white/20 p-6 sm:p-8">
              <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#D3B56F]">
                Student Navigation Number
              </p>

              <div className="mt-5 border-y border-white/20 py-6">
                <p className="font-serif text-2xl tracking-wide text-[#FFF5DC] sm:text-3xl">
                  CF-SNN-2026-000001
                </p>
              </div>

              <p className="mt-4 text-[11px] leading-6 text-[#C5D1C8]">
                A consistent student identity for a more connected campus
                experience.
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="scroll-mt-24 bg-[#F1EDE2] px-6 py-20 sm:px-10 lg:px-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1440px]">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#B58A39]" />

                  <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#8B733F]">
                    Getting started
                  </p>
                </div>

                <h2 className="mt-5 font-serif text-4xl leading-tight text-[#103B2E] sm:text-5xl">
                  Simple from the start.
                </h2>
              </div>

              <p className="max-w-md text-sm leading-7 text-[#68665B]">
                A straightforward path from registration to your own
                role-specific campus experience.
              </p>
            </div>

            <div className="mt-14 grid border-y border-[#CFC9B9] md:grid-cols-3">
              {steps.map((step, index) => (
                <article
                  key={step.number}
                  className={`py-8 md:px-7 lg:py-10 ${
                    index !== 0
                      ? "border-t border-[#CFC9B9] md:border-l md:border-t-0"
                      : ""
                  } ${index === 0 ? "md:pl-0" : ""}`}
                >
                  <span className="font-serif text-4xl text-[#B58A39]">
                    {step.number}
                  </span>

                  <h3 className="mt-7 font-serif text-2xl text-[#103B2E]">
                    {step.title}
                  </h3>

                  <p className="mt-3 max-w-[320px] text-[12px] leading-6 text-[#68665B]">
                    {step.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-[#F8F5EC] px-6 py-20 sm:px-10 lg:px-16 lg:py-24">
          <div className="mx-auto max-w-[1440px] border-y border-[#CFC9B9] py-14 text-center sm:py-20">
            <div className="mx-auto flex max-w-3xl flex-col items-center">
              <BrandMark />

              <p className="mt-7 text-[10px] font-semibold uppercase tracking-[2px] text-[#8B733F]">
                CampusFlow
              </p>

              <h2 className="mt-4 font-serif text-4xl leading-tight text-[#103B2E] sm:text-5xl lg:text-6xl">
                One college.
                <br />
                <span className="italic text-[#B58A39]">
                  One connected campus.
                </span>
              </h2>

              <p className="mt-5 max-w-lg text-sm leading-7 text-[#68665B]">
                Bring your campus experience into one place.
              </p>

              <Link
                to="/register"
                className={`${primaryAction} mt-8`}
              >
                Join CampusFlow
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#DCD8CB] bg-[#F1EDE2] px-6 py-8 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="flex items-center gap-3">
            <BrandMark small />

            <div>
              <span className="block font-serif text-lg font-bold text-[#103B2E]">
                Campus<span className="text-[#B58A39]">Flow</span>
              </span>

              <span className="block text-[8px] uppercase tracking-[1.8px] text-[#817B6C]">
                Your connected campus
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-6 text-[11px] font-medium text-[#625F54]">
            <Link to="/login" className="transition-colors hover:text-[#B58A39]">
              Sign in
            </Link>

            <Link to="/register" className="transition-colors hover:text-[#B58A39]">
              Register
            </Link>

            <a
              href="https://vercet.in"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#B58A39]"
            >
              SI Agent
            </a>
          </div>

          <p className="text-[10px] text-[#817B6C]">
            © 2026 CampusFlow. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}