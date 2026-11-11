
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { User } from "@supabase/supabase-js";

import { supabase } from "../lib/supabase";

export type CampusUserRole =
  | "student"
  | "admin"
  | "director"
  | "faculty"
  | "hackathon-head"
  | "resource-manager"
  | "verification-admin";

export interface CampusProfile {
  id: string;
  email: string | null;
  username: string | null;
  student_navigation_number: string | null;

  role: CampusUserRole;
  is_primary_admin: boolean;

  first_name: string;
  middle_name: string;
  last_name: string;

  phone: string | null;

  academic_year: "FY" | "SY" | "TY" | null;
  course: string | null;
  custom_course: string | null;

  profile_photo_path: string | null;
  college_id_file_path: string | null;

  verification_status: "pending" | "verified" | "rejected";
  verification_reason: string | null;

  account_status: "active" | "restricted" | "inactive";

  created_at: string;
  updated_at: string;
  last_seen: string | null;
  revoked_at: string | null;
}

interface RestrictionNotice {
  reason: string;
  expiresAt: number;
}

interface AuthContextValue {
  user: User | null;
  profile: CampusProfile | null;
  loading: boolean;

  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

interface AuthProviderProps {
  children: ReactNode;
}

const SIGN_OUT_COUNTDOWN_SECONDS = 10;
const PROFILE_POLL_INTERVAL_MS = 4000;

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CampusProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [restrictionNotice, setRestrictionNotice] =
    useState<RestrictionNotice | null>(null);

  const [countdown, setCountdown] = useState(
    SIGN_OUT_COUNTDOWN_SECONDS,
  );

  const signOutStarted = useRef(false);

  const fetchProfile = useCallback(
    async (userId: string): Promise<CampusProfile> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        throw new Error(
          `Unable to load your CampusFlow profile: ${error.message}`,
        );
      }

      return data as CampusProfile;
    },
    [],
  );

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error(error.message);
    }
  }, []);

  // Initial authentication and profile loading.
  useEffect(() => {
    let active = true;
    let requestVersion = 0;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentVersion = ++requestVersion;
      const nextUser = session?.user ?? null;

      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      void Promise.resolve().then(async () => {
        try {
          const nextProfile = await fetchProfile(nextUser.id);

          if (
            active &&
            requestVersion === currentVersion
          ) {
            setProfile(nextProfile);
          }
        } catch (error) {
          console.error("CampusFlow profile error:", error);

          if (
            active &&
            requestVersion === currentVersion
          ) {
            setProfile(null);
          }
        } finally {
          if (
            active &&
            requestVersion === currentVersion
          ) {
            setLoading(false);
          }
        }
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  // Monitor profile changes using Realtime and polling fallback.
  useEffect(() => {
    const userId = user?.id;

    if (!userId) return;

    let active = true;
    let requestRunning = false;

    const syncProfile = async () => {
      if (!active || requestRunning) return;

      requestRunning = true;

      try {
        const latestProfile = await fetchProfile(userId);

        if (active) {
          setProfile(latestProfile);
        }
      } catch (error) {
        // Keep the existing profile during temporary network failures.
        console.warn(
          "CampusFlow profile synchronization failed:",
          error,
        );
      } finally {
        requestRunning = false;
      }
    };

    const channel = supabase
      .channel(`campusflow-profile-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
          filter: `id=eq.${userId}`,
        },
        () => {
          void syncProfile();
        },
      )
      .subscribe((status) => {
        if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT"
        ) {
          console.warn(
            "Profile Realtime unavailable. Polling fallback remains active.",
          );
        }
      });

    // Fallback also detects changes if Realtime is unavailable.
    const pollTimer = window.setInterval(() => {
      void syncProfile();
    }, PROFILE_POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(pollTimer);
      void supabase.removeChannel(channel);
    };
  }, [user?.id, fetchProfile]);

  // Detect restricted student accounts and start the warning countdown.
  useEffect(() => {
    if (
      !user ||
      !profile ||
      profile.id !== user.id ||
      profile.role !== "student"
    ) {
      setRestrictionNotice(null);
      setCountdown(SIGN_OUT_COUNTDOWN_SECONDS);
      signOutStarted.current = false;
      return;
    }

    const rejected =
      profile.verification_status === "rejected";

    const accountNotActive =
      profile.account_status !== "active";

    if (rejected || accountNotActive) {
      setRestrictionNotice((previous) => {
        // Do not restart the countdown on every profile refresh.
        if (previous) return previous;

        return {
          reason:
            profile.verification_reason?.trim() ||
            "Your student account is currently restricted. Please contact CampusFlow administration.",
          expiresAt:
            Date.now() +
            SIGN_OUT_COUNTDOWN_SECONDS * 1000,
        };
      });

      return;
    }

    // Administrator restored the student's account.
    setRestrictionNotice(null);
    setCountdown(SIGN_OUT_COUNTDOWN_SECONDS);
    signOutStarted.current = false;
  }, [
    user,
    profile?.id,
    profile?.role,
    profile?.verification_status,
    profile?.verification_reason,
    profile?.account_status,
  ]);

  // Execute the 10-second countdown and sign out automatically.
  useEffect(() => {
    if (!restrictionNotice) return;

    const updateCountdown = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (restrictionNotice.expiresAt - Date.now()) / 1000,
        ),
      );

      setCountdown(remaining);

      if (
        remaining === 0 &&
        !signOutStarted.current
      ) {
        signOutStarted.current = true;

        void signOut().catch(async (error) => {
          console.error(
            "Automatic sign-out failed:",
            error,
          );

          // Clear the local session even if the network sign-out fails.
          const { error: localError } =
            await supabase.auth.signOut({ scope: "local" });

          if (localError) {
            console.error(
              "Local session cleanup failed:",
              localError,
            );
          }
        });
      }
    };

    updateCountdown();

    const timer = window.setInterval(
      updateCountdown,
      250,
    );

    return () => {
      window.clearInterval(timer);
    };
  }, [restrictionNotice, signOut]);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }

    const nextProfile = await fetchProfile(user.id);
    setProfile(nextProfile);
  }, [user, fetchProfile]);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      refreshProfile,
      signOut,
    }),
    [user, profile, loading, refreshProfile, signOut],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}

      {/* STUDENT ACCOUNT RESTRICTION WARNING */}
      {restrictionNotice && user && (
        <div
          className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-950/85 p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="account-restriction-title"
          aria-describedby="account-restriction-reason"
        >
          <div className="w-full max-w-md rounded-2xl border border-red-300 bg-white p-6 shadow-2xl dark:border-red-900 dark:bg-slate-900">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <span className="text-2xl font-bold">!</span>
            </div>

            <h2
              id="account-restriction-title"
              className="text-xl font-bold text-red-700 dark:text-red-400"
            >
              Account verification rejected
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
              Your student account has been restricted by
              CampusFlow administration.
            </p>

            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/60 dark:bg-red-950/30">
              <p className="text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-400">
                Reason provided by administration
              </p>

              <p
                id="account-restriction-reason"
                className="mt-2 break-words text-sm leading-6 text-red-900 dark:text-red-200"
              >
                {restrictionNotice.reason}
              </p>
            </div>

            <div className="mt-5 rounded-xl bg-slate-100 p-4 text-center dark:bg-slate-800">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                You will be signed out automatically in
              </p>

              <p
                className="mt-1 text-4xl font-extrabold tabular-nums text-red-600 dark:text-red-400"
                aria-live="assertive"
              >
                {countdown}
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                seconds
              </p>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Contact CampusFlow administration to resolve
              the verification issue. Access will remain
              restricted until your account is reviewed and
              restored.
            </p>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider.",
    );
  }

  return context;
}
