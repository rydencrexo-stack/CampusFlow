
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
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

  const [countdownActive, setCountdownActive] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  const countdownTimeout = useRef<number | null>(null);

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

  function clearCountdown() {
    if (countdownTimeout.current !== null) {
      window.clearTimeout(countdownTimeout.current);
      countdownTimeout.current = null;
    }
  }

  useEffect(() => {
    return () => clearCountdown();
  }, []);

  async function executeSignOut() {
    if (signingOut) return;

    setSigningOut(true);
    setError("");

    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("CampusFlow sign-out failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign out. Please try again.",
      );

      setSigningOut(false);
      setCountdownActive(false);
    }
  }

  function handleCountdownChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    if (signingOut) return;

    const checked = event.currentTarget.checked;

    clearCountdown();
    setError("");
    setCountdownActive(checked);

    if (!checked) {
      return;
    }

    countdownTimeout.current = window.setTimeout(() => {
      countdownTimeout.current = null;
      void executeSignOut();
    }, 10000);
  }

  return (
    <main className="min-h-full bg-[#F4F6FA] px-4 py-6 sm:px-6 lg:px-8 dark:bg-[#0b1220]">
      <div className="mx-auto w-full max-w-5xl space-y-6">

        {/* Page Header */}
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

        {/* Account Profile */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <ProfileAvatar
              size="xl"
              accent={profile?.role === "student" ? "blue" : "teal"}
            />

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-bold text-slate-900 dark:text-white">
                {displayName}
              </h2>

              <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
                {user?.email ?? "No email available"}
              </p>

              <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {roleLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate(
                  profile?.role === "student"
                    ? "/student/profile"
                    : "/admin/profile",
                )
              }
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              View profile <ArrowRight size={14} />
            </button>
          </div>
        </section>

        {/* Appearance */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300">
                <Laptop size={19} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Appearance
                </h2>

                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Choose how CampusFlow looks on this device.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {isDark ? <Moon size={18} /> : <Sun size={18} />}
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Theme
                </p>

                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Currently using {isDark ? "dark" : "light"} mode.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              onClick={toggleTheme}
              className={`relative inline-flex h-8 w-[58px] shrink-0 items-center rounded-full p-1 transition-colors ${
                isDark ? "bg-blue-600" : "bg-slate-300"
              }`}
              aria-label="Toggle dark mode"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full bg-white shadow transition-transform ${
                  isDark ? "translate-x-[26px]" : "translate-x-0"
                }`}
              >
                {isDark ? (
                  <Moon size={13} className="text-blue-600" />
                ) : (
                  <Sun size={13} className="text-amber-500" />
                )}
              </span>
            </button>
          </div>

          <div className="border-t border-slate-100 px-5 py-3 dark:border-slate-800 sm:px-6">
            <p className="text-[11px] text-slate-400">
              Your theme preference is saved on this device.
            </p>
          </div>
        </section>

        {/* Account and Security */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300">
                <ShieldCheck size={19} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Account &amp; security
                </h2>

                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Review your account details and profile information.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate(
                profile?.role === "student"
                  ? "/student/profile"
                  : "/admin/profile",
              )
            }
            className="flex min-h-[60px] w-full items-center gap-3 px-5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-6"
          >
            <UserRound size={18} className="text-slate-400" />

            <span className="flex-1">
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                My profile
              </span>

              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                Personal and academic information
              </span>
            </span>

            <ChevronRight size={17} className="text-slate-400" />
          </button>

          <div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-start gap-3">
              <Bell size={17} className="mt-0.5 text-slate-400" />

              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Notifications
                </p>

                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Notification preferences will be configurable here when
                  per-user notification settings are added.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
            <div className="flex items-start gap-3">
              <CircleHelp size={17} className="mt-0.5 text-slate-400" />

              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Help &amp; support
                </p>

                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  For account access or verification concerns, contact your
                  college administration.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Sign Out */}
        <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm dark:border-red-950 dark:bg-slate-900 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300">
              <LogOut size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Sign out
              </h2>

              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                End your current CampusFlow session on this device.
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* Original timed undo button design */}
          <StyledWrapper>
            <div className="undo-action-container">
              <input
                type="checkbox"
                id="timed-undo-checkbox"
                className="undo-checkbox"
                checked={countdownActive}
                onChange={handleCountdownChange}
                disabled={signingOut}
              />

              <label
                htmlFor="timed-undo-checkbox"
                className="undo-button"
              >
                <span className="undo-icon-wrapper">
                  <svg
                    className="undo-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 14L4 9l5-5" />
                    <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
                  </svg>
                </span>

                <span className="label-wrapper">
                  <span className="label-delete">
                    {signingOut
                      ? "Signing out..."
                      : "Sign out of CampusFlow"}
                  </span>

                  <span className="label-cancel">
                    Cancel Sign Out
                  </span>
                </span>

                <span className="timer-wrapper">
                  <span className="timer-digits">
                    <span>10</span>
                    <span>9</span>
                    <span>8</span>
                    <span>7</span>
                    <span>6</span>
                    <span>5</span>
                    <span>4</span>
                    <span>3</span>
                    <span>2</span>
                    <span>1</span>
                  </span>
                </span>
              </label>
            </div>
          </StyledWrapper>
        </section>

        {/* Footer */}
        <div className="flex items-center justify-center gap-2 pb-3 text-[10px] text-slate-400">
          <CheckCircle2 size={13} />
          CampusFlow · Account settings
        </div>
      </div>
    </main>
  );
}

const StyledWrapper = styled.div`
  .undo-action-container {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 100%;
    margin-top: 20px;
    font-family:
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      Roboto,
      sans-serif;
  }

  .undo-checkbox {
    display: none;
  }

  .undo-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px 24px;
    background-color: #ef4444;
    border-radius: 9999px;
    cursor: pointer;
    user-select: none;
    overflow: hidden;
    transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.15);
  }

  .undo-button:hover {
    filter: brightness(1.05);
  }

  .undo-button:active {
    transform: scale(0.98);
  }

  .undo-checkbox:checked ~ .undo-button {
    background-color: rgba(239, 68, 68, 0.15);
    padding: 8px 12px 8px 8px;
  }

  .undo-icon-wrapper {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 0;
    height: 36px;
    background-color: #ef4444;
    border-radius: 9999px;
    opacity: 0;
    filter: blur(2px);
    transform: scale(0.5);
    transition: all 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.15);
    overflow: hidden;
  }

  .undo-icon {
    width: 20px;
    height: 20px;
    color: #ffffff;
    flex-shrink: 0;
  }

  .undo-checkbox:checked ~ .undo-button .undo-icon-wrapper {
    width: 36px;
    opacity: 1;
    filter: blur(0px);
    transform: scale(1);
  }

  .label-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 500;
    height: 28px;
  }

  .label-delete {
    color: #fafafa;
    white-space: nowrap;
    transition:
      opacity 0.25s ease,
      transform 0.25s ease,
      filter 0.25s ease;
  }

  .label-cancel {
    position: absolute;
    color: #ef4444;
    white-space: nowrap;
    opacity: 0;
    transform: translateY(10px) scale(0.85);
    filter: blur(2px);
    transition:
      opacity 0.3s ease,
      transform 0.3s ease,
      filter 0.3s ease;
  }

  .undo-checkbox:checked ~ .undo-button .label-delete {
    opacity: 0;
    transform: translateY(-10px) scale(0.85);
    filter: blur(2px);
    pointer-events: none;
    position: absolute;
  }

  .undo-checkbox:checked ~ .undo-button .label-cancel {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0px);
    position: relative;
  }

  .timer-wrapper {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 0;
    height: 32px;
    background-color: #ef4444;
    border-radius: 9999px;
    opacity: 0;
    filter: blur(2px);
    transform: scale(0.5);
    transition: all 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.15);
    overflow: hidden;
  }

  .undo-checkbox:checked ~ .undo-button .timer-wrapper {
    width: 42px;
    opacity: 1;
    filter: blur(0px);
    transform: scale(1);
  }

  .timer-digits {
    display: flex;
    flex-direction: column;
    align-items: center;
    height: 24px;
    line-height: 24px;
    font-size: 18px;
    font-weight: 500;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
    transform: translateY(0);
  }

  .timer-digits span {
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .undo-checkbox:checked ~ .undo-button .timer-digits {
    animation: countdownStep 10s cubic-bezier(0.25, 1, 0.5, 1) forwards;
  }

  .undo-checkbox:disabled ~ .undo-button {
    cursor: wait;
    opacity: 0.8;
  }

  @keyframes countdownStep {
    0%,
    9.2% {
      transform: translateY(0);
    }

    10%,
    19.2% {
      transform: translateY(-24px);
    }

    20%,
    29.2% {
      transform: translateY(-48px);
    }

    30%,
    39.2% {
      transform: translateY(-72px);
    }

    40%,
    49.2% {
      transform: translateY(-96px);
    }

    50%,
    59.2% {
      transform: translateY(-120px);
    }

    60%,
    69.2% {
      transform: translateY(-144px);
    }

    70%,
    79.2% {
      transform: translateY(-168px);
    }

    80%,
    89.2% {
      transform: translateY(-192px);
    }

    90%,
    100% {
      transform: translateY(-216px);
    }
  }

  @media (max-width: 480px) {
    .undo-button {
      max-width: 100%;
      padding-left: 20px;
      padding-right: 20px;
    }

    .label-wrapper {
      font-size: 16px;
    }
  }
`;
