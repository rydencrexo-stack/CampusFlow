import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

export default function DirectorLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError("Enter your Director email and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (authError || !data.user) {
        throw new Error("Invalid Director login credentials.");
      }

      const { data: directorProfile, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, role, account_status")
          .eq("id", data.user.id)
          .single();

      if (profileError || !directorProfile) {
        await supabase.auth.signOut();
        throw new Error("Director account profile was not found.");
      }

      if (
        directorProfile.role !== "director" ||
        directorProfile.account_status !== "active"
      ) {
        await supabase.auth.signOut();

        throw new Error(
          "This account is not authorized to access the Director Console."
        );
      }

      navigate("/director/dashboard", { replace: true });
    } catch (err) {
      console.error("Director authentication error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F3EAE1] px-4 py-10 dark:bg-[#09090B]">
      <section className="w-full max-w-[440px] overflow-hidden rounded-3xl border border-[#E9DBCE] bg-[#FFF9F2] shadow-[0_20px_70px_rgba(56,42,34,0.09)] dark:border-[#303036] dark:bg-[#141416]">

        {/* HEADER */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#172554] via-[#17334D] to-[#164E63] px-6 py-8 text-white sm:px-9">
          <div className="absolute -right-12 -top-20 h-52 w-52 rounded-full border-[28px] border-white/[0.06]" />
          <div className="absolute -bottom-24 -left-12 h-48 w-48 rounded-full border-[25px] border-cyan-200/[0.07]" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
              <GraduationCap size={27} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                CampusFlow
              </h1>
              <p className="text-[10px] tracking-[1.8px] text-white/65">
                DIRECTOR ACCESS
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-9">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/10">
              <ShieldCheck size={24} />
            </div>

            <p className="text-[10px] font-bold uppercase tracking-[2px] text-cyan-200">
              RESTRICTED PORTAL
            </p>

            <h2 className="mt-2 text-2xl font-extrabold">
              Director Console
            </h2>

            <p className="mt-2 text-xs leading-6 text-white/75">
              Authorized access to institutional account oversight
              and campus administration insights.
            </p>
          </div>
        </div>

        {/* LOGIN FORM */}
        <div className="p-6 sm:p-9">
          <form onSubmit={handleLogin} className="space-y-5">

            <label className="block">
              <span className="mb-2 block text-xs font-bold text-[#49372C] dark:text-slate-200">
                Director email
              </span>

              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#938174]"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter authorized email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  className="min-h-12 w-full rounded-xl border border-[#E5D8CC] bg-white pl-10 pr-3 text-sm text-[#382A22] outline-none transition placeholder:text-[#B5A496] focus:border-[#B96F3E] focus:ring-4 focus:ring-orange-500/10 dark:border-[#383036] dark:bg-[#1C1C1F] dark:text-white"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-bold text-[#49372C] dark:text-slate-200">
                Password
              </span>

              <div className="relative">
                <LockKeyhole
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#938174]"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="min-h-12 w-full rounded-xl border border-[#E5D8CC] bg-white pl-10 pr-12 text-sm text-[#382A22] outline-none transition placeholder:text-[#B5A496] focus:border-[#B96F3E] focus:ring-4 focus:ring-orange-500/10 dark:border-[#383036] dark:bg-[#1C1C1F] dark:text-white"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#938174] hover:text-[#49372C] dark:hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#263F56] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1B3045] focus:outline-none focus:ring-4 focus:ring-blue-900/15 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Authenticating...
                </>
              ) : (
                <>
                  Access Director Console
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {/* SECURITY NOTE */}
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#E9DBCE] bg-[#F8F0E8] p-4 dark:border-[#303036] dark:bg-[#191C22]">
            <ShieldCheck
              size={17}
              className="mt-0.5 shrink-0 text-[#A85E32] dark:text-orange-300"
            />

            <p className="text-[10px] leading-relaxed text-[#756253] dark:text-slate-400">
              Access is restricted to the active Director account.
              Your authorization is checked against the CampusFlow
              database.
            </p>
          </div>

          <div className="mt-7 text-center">
            <Link
              to="/"
              className="text-xs font-semibold text-[#A85E32] transition hover:text-[#8E4D2D] dark:text-orange-300"
            >
              Return to CampusFlow home
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}