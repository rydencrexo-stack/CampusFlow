import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  ShieldCheck,
  UserPlus,
  Users,
  UserRound,
  Mail,
  AtSign,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Ban,
  RefreshCw,
  Info,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";

interface AdminForm {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface AdminAccount {
  id: string;
  fullName: string;
  username: string;
  email: string;
  status: "active" | "inactive";
  createdAt: string;
}

/**
 * Explicit row type because the current Supabase client
 * does not yet have generated Database types for profiles.
 */
interface AdminProfileRow {
  id: string;
  email: string | null;
  username: string | null;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  account_status: string | null;
  created_at: string;
}

interface AdminFunctionResponse {
  success?: boolean;
  message?: string;
  error?: string;
  warning?: string;
}

const initialForm: AdminForm = {
  fullName: "",
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
};

/**
 * Calls the secured Supabase Edge Function.
 * The user's current Supabase session is used automatically.
 */
async function invokeAdminFunction(
  body: Record<string, unknown>,
): Promise<AdminFunctionResponse> {
  const { data, error } =
    await supabase.functions.invoke<AdminFunctionResponse>(
      "super-processor",
      {
        body,
      },
    );

  if (error) {
    let message = error.message || "The admin request failed.";

    const context = (
      error as { context?: unknown }
    ).context;

    if (context instanceof Response) {
      try {
        const responseBody = await context.json();

        if (responseBody?.error) {
          message = responseBody.error;
        }
      } catch {
        // Retain the original error message.
      }
    }

    throw new Error(message);
  }

  if (!data) {
    throw new Error("The server returned an empty response.");
  }

  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred.";
}

export default function AdminAccountManagement() {
  const { user, profile } = useAuth();

  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [form, setForm] = useState<AdminForm>(initialForm);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(
    null,
  );

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isPrimaryAdmin =
    profile?.role === "admin" &&
    profile?.is_primary_admin === true &&
    profile?.account_status === "active";

  /**
   * Load additional administrator accounts from Supabase.
   */
  const refreshAccounts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (!user) {
        throw new Error(
          "You must be signed in to view administrator accounts.",
        );
      }

      const { data, error: queryError } = await supabase
        .from("profiles")
        .select(
          [
            "id",
            "email",
            "username",
            "first_name",
            "middle_name",
            "last_name",
            "account_status",
            "created_at",
          ].join(","),
        )
        .eq("role", "admin")
        .eq("is_primary_admin", false)
        .order("created_at", {
          ascending: false,
        });

      if (queryError) {
        throw queryError;
      }

      // Explicitly type the returned rows.
      const rows = (data ?? []) as unknown as AdminProfileRow[];

      const mappedAccounts: AdminAccount[] = rows.map((row) => {
        const fullName = [
          row.first_name,
          row.middle_name,
          row.last_name,
        ]
          .filter(Boolean)
          .join(" ")
          .trim();

        return {
          id: row.id,
          fullName: fullName || "Unnamed Administrator",
          username: row.username || "not-assigned",
          email: row.email || "",
          status:
            row.account_status === "active"
              ? "active"
              : "inactive",
          createdAt: row.created_at,
        };
      });

      setAccounts(mappedAccounts);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshAccounts();
  }, [refreshAccounts]);

  const activeCount = accounts.filter(
    (account) => account.status === "active",
  ).length;

  const inactiveCount = accounts.filter(
    (account) => account.status === "inactive",
  ).length;

  function updateField(field: keyof AdminForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setSuccess("");
  }

  /**
   * Create an additional administrator account.
   */
  async function handleCreateAccount(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!isPrimaryAdmin) {
      setError(
        "Only the Primary Central Admin can create administrator accounts.",
      );
      return;
    }

    if (!form.fullName.trim()) {
      setError("Enter the administrator's full name.");
      return;
    }

    if (!form.username.trim()) {
      setError("Enter a username.");
      return;
    }

    if (!form.email.trim()) {
      setError("Enter an official email address.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    const strongPassword =
      form.password.length >= 8 &&
      /[a-z]/.test(form.password) &&
      /[A-Z]/.test(form.password) &&
      /[0-9]/.test(form.password) &&
      /[^A-Za-z0-9]/.test(form.password);

    if (!strongPassword) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, a number and a special character.",
      );
      return;
    }

    setSubmitting(true);

    try {
      const result = await invokeAdminFunction({
        action: "create",
        fullName: form.fullName.trim(),
        username: form.username.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      setForm(initialForm);
      setShowPassword(false);
      setShowConfirmPassword(false);

      await refreshAccounts();

      setSuccess(
        result.message ||
          `Administrator account for ${form.fullName.trim()} was created successfully.`,
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  /**
   * Deactivate an additional administrator account.
   */
  async function handleRevoke(account: AdminAccount) {
    if (!isPrimaryAdmin) {
      setError(
        "Only the Primary Central Admin can deactivate accounts.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Deactivate the administrator account for ${account.fullName}? They will no longer be able to sign in.`,
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");
    setDeactivatingId(account.id);

    try {
      const result = await invokeAdminFunction({
        action: "deactivate",
        userId: account.id,
      });

      await refreshAccounts();

      if (result.warning) {
        setError(result.warning);
      } else {
        setSuccess(
          result.message ||
            `${account.fullName}'s administrator access has been deactivated.`,
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeactivatingId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-6">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <ShieldCheck size={21} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Admin Accounts & Roles
              </h1>

              <p className="mt-0.5 text-xs text-slate-500">
                Create and manage administrator access to CampusFlow.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refreshAccounts()}
          disabled={loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh accounts
        </button>
      </div>

      {/* Access information */}
      <div className="flex items-start gap-3 rounded-2xl border border-teal-100 bg-teal-50 p-4">
        <ShieldCheck
          size={19}
          className="mt-0.5 shrink-0 text-teal-700"
        />

        <div>
          <p className="text-sm font-semibold text-teal-900">
            Administrator access control
          </p>

          <p className="mt-1 text-xs leading-relaxed text-teal-800">
            Only the active Primary Central Admin can create or deactivate
            administrator accounts. Additional administrators can access
            the admin portal but cannot manage other admin accounts.
          </p>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total administrators
            </span>

            <Users size={18} className="text-slate-400" />
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
            {accounts.length}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Additional admin accounts
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Active accounts
            </span>

            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
            {activeCount}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Can sign in to the admin portal
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Deactivated accounts
            </span>

            <XCircle size={18} className="text-red-500" />
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
            {inactiveCount}
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Access has been revoked
          </p>
        </div>
      </div>

      {/* Create administrator form */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <UserPlus size={19} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Create administrator account
            </h2>

            <p className="mt-0.5 text-[11px] text-slate-400">
              Assign a unique username, email address and login password.
            </p>
          </div>
        </div>

        <div className="p-5">
          {!isPrimaryAdmin ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <Info
                size={18}
                className="mt-0.5 shrink-0 text-amber-700"
              />

              <div>
                <p className="text-sm font-semibold text-amber-900">
                  Read-only access
                </p>

                <p className="mt-1 text-xs leading-relaxed text-amber-800">
                  Only the active Primary Central Admin can create new
                  administrator accounts.
                </p>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleCreateAccount}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Full name */}
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Full name
                  </span>

                  <div className="relative">
                    <UserRound
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      value={form.fullName}
                      onChange={(event) =>
                        updateField("fullName", event.target.value)
                      }
                      placeholder="Administrator name"
                      maxLength={100}
                      required
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    />
                  </div>
                </label>

                {/* Username */}
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Username
                  </span>

                  <div className="relative">
                    <AtSign
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      value={form.username}
                      onChange={(event) =>
                        updateField(
                          "username",
                          event.target.value
                            .toLowerCase()
                            .replace(/\s/g, ""),
                        )
                      }
                      placeholder="e.g. rahul.admin"
                      minLength={3}
                      maxLength={30}
                      required
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    />
                  </div>

                  <p className="mt-1 text-[10px] text-slate-400">
                    3–30 characters. Letters, numbers, dots, hyphens and
                    underscores.
                  </p>
                </label>

                {/* Email */}
                <label className="block md:col-span-2">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Official email address
                  </span>

                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="email"
                      value={form.email}
                      onChange={(event) =>
                        updateField(
                          "email",
                          event.target.value.toLowerCase(),
                        )
                      }
                      placeholder="name@trcac.in"
                      autoComplete="email"
                      required
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    />
                  </div>
                </label>

                {/* Password */}
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Initial password
                  </span>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(event) =>
                        updateField("password", event.target.value)
                      }
                      placeholder="Create a strong password"
                      autoComplete="new-password"
                      maxLength={64}
                      required
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 pr-11 text-sm outline-none transition placeholder:text-slate-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((value) => !value)
                      }
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                </label>

                {/* Confirm password */}
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Confirm password
                  </span>

                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(event) =>
                        updateField(
                          "confirmPassword",
                          event.target.value,
                        )
                      }
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      maxLength={64}
                      required
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 pr-11 text-sm outline-none transition placeholder:text-slate-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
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
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-700"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                </label>
              </div>

              {/* Password requirements */}
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold text-slate-700">
                  Password requirements
                </p>

                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  At least 8 characters, with one uppercase letter,
                  one lowercase letter, one number and one special character.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <UserPlus size={16} />

                {submitting
                  ? "Creating account..."
                  : "Create administrator"}
              </button>
            </form>
          )}

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-700"
            >
              {error}
            </div>
          )}

          {/* Success message */}
          {success && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-xs leading-relaxed text-emerald-700"
            >
              {success}
            </div>
          )}
        </div>
      </section>

      {/* Administrator directory */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Administrator directory
            </h2>

            <p className="mt-1 text-[11px] text-slate-400">
              Additional administrator accounts managed by the Primary
              Central Admin.
            </p>
          </div>

          <span className="self-start rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold text-slate-600">
            {accounts.length} accounts
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading administrator accounts...
          </div>
        ) : accounts.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
              <Users size={22} />
            </div>

            <h3 className="mt-3 text-sm font-semibold text-slate-700">
              No additional administrators
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              New administrator accounts will appear here after creation.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-bold text-teal-700">
                    {account.fullName
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {account.fullName}
                    </p>

                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      @{account.username}
                    </p>

                    <p className="mt-1 break-all text-xs text-slate-400">
                      {account.email}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
                          account.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {account.status === "active" ? (
                          <CheckCircle2 size={11} />
                        ) : (
                          <XCircle size={11} />
                        )}

                        {account.status === "active"
                          ? "Active"
                          : "Deactivated"}
                      </span>

                      <span className="text-[10px] text-slate-400">
                        Created{" "}
                        {new Date(
                          account.createdAt,
                        ).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                {isPrimaryAdmin && account.status === "active" && (
                  <button
                    type="button"
                    disabled={deactivatingId === account.id}
                    onClick={() => void handleRevoke(account)}
                    className="inline-flex min-h-9 items-center justify-center gap-2 self-start rounded-lg border border-red-100 px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
                  >
                    <Ban size={14} />

                    {deactivatingId === account.id
                      ? "Deactivating..."
                      : "Deactivate"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Database information */}
      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <Info
          size={15}
          className="mt-0.5 shrink-0 text-slate-400"
        />

        <p className="text-[10px] leading-relaxed text-slate-500">
          Administrator account records are loaded from the CampusFlow
          database. Account creation and deactivation are processed by
          the secured super-processor Edge Function. No administrator
          passwords are stored in this page or the profiles table.
        </p>
      </div>
    </div>
  );
}