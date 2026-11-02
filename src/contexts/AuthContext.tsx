
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { User } from "@supabase/supabase-js";

import { supabase } from "../lib/supabase";

export type CampusUserRole =
  | "student"
  | "admin"
  | "faculty"
  | "hackathon-head"
  | "resource-manager"
  | "verification-admin";

export interface CampusProfile {
  id: string;
  email: string | null;
  username: string | null;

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

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CampusProfile | null>(null);
  const [loading, setLoading] = useState(true);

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

      // Run the database request outside the auth callback.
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

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }

    const nextProfile = await fetchProfile(user.id);
    setProfile(nextProfile);
  }, [user, fetchProfile]);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error(error.message);
    }
  }, []);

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
