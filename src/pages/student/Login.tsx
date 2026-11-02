// src/pages/student/Login.tsx

import { useState, type FormEvent } from "react";

import {
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  LoaderCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

import "../../styles/auth.css";

interface LoginLocationState {
  from?: {
    pathname?: string;
  };
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const routeState =
    location.state as LoginLocationState | null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Authenticate using Supabase Auth.
      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (authError || !data.user) {
        throw new Error(
          "Invalid email or password. Please try again.",
        );
      }

      // Retrieve the authenticated user's database profile.
      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select(
            "id, role, account_status, verification_reason",
          )
          .eq("id", data.user.id)
          .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();

        throw new Error(
          "Your CampusFlow profile could not be found. Contact administration.",
        );
      }

      // Prevent restricted accounts from accessing the portal.
      if (profile.account_status !== "active") {
        await supabase.auth.signOut();

        throw new Error(
          profile.verification_reason ||
            "Your account is currently restricted. Please contact college administration.",
        );
      }

      // Determine the correct portal.
      const isStudent = profile.role === "student";

      if (
        !isStudent &&
        ![
          "admin",
          "faculty",
          "hackathon-head",
          "resource-manager",
          "verification-admin",
        ].includes(profile.role)
      ) {
        await supabase.auth.signOut();

        throw new Error(
          "Your account does not have an authorized CampusFlow role.",
        );
      }

      const defaultDestination = isStudent
        ? "/student/dashboard"
        : "/admin/overview";

      const requestedPath =
        routeState?.from?.pathname;

      const destination =
        requestedPath &&
        (isStudent
          ? requestedPath.startsWith("/student")
          : requestedPath.startsWith("/admin"))
          ? requestedPath
          : defaultDestination;

      navigate(destination, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-[#FAF8F5] dark:bg-[#100E0C] lg:flex-row">

      {/* LEFT — LOGIN FORM */}
      <section className="auth-form-panel flex min-h-screen w-full flex-col items-center justify-center px-5 py-10 sm:px-10 lg:w-[44%] lg:px-12">
        <div className="w-full max-w-[430px]">

          {/* Brand */}
          <Link
            to="/"
            className="mb-10 inline-flex items-center gap-3"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F36B21] text-white shadow-md shadow-orange-900/15">
              <GraduationCap size={25} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                CampusFlow
              </h1>

              <p className="text-[10px] tracking-[1.5px] text-slate-400">
                YOUR CAMPUS. CONNECTED.
              </p>
            </div>
          </Link>

          {/* Heading */}
          <div className="mb-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF1E7] text-[#C95B1D] dark:bg-[#302014] dark:text-orange-300">
              <LockKeyhole size={23} />
            </div>

            <p className="text-xs font-bold uppercase tracking-[1.6px] text-[#C95B1D] dark:text-orange-300">
              WELCOME BACK
            </p>

            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Sign into your account
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Your campus, learning and opportunities are waiting for you.
            </p>
          </div>

          {/* Login Form */}
          <form
            onSubmit={handleLogin}
            className="space-y-5"
          >
            <label className="block">
              <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email address
              </span>

              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter your registered email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  className="min-h-12 w-full rounded-xl border border-[#E7DED6] bg-white pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-[#D97745] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                />
              </div>
            </label>

            <label className="block">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </span>

                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#A84916] transition hover:text-[#DD5711] dark:text-orange-300"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  className="min-h-12 w-full rounded-xl border border-[#E7DED6] bg-white px-3 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-[#D97745] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((value) => !value)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 transition hover:text-slate-700 dark:hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </label>

            {/* Leather Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="auth-leather-button mt-3 flex min-h-14 w-full items-center justify-center gap-2 px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  LOGIN
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {/* Security Information */}
          <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#F0DFD1] bg-[#FFF5ED] p-4 dark:border-[#493020] dark:bg-[#21160F]">
            <ShieldCheck
              size={18}
              className="mt-0.5 shrink-0 text-[#B85A25] dark:text-orange-300"
            />

            <div>
              <p className="text-xs font-bold text-[#754021] dark:text-orange-200">
                Secure account authentication
              </p>

              <p className="mt-1 text-[11px] leading-relaxed text-[#906F5B] dark:text-zinc-300">
                CampusFlow uses Supabase authentication to securely
                manage your account and sessions.
              </p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-700"
            >
              {error}
            </div>
          )}

          {/* Register Link */}
          <p className="mt-8 text-center text-xs text-slate-500">
            Don't have a student account?{" "}
            <Link
              to="/register"
              className="font-bold text-[#A84916] transition hover:text-[#DD5711] dark:text-orange-300"
            >
              Register
            </Link>
          </p>

          <p className="mt-8 text-center text-[10px] text-slate-400">
            © 2026 CampusFlow · Your campus. Connected.
          </p>
        </div>
      </section>

      {/* RIGHT — VISUAL PANEL */}
      <aside className="auth-visual-panel relative hidden flex-1 flex-col justify-between overflow-hidden p-10 text-white lg:flex xl:p-14">
        <div className="auth-scene-orb" />
        <div className="auth-scene-water" />
        <div className="auth-scene-stone" />

        {/* Brand */}
        <Link
          to="/"
          className="relative z-10 inline-flex items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/30 bg-white/15 backdrop-blur-sm">
            <GraduationCap size={25} />
          </div>

          <div>
            <span className="block text-xl font-bold tracking-tight">
              CampusFlow
            </span>

            <span className="text-[10px] tracking-[1.5px] text-white/75">
              YOUR CAMPUS. CONNECTED.
            </span>
          </div>
        </Link>

        {/* Visual Copy */}
        <div className="auth-visual-copy relative z-10 max-w-xl">
          <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-[1.7px] backdrop-blur-sm">
            THE CAMPUS EXPERIENCE
          </span>

          <h2 className="mt-6 text-4xl font-bold leading-[1.12] tracking-tight xl:text-5xl">
            One campus.
            <br />
            Endless possibilities.
          </h2>

          <p className="mt-5 max-w-md text-sm leading-7 text-white/85">
            Discover campus opportunities, stay updated, raise issues,
            explore cybersecurity and make the most of your college life.
          </p>

          <div className="mt-8 flex items-center gap-3">
            <div className="flex -space-x-2">
              {["A", "S", "M", "R"].map((letter) => (
                <div
                  key={letter}
                  className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/70 bg-[#6C8F72] text-[10px] font-bold text-white shadow-sm"
                >
                  {letter}
                </div>
              ))}
            </div>

            <span className="text-xs text-white/85">
              Built for your campus community
            </span>
          </div>
        </div>

        <p className="relative z-10 text-[10px] text-white/65">
          © 2026 CampusFlow · Student ecosystem
        </p>
      </aside>
    </main>
  );
}