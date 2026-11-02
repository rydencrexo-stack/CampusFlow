import { useState } from "react";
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
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import ProfileAvatar from "../../components/ProfileAvatar";

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const fullName = [profile?.first_name, profile?.middle_name, profile?.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();

  const displayName = fullName || user?.email?.split("@")[0] || "CampusFlow User";
  const roleLabel = profile?.role === "student" ? "Student account" : "Administrator";

  async function handleSignOut() {
    if (signingOut) return;

    const confirmed = window.confirm("Are you sure you want to sign out of CampusFlow?");
    if (!confirmed) return;

    setSigningOut(true);
    setError("");

    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("CampusFlow sign-out failed:", err);
      setError(err instanceof Error ? err.message : "Unable to sign out. Please try again.");
      setSigningOut(false);
    }
  }

  return (
    <main className="min-h-full bg-[#F4F6FA] px-4 py-6 sm:px-6 lg:px-8 dark:bg-[#0b1220]">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[1.5px] text-blue-600 dark:text-blue-400">
            ACCOUNT PREFERENCES
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Settings
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Manage your CampusFlow appearance, account and session.
          </p>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <ProfileAvatar size="xl" accent={profile?.role === "student" ? "blue" : "teal"} />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-bold text-slate-900 dark:text-white">{displayName}</h2>
              <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">{user?.email ?? "No email available"}</p>
              <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {roleLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate(profile?.role === "student" ? "/student/profile" : "/admin/profile")}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              View profile <ArrowRight size={14} />
            </button>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300">
                <Laptop size={19} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Appearance</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Choose how CampusFlow looks on this device.</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {isDark ? <Moon size={18} /> : <Sun size={18} />}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Theme</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Currently using {isDark ? "dark" : "light"} mode.</p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              onClick={toggleTheme}
              className={`relative inline-flex h-8 w-[58px] shrink-0 items-center rounded-full p-1 transition-colors ${isDark ? "bg-blue-600" : "bg-slate-300"}`}
              aria-label="Toggle dark mode"
            >
              <span className={`flex h-6 w-6 items-center justify-center rounded-full bg-white shadow transition-transform ${isDark ? "translate-x-[26px]" : "translate-x-0"}`}>
                {isDark ? <Moon size={13} className="text-blue-600" /> : <Sun size={13} className="text-amber-500" />}
              </span>
            </button>
          </div>

          <div className="border-t border-slate-100 px-5 py-3 dark:border-slate-800 sm:px-6">
            <p className="text-[11px] text-slate-400">Your theme preference is saved on this device.</p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300">
                <ShieldCheck size={19} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Account & security</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Review your account details and profile information.</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(profile?.role === "student" ? "/student/profile" : "/admin/profile")}
            className="flex min-h-[60px] w-full items-center gap-3 px-5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-6"
          >
            <UserRound size={18} className="text-slate-400" />
            <span className="flex-1">
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">My profile</span>
              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">Personal and academic information</span>
            </span>
            <ChevronRight size={17} className="text-slate-400" />
          </button>

          <div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-start gap-3">
              <Bell size={17} className="mt-0.5 text-slate-400" />
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Notifications</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Notification preferences will be configurable here when per-user notification settings are added.</p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-start gap-3">
              <CircleHelp size={17} className="mt-0.5 text-slate-400" />
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Help & support</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">For account access or verification concerns, contact your college administration.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm dark:border-red-950 dark:bg-slate-900 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300">
              <LogOut size={19} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Sign out</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">End your current CampusFlow session on this device.</p>
            </div>
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {signingOut ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <LogOut size={16} />
            )}
            {signingOut ? "Signing out..." : "Sign out of CampusFlow"}
          </button>
        </section>

        <div className="flex items-center justify-center gap-2 pb-3 text-[10px] text-slate-400">
          <CheckCircle2 size={13} /> CampusFlow · Account settings
        </div>
      </div>
    </main>
  );
}
