import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

export default function ResetPassword() {

  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted && session) {
        setHasSession(true);
        setChecking(false);
      }
    });

    async function checkSession() {
      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (!mounted) return;

      if (sessionError || !data.session) {
        setHasSession(false);
      } else {
        setHasSession(true);
      }

      setChecking(false);
    }

    void checkSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (!hasSession) {
      setError("Your recovery session has expired. Request a new link.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      setError(
        "Include an uppercase letter, lowercase letter, number and special character.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error: updateError } =
        await supabase.auth.updateUser({
          password,
        });

      if (updateError) {
        throw updateError;
      }

      setUpdated(true);

      // End the session so the user signs in using the new password.
      await supabase.auth.signOut();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your password.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F6FA] px-4 py-8">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
          {updated ? (
            <ShieldCheck size={28} />
          ) : (
            <LockKeyhole size={28} />
          )}
        </div>

        {checking ? (
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Verifying your recovery session...
            </p>
          </div>
        ) : updated ? (
          <>
            <h1 className="mt-5 text-center text-2xl font-bold text-slate-900">
              Password updated!
            </h1>

            <p className="mt-3 text-center text-sm leading-relaxed text-slate-500">
              Your CampusFlow password has been changed successfully.
              Sign in using your new password.
            </p>

            <Link
              to="/login"
              className="mt-7 flex min-h-12 w-full items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Continue to login
            </Link>
          </>
        ) : !hasSession ? (
          <>
            <h1 className="mt-5 text-center text-2xl font-bold text-slate-900">
              Recovery link unavailable
            </h1>

            <p className="mt-3 text-center text-sm leading-relaxed text-slate-500">
              Your recovery session could not be verified. The link may
              have expired or already been used.
            </p>

            <Link
              to="/forgot-password"
              className="mt-7 flex min-h-12 w-full items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Request a new recovery link
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-center text-2xl font-bold text-slate-900">
              Set a new password
            </h1>

            <p className="mt-2 text-center text-sm text-slate-500">
              Choose a strong password for your CampusFlow account.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  New password
                </span>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    maxLength={64}
                    required
                    className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3 pr-11 text-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400"
                  >
                    {showPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Confirm new password
                </span>

                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    maxLength={64}
                    required
                    className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3 pr-11 text-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
              </label>

              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Use at least 8 characters, including uppercase,
                  lowercase, a number and a special character.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
              >
                {loading ? "Updating password..." : "Update password"}
              </button>
            </form>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-xs leading-relaxed text-red-700"
              >
                {error}
              </div>
            )}
          </>
        )}

        <div className="mt-6 border-t border-slate-100 pt-5">
          <Link
            to="/login"
            className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 transition hover:text-teal-700"
          >
            <ArrowLeft size={15} />
            Back to login
          </Link>
        </div>
      </div>
    </main>
  );
}