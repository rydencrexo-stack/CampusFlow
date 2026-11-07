import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Laptop,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import ProfileAvatar from "../../components/ProfileAvatar";

function SettingsSectionHeader({
  title,
  subtitle,
  icon: Icon,
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
        <Icon size={19} />
      </div>

      <div>
        <h2 className="text-sm font-bold text-[#382A22] dark:text-white">
          {title}
        </h2>

        <p className="mt-1 text-xs text-[#88776A] dark:text-slate-400">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();

  const { user, profile, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [countdownActive, setCountdownActive] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(10);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const countdownTimeout = useRef<number | null>(null);
  const countdownInterval = useRef<number | null>(null);

  const fullName = [
    profile?.first_name,
    profile?.middle_name,
    profile?.last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const displayName =
    fullName || user?.email?.split("@")[0] || "CampusFlow User";

  const roleLabel =
    profile?.role === "student"
      ? "Student account"
      : "Administrator";

  const profilePath =
    profile?.role === "student"
      ? "/student/profile"
      : "/admin/profile";

  // Clean up both countdown timers.
  function clearCountdown() {
    if (countdownTimeout.current !== null) {
      window.clearTimeout(countdownTimeout.current);
      countdownTimeout.current = null;
    }

    if (countdownInterval.current !== null) {
      window.clearInterval(countdownInterval.current);
      countdownInterval.current = null;
    }
  }

  // Prevent timers from continuing after leaving Settings.
  useEffect(() => {
    return () => {
      if (countdownTimeout.current !== null) {
        window.clearTimeout(countdownTimeout.current);
      }

      if (countdownInterval.current !== null) {
        window.clearInterval(countdownInterval.current);
      }
    };
  }, []);

  async function executeSignOut() {
    if (signingOut) return;

    clearCountdown();

    setSigningOut(true);
    setCountdownActive(false);
    setError("");

    try {
      await signOut();

      navigate("/login", { replace: true });
    } catch (err) {
      console.error("CampusFlow sign-out failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign out. Please try again."
      );

      setSigningOut(false);
      setCountdownActive(false);
    }
  }

  // Start a 10-second sign-out countdown.
  function startCountdown() {
    if (signingOut) return;

    clearCountdown();

    setError("");
    setCountdownSeconds(10);
    setCountdownActive(true);

    countdownInterval.current = window.setInterval(() => {
      setCountdownSeconds((current) => Math.max(0, current - 1));
    }, 1000);

    countdownTimeout.current = window.setTimeout(() => {
      void executeSignOut();
    }, 10000);
  }

  // Cancel an active countdown.
  function cancelCountdown() {
    clearCountdown();

    setCountdownActive(false);
    setCountdownSeconds(10);
    setError("");
  }

  function handleSignOutAction() {
    if (signingOut) return;

    if (countdownActive) {
      cancelCountdown();
      return;
    }

    startCountdown();
  }

  return (
    <main className="min-h-full bg-[#F3EAE1] px-3 py-5 dark:bg-[#09090B] sm:px-6 sm:py-7 lg:px-8">
      <div className="mx-auto w-full max-w-[1100px] space-y-6">

        {/* PAGE HEADER */}
        <header className="text-center sm:text-left">
          <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#B96F3E] dark:text-orange-300">
            PERSONAL WORKSPACE
          </p>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#382A22] dark:text-white sm:text-3xl">
            Settings
          </h1>

          <p className="mt-2 text-sm text-[#85766B] dark:text-slate-400">
            Manage your CampusFlow appearance, account and preferences.
          </p>
        </header>

        {/* ACCOUNT PROFILE */}
        <section className="overflow-hidden rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] shadow-sm dark:border-[#303036] dark:bg-[#141416]">
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">

            <div className="flex items-center gap-4">
              <ProfileAvatar
                size="xl"
                accent={profile?.role === "student" ? "blue" : "teal"}
              />

              <div className="min-w-0">
                <h2 className="break-words text-lg font-bold text-[#382A22] dark:text-white">
                  {displayName}
                </h2>

                <p className="mt-1 break-all text-xs text-[#88776A] dark:text-slate-400">
                  {user?.email ?? "No email available"}
                </p>

                <span className="mt-2 inline-flex rounded-full bg-[#F0E2D4] px-3 py-1 text-[10px] font-bold text-[#79543B] dark:bg-[#302116] dark:text-orange-200">
                  {roleLabel}
                </span>
              </div>
            </div>

            <div className="flex-1" />

            <button
              type="button"
              onClick={() => navigate(profilePath)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#E5D5C6] bg-white px-4 text-xs font-bold text-[#604735] transition hover:bg-[#F8F0E8] dark:border-[#383036] dark:bg-[#1C1C1F] dark:text-slate-200 dark:hover:bg-[#27272A]"
            >
              View profile
              <ArrowRight size={15} />
            </button>
          </div>
        </section>

        {/* SETTINGS GRID */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

          {/* APPEARANCE */}
          <section className="overflow-hidden rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] shadow-sm dark:border-[#303036] dark:bg-[#141416]">

            <div className="border-b border-[#EEE3D9] p-5 dark:border-[#27272A] sm:p-6">
              <SettingsSectionHeader
                title="Appearance"
                subtitle="Customize the look of CampusFlow"
                icon={Laptop}
              />
            </div>

            <div className="space-y-5 p-5 sm:p-6">

              {/* THEME PREVIEW */}
              <div className="grid grid-cols-2 gap-3">

                <button
                  type="button"
                  onClick={() => {
                    if (isDark) toggleTheme();
                  }}
                  className={`rounded-xl border-2 p-3 text-left transition ${
                    !isDark
                      ? "border-[#C18A60] bg-[#F7EBDD]"
                      : "border-[#E9DBCE] bg-white hover:bg-[#F8F0E8] dark:border-[#303036] dark:bg-[#191C22]"
                  }`}
                  aria-pressed={!isDark}
                >
                  <div className="mb-3 flex h-16 items-center justify-center gap-1 rounded-lg bg-[#EBDCCB]">
                    <div className="h-10 w-7 rounded-md bg-[#FFF9F2]" />
                    <div className="h-10 w-14 space-y-1 rounded-md bg-[#FFF9F2] p-2">
                      <div className="h-1 rounded bg-[#D6B99D]" />
                      <div className="h-1 rounded bg-[#D6B99D]" />
                      <div className="h-1 w-2/3 rounded bg-[#D6B99D]" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#382A22] dark:text-white">
                      Light theme
                    </span>

                    {!isDark && (
                      <CheckCircle2
                        size={15}
                        className="text-[#B96F3E]"
                      />
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!isDark) toggleTheme();
                  }}
                  className={`rounded-xl border-2 p-3 text-left transition ${
                    isDark
                      ? "border-[#C18A60] bg-[#302116]"
                      : "border-[#E9DBCE] bg-white hover:bg-[#F8F0E8] dark:border-[#303036] dark:bg-[#191C22]"
                  }`}
                  aria-pressed={isDark}
                >
                  <div className="mb-3 flex h-16 items-center justify-center gap-1 rounded-lg bg-[#171719]">
                    <div className="h-10 w-7 rounded-md bg-[#303036]" />
                    <div className="h-10 w-14 space-y-1 rounded-md bg-[#303036] p-2">
                      <div className="h-1 rounded bg-[#63636B]" />
                      <div className="h-1 rounded bg-[#63636B]" />
                      <div className="h-1 w-2/3 rounded bg-[#63636B]" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#382A22] dark:text-white">
                      Dark theme
                    </span>

                    {isDark && (
                      <CheckCircle2
                        size={15}
                        className="text-orange-300"
                      />
                    )}
                  </div>
                </button>
              </div>

              {/* THEME SWITCH */}
              <div className="flex items-center justify-between gap-4 rounded-xl bg-[#F8F0E8] p-4 dark:bg-[#191C22]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#A85E32] dark:bg-[#29272B] dark:text-orange-300">
                    {isDark ? (
                      <Moon size={18} />
                    ) : (
                      <Sun size={18} />
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-bold text-[#49372C] dark:text-white">
                      Theme preference
                    </p>

                    <p className="mt-1 text-[10px] text-[#88776A] dark:text-slate-400">
                      Currently using {isDark ? "dark" : "light"} mode
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isDark}
                  onClick={toggleTheme}
                  aria-label="Toggle dark mode"
                  className={`relative inline-flex h-8 w-[58px] shrink-0 items-center rounded-full p-1 transition-colors ${
                    isDark ? "bg-[#B96F3E]" : "bg-[#D6C2B0]"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full bg-white shadow transition-transform ${
                      isDark ? "translate-x-[26px]" : "translate-x-0"
                    }`}
                  >
                    {isDark ? (
                      <Moon size={13} className="text-[#A85E32]" />
                    ) : (
                      <Sun size={13} className="text-amber-500" />
                    )}
                  </span>
                </button>
              </div>

              <p className="text-[10px] leading-relaxed text-[#938174] dark:text-slate-500">
                Your appearance preference is automatically saved on this device.
              </p>
            </div>
          </section>

          {/* ACCOUNT & SECURITY */}
          <section className="overflow-hidden rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] shadow-sm dark:border-[#303036] dark:bg-[#141416]">

            <div className="border-b border-[#EEE3D9] p-5 dark:border-[#27272A] sm:p-6">
              <SettingsSectionHeader
                title="Account & security"
                subtitle="Manage your profile and account"
                icon={ShieldCheck}
              />
            </div>

            {/* PROFILE LINK */}
            <button
              type="button"
              onClick={() => navigate(profilePath)}
              className="flex min-h-[76px] w-full items-center gap-3 px-5 text-left transition hover:bg-[#F8F0E8] dark:hover:bg-[#1C1C1F] sm:px-6"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
                <UserRound size={18} />
              </div>

              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-[#49372C] dark:text-slate-100">
                  My profile
                </span>

                <span className="mt-1 block text-[10px] text-[#88776A] dark:text-slate-400">
                  Personal and academic information
                </span>
              </span>

              <ChevronRight
                size={17}
                className="shrink-0 text-[#A18F80]"
              />
            </button>

            <div className="border-t border-[#EEE3D9] dark:border-[#27272A]" />

            {/* NOTIFICATIONS */}
            <div className="flex min-h-[76px] items-center gap-3 px-5 sm:px-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
                <Bell size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#49372C] dark:text-slate-100">
                  Notifications
                </p>

                <p className="mt-1 text-[10px] leading-relaxed text-[#88776A] dark:text-slate-400">
                  Per-user notification preferences are not yet available.
                </p>
              </div>
            </div>

            <div className="border-t border-[#EEE3D9] dark:border-[#27272A]" />

            {/* HELP */}
            <div className="flex min-h-[76px] items-center gap-3 px-5 sm:px-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
                <CircleHelp size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#49372C] dark:text-slate-100">
                  Help & support
                </p>

                <p className="mt-1 text-[10px] leading-relaxed text-[#88776A] dark:text-slate-400">
                  For account access or verification concerns, contact your college administration.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* SIGN OUT */}
        <section className="overflow-hidden rounded-2xl border border-[#EBD3C9] bg-[#FFF9F2] shadow-sm dark:border-red-950 dark:bg-[#141416]">

          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FBEAE5] text-[#C25342] dark:bg-red-950/40 dark:text-red-300">
                <LogOut size={19} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#49372C] dark:text-white">
                  Sign out
                </h2>

                <p className="mt-1 text-[10px] leading-relaxed text-[#88776A] dark:text-slate-400">
                  End your current CampusFlow session on this device.
                </p>
              </div>
            </div>

            <div className="flex-1" />

            <button
              type="button"
              onClick={handleSignOutAction}
              disabled={signingOut}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                countdownActive
                  ? "border border-[#E7B4A9] bg-[#FBEAE5] text-[#B84B3B] hover:bg-[#F5DFD8] dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                  : "bg-[#C95B4B] text-white hover:bg-[#AE483A]"
              }`}
            >
              {signingOut ? (
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Signing out...
                </span>
              ) : countdownActive ? (
                <>
                  <X size={15} />
                  Cancel sign out
                </>
              ) : (
                <>
                  <LogOut size={15} />
                  Sign out
                </>
              )}
            </button>
          </div>

          {/* COUNTDOWN */}
          {countdownActive && (
            <div className="border-t border-[#EBD3C9] bg-[#FBEAE5] px-5 py-4 dark:border-red-950 dark:bg-red-950/20 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#A94437] dark:text-red-300">
                    Sign-out scheduled
                  </p>

                  <p className="mt-1 text-[10px] text-[#9D6A5D] dark:text-red-300/70">
                    Your session will end automatically. Cancel to stay signed in.
                  </p>
                </div>

                <div className="flex h-11 min-w-11 items-center justify-center rounded-xl bg-white px-3 text-lg font-extrabold tabular-nums text-[#C25342] shadow-sm dark:bg-[#2B1717] dark:text-red-300">
                  {countdownSeconds}s
                </div>
              </div>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EBD3C9] dark:bg-red-950">
                <div
                  className="h-full rounded-full bg-[#C95B4B] transition-[width] duration-1000 ease-linear"
                  style={{
                    width: `${(countdownSeconds / 10) * 100}%`,
                  }}
                />
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="border-t border-red-200 bg-red-50 px-5 py-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
            >
              {error}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="flex items-center justify-center gap-2 pb-3 text-[10px] text-[#938174] dark:text-slate-500">
          <CheckCircle2 size={13} />
          CampusFlow · Account settings
        </footer>
      </div>
    </main>
  );
}