import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Ban,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CreditCard,
  FileImage,
  GraduationCap,
  LoaderCircle,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  X,
  XCircle,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

type VerificationStatus = "pending" | "verified" | "rejected";
type AccountStatus = "active" | "restricted" | "inactive";
type Action =
  | "list"
  | "detail"
  | "approve"
  | "reject"
  | "send_password_reset"
  | "deactivate";

interface StudentRecord {
  id: string;
  email: string | null;
  username: string | null;
  role: "student";
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string | null;
  academic_year: "FY" | "SY" | "TY" | null;
  course: string | null;
  custom_course: string | null;
  profile_photo_path: string | null;
  college_id_file_path: string | null;
  verification_status: VerificationStatus;
  verification_reason: string | null;
  account_status: AccountStatus;
  created_at: string;
  updated_at: string;
  last_seen: string | null;
  revoked_at: string | null;
  roll_number: string | null;
  date_of_birth: string | null;
  full_name: string;
  profile_photo_signed_url: string | null;
  college_id_signed_url: string | null;
}

interface ListResponse {
  students: StudentRecord[];
  total: number;
  offset: number;
  pageSize: number;
}

interface DetailResponse {
  student: StudentRecord;
}

interface ActionResponse {
  success: boolean;
  message: string;
}

interface FunctionErrorBody {
  error?: string;
}

const PAGE_SIZE_FALLBACK = 100;

type FunctionPayload = {
  action: Action;
  studentId?: string;
  offset?: number;
  reason?: string;
};

async function callStudentManagement<T>(
  payload: FunctionPayload,
): Promise<T> {
  const { data, error } = await supabase.functions.invoke(
    "admin-student-management",
    { body: payload },
  );

  if (error) {
    let message = error.message || "Student management request failed.";
    const context = (error as unknown as { context?: unknown }).context;

    if (context instanceof Response) {
      try {
        const body = (await context.clone().json()) as FunctionErrorBody;
        if (typeof body.error === "string" && body.error.trim()) {
          message = body.error;
        }
      } catch {
        // Keep the Supabase Functions error message when the body is not JSON.
      }
    }

    throw new Error(message);
  }

  if (!data || typeof data !== "object") {
    throw new Error("The student management service returned an empty response.");
  }

  if (typeof (data as FunctionErrorBody).error === "string") {
    throw new Error((data as FunctionErrorBody).error as string);
  }

  return data as T;
}

function getStudentName(student: StudentRecord): string {
  return (
    student.full_name ||
    [student.first_name, student.middle_name, student.last_name]
      .filter((part) => Boolean(part?.trim()))
      .join(" ")
      .trim()
  );
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not provided";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function verificationClasses(status: VerificationStatus): string {
  if (status === "verified") {
    return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
  }
  if (status === "rejected") {
    return "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300";
  }
  return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";
}

function accountClasses(status: AccountStatus): string {
  if (status === "active") {
    return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
  }
  if (status === "restricted") {
    return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";
  }
  return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
}

function StatusPill({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${className}`}>
      {label.replaceAll("_", " ")}
    </span>
  );
}

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-xs font-medium text-slate-800 dark:text-slate-200">
        {value?.trim() || "Not provided"}
      </p>
    </div>
  );
}

export default function StudentManagement() {
  const { profile } = useAuth();

  const isCentralAdmin = Boolean(
    profile?.role === "admin" &&
      profile.is_primary_admin &&
      profile.account_status === "active",
  );
  const isVerificationAdmin = Boolean(
    profile?.role === "verification-admin" &&
      profile.account_status === "active",
  );
  const canReview = isCentralAdmin || isVerificationAdmin;

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState<"all" | VerificationStatus>("all");
  const [accountFilter, setAccountFilter] = useState<"all" | AccountStatus>("all");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reasonMode, setReasonMode] = useState<"reject" | "deactivate" | null>(null);
  const [reason, setReason] = useState("");

  const loadStudents = useCallback(async () => {
    if (!canReview) {
      setStudents([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const allStudents: StudentRecord[] = [];
      let offset = 0;
      let total = 0;
      let pageSize = PAGE_SIZE_FALLBACK;

      do {
        const response = await callStudentManagement<ListResponse>({
          action: "list",
          offset,
        });

        allStudents.push(...(response.students ?? []));
        total = Number(response.total ?? allStudents.length);
        pageSize = Number(response.pageSize ?? PAGE_SIZE_FALLBACK);
        offset += pageSize;
      } while (allStudents.length < total && pageSize > 0 && offset < 10000);

      setStudents(allStudents);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the student directory.",
      );
    } finally {
      setLoading(false);
    }
  }, [canReview]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const filteredStudents = useMemo(() => {
    const needle = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch = !needle || [
        getStudentName(student),
        student.email,
        student.username,
        student.roll_number,
        student.phone,
        student.course,
        student.custom_course,
      ].some((value) => value?.toLowerCase().includes(needle));

      const matchesVerification =
        verificationFilter === "all" ||
        student.verification_status === verificationFilter;
      const matchesAccount =
        accountFilter === "all" || student.account_status === accountFilter;

      return matchesSearch && matchesVerification && matchesAccount;
    });
  }, [students, search, verificationFilter, accountFilter]);

  const counts = useMemo(
    () => ({
      total: students.length,
      pending: students.filter((student) => student.verification_status === "pending").length,
      verified: students.filter((student) => student.verification_status === "verified").length,
      restricted: students.filter((student) => student.account_status !== "active").length,
    }),
    [students],
  );

  async function openStudent(studentId: string) {
    setDetailLoading(true);
    setSelectedStudent(null);
    setError("");
    setNotice("");

    try {
      const response = await callStudentManagement<DetailResponse>({
        action: "detail",
        studentId,
      });
      setSelectedStudent(response.student);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load this student profile.",
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function refreshSelectedStudent(studentId: string) {
    const response = await callStudentManagement<DetailResponse>({
      action: "detail",
      studentId,
    });
    setSelectedStudent(response.student);
  }

  async function handleApprove() {
    if (!selectedStudent || !canReview) return;

    setBusyAction("approve");
    setError("");
    setNotice("");

    try {
      const response = await callStudentManagement<ActionResponse>({
        action: "approve",
        studentId: selectedStudent.id,
      });
      setNotice(response.message || "Student verification approved.");
      await loadStudents();
      await refreshSelectedStudent(selectedStudent.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to approve this student.");
    } finally {
      setBusyAction("");
    }
  }

  function beginReasonAction(mode: "reject" | "deactivate") {
    setReasonMode(mode);
    setReason("");
    setError("");
    setNotice("");
  }

  async function handleReasonSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedStudent || !reasonMode) return;

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 5 || trimmedReason.length > 1000) {
      setError("Enter a reason between 5 and 1000 characters.");
      return;
    }

    if (reasonMode === "deactivate" && !isCentralAdmin) {
      setError("Only the Central Admin can deactivate student accounts.");
      return;
    }

    const action = reasonMode;
    setBusyAction(action);
    setError("");
    setNotice("");

    try {
      const response = await callStudentManagement<ActionResponse>({
        action,
        studentId: selectedStudent.id,
        reason: trimmedReason,
      });

      setNotice(response.message || (action === "reject" ? "Student verification rejected." : "Student account deactivated."));
      setReasonMode(null);
      setReason("");
      await loadStudents();
      await refreshSelectedStudent(selectedStudent.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : action === "reject"
            ? "Unable to reject this student."
            : "Unable to deactivate this student.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handlePasswordReset() {
    if (!selectedStudent || !isCentralAdmin || !selectedStudent.email) return;

    const confirmed = window.confirm(
      `Send a secure password-reset email to ${selectedStudent.email}? The existing password will not be displayed or changed by the administrator.`,
    );
    if (!confirmed) return;

    setBusyAction("send_password_reset");
    setError("");
    setNotice("");

    try {
      const response = await callStudentManagement<ActionResponse>({
        action: "send_password_reset",
        studentId: selectedStudent.id,
      });
      setNotice(response.message || "Password reset email sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send the password-reset email.");
    } finally {
      setBusyAction("");
    }
  }

  if (!canReview) {
    return (
      <main className="min-h-full bg-[#F4F6FA] px-4 py-6 dark:bg-[#0b1220] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-white p-6 dark:border-amber-900 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 text-amber-600" size={22} />
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">Student management access restricted</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                This module is available to the Central Admin and Verification Admin only. Your account does not have student-document review permission.
              </p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full bg-[#F4F6FA] px-4 py-6 dark:bg-[#0b1220] sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[1.5px] text-teal-700 dark:text-teal-400">
              CAMPUS ADMINISTRATION
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Student Management
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Review student records, verify identity documents and manage account access securely.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadStudents()}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:self-auto"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh directory
          </button>
        </header>

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total students</span>
              <Users size={17} className="text-slate-400" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{counts.total}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending verification</span>
              <Clock3 size={17} className="text-amber-500" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-amber-600">{counts.pending}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Verified students</span>
              <CheckCircle2 size={17} className="text-emerald-500" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-600">{counts.verified}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Restricted / inactive</span>
              <Ban size={17} className="text-slate-400" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{counts.restricted}</p>
          </div>
        </section>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}
        {notice && (
          <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            <p>{notice}</p>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:p-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Student directory</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Select a student to inspect their profile and submitted identity documents.</p>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_190px_190px]">
              <label className="relative block">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email, roll number, course..."
                  className="min-h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </label>
              <select
                value={verificationFilter}
                onChange={(event) => setVerificationFilter(event.target.value as "all" | VerificationStatus)}
                className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="all">All verification statuses</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
              <select
                value={accountFilter}
                onChange={(event) => setAccountFilter(event.target.value as "all" | AccountStatus)}
                className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="all">All account states</option>
                <option value="active">Active</option>
                <option value="restricted">Restricted</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 px-5 py-14 text-xs text-slate-400">
              <LoaderCircle size={17} className="animate-spin" />
              Loading student records...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <Users size={25} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">No students found</p>
              <p className="mt-1 text-xs text-slate-400">Try another search or change the filters.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStudents.map((student) => (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => void openStudent(student.id)}
                  className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-500 dark:hover:bg-slate-800/60 sm:px-5"
                >
                  {student.profile_photo_signed_url ? (
                    <img
                      src={student.profile_photo_signed_url}
                      alt={`${getStudentName(student)} profile`}
                      className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                      <UserRound size={19} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{getStudentName(student) || "Unnamed student"}</p>
                      <StatusPill label={student.verification_status} className={verificationClasses(student.verification_status)} />
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                      {[student.academic_year, student.course === "Other" ? student.custom_course : student.course].filter(Boolean).join(" · ") || "Academic details not provided"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{student.email || student.username || student.id}</p>
                  </div>

                  <div className="hidden shrink-0 items-end gap-1 sm:flex sm:flex-col">
                    <StatusPill label={student.account_status} className={accountClasses(student.account_status)} />
                    <span className="text-[10px] text-slate-400">Joined {formatDate(student.created_at)}</span>
                  </div>
                  <ChevronRight size={17} className="shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {!loading && (
            <div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-400 dark:border-slate-800 sm:px-5">
              Showing {filteredStudents.length} of {students.length} loaded student records.
            </div>
          )}
        </section>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-teal-600" />
          <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
            Student documents are loaded from the private storage bucket through short-lived signed URLs. Administrators cannot view or retrieve student passwords. Account deactivation retains historical CampusFlow records instead of hard-deleting the student.
          </p>
        </div>
      </div>

      {(detailLoading || selectedStudent) && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !detailLoading) {
              setSelectedStudent(null);
              setReasonMode(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-detail-title"
            className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-3xl"
          >
            {detailLoading || !selectedStudent ? (
              <div className="flex min-h-72 items-center justify-center gap-2 text-sm text-slate-400">
                <LoaderCircle size={20} className="animate-spin" />
                Loading student profile...
              </div>
            ) : (
              <>
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[1.3px] text-teal-700 dark:text-teal-400">STUDENT RECORD</p>
                    <h2 id="student-detail-title" className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Student details</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStudent(null);
                      setReasonMode(null);
                    }}
                    aria-label="Close student details"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <X size={17} />
                  </button>
                </div>

                <div className="space-y-6 p-5 sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    {selectedStudent.profile_photo_signed_url ? (
                      <img
                        src={selectedStudent.profile_photo_signed_url}
                        alt={`${getStudentName(selectedStudent)} profile`}
                        className="h-24 w-24 rounded-2xl border border-slate-200 object-cover dark:border-slate-700"
                      />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                        <UserRound size={34} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white">{getStudentName(selectedStudent)}</h3>
                      <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">{selectedStudent.email || "No email available"}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <StatusPill label={selectedStudent.verification_status} className={verificationClasses(selectedStudent.verification_status)} />
                        <StatusPill label={selectedStudent.account_status} className={accountClasses(selectedStudent.account_status)} />
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800">
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">Student since</p>
                      <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">{formatDate(selectedStudent.created_at)}</p>
                    </div>
                  </div>

                  {selectedStudent.verification_status === "rejected" && selectedStudent.verification_reason && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                      <p className="text-xs font-semibold text-red-800 dark:text-red-300">Previous rejection reason</p>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-red-700 dark:text-red-300">{selectedStudent.verification_reason}</p>
                    </div>
                  )}

                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <GraduationCap size={17} className="text-teal-600" />
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">Academic information</h4>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      <DetailField label="Academic year" value={selectedStudent.academic_year} />
                      <DetailField label="Course / stream" value={selectedStudent.course === "Other" ? selectedStudent.custom_course : selectedStudent.course} />
                      <DetailField label="Roll number" value={selectedStudent.roll_number} />
                    </div>
                  </section>

                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <UserRound size={16} className="text-teal-600" />
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">Personal information</h4>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      <DetailField label="First name" value={selectedStudent.first_name} />
                      <DetailField label="Middle name" value={selectedStudent.middle_name} />
                      <DetailField label="Last name" value={selectedStudent.last_name} />
                      <DetailField label="Email" value={selectedStudent.email} />
                      <DetailField label="Username" value={selectedStudent.username} />
                      <DetailField label="Phone" value={selectedStudent.phone} />
                      <DetailField label="Date of birth" value={formatDate(selectedStudent.date_of_birth)} />
                    </div>
                  </section>

                  <section>
                    <div className="mb-3 flex items-center gap-2">
                      <CreditCard size={16} className="text-teal-600" />
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">Identity documents</h4>
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Profile photograph</p>
                          {selectedStudent.profile_photo_signed_url && <a href={selectedStudent.profile_photo_signed_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-700 hover:underline dark:text-teal-400">Open <ArrowUpRight size={12} /></a>}
                        </div>
                        {selectedStudent.profile_photo_signed_url ? (
                          <img src={selectedStudent.profile_photo_signed_url} alt="Student profile photograph" className="h-64 w-full rounded-xl bg-slate-50 object-contain dark:bg-slate-950" />
                        ) : (
                          <div className="flex h-40 items-center justify-center gap-2 rounded-xl bg-slate-50 text-xs text-slate-400 dark:bg-slate-950"><FileImage size={17} /> No profile photograph uploaded</div>
                        )}
                      </div>
                      <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">College identity card</p>
                          {selectedStudent.college_id_signed_url && <a href={selectedStudent.college_id_signed_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-700 hover:underline dark:text-teal-400">Open <ArrowUpRight size={12} /></a>}
                        </div>
                        {selectedStudent.college_id_signed_url ? (
                          <img src={selectedStudent.college_id_signed_url} alt="Student college identity card" className="h-64 w-full rounded-xl bg-slate-50 object-contain dark:bg-slate-950" />
                        ) : (
                          <div className="flex h-40 items-center justify-center gap-2 rounded-xl bg-slate-50 text-xs text-slate-400 dark:bg-slate-950"><FileImage size={17} /> No college ID uploaded</div>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Document preview links expire automatically after a short period. Reopen this student record to obtain fresh links.</p>
                  </section>

                  <section className="flex flex-wrap gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
                    {selectedStudent.verification_status !== "verified" && (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => void handleApprove()}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {busyAction === "approve" ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={14} />}
                        Approve student
                      </button>
                    )}
                    {selectedStudent.verification_status !== "rejected" && (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => beginReasonAction("reject")}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/30"
                      >
                        <XCircle size={14} /> Reject with reason
                      </button>
                    )}
                    {isCentralAdmin && selectedStudent.account_status !== "inactive" && (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => beginReasonAction("deactivate")}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Ban size={14} /> Deactivate account
                      </button>
                    )}
                    {isCentralAdmin && selectedStudent.email && (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => void handlePasswordReset()}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {busyAction === "send_password_reset" ? <LoaderCircle size={14} className="animate-spin" /> : <Mail size={14} />}
                        Send password-reset email
                      </button>
                    )}
                  </section>

                  {reasonMode && (
                    <form onSubmit={(event) => void handleReasonSubmit(event)} className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900 dark:bg-amber-950/20">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{reasonMode === "reject" ? "Reject student verification" : "Deactivate student account"}</h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{reasonMode === "reject" ? "A clear reason is mandatory. The student will see the rejection reason and access will be restricted." : "This blocks future sign-ins and retains linked CampusFlow records. It does not permanently erase the account."}</p>
                        </div>
                        <button type="button" onClick={() => setReasonMode(null)} aria-label="Cancel" className="rounded-lg p-1 text-slate-400 hover:bg-white/70 dark:hover:bg-slate-800"><X size={16} /></button>
                      </div>
                      <textarea
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        minLength={5}
                        maxLength={1000}
                        required
                        rows={3}
                        placeholder={reasonMode === "reject" ? "Explain what is incorrect or missing in the submitted documents..." : "Explain why this student account is being deactivated..."}
                        className="mt-3 w-full rounded-xl border border-amber-200 bg-white p-3 text-xs text-slate-800 outline-none focus:border-amber-500 dark:border-amber-900 dark:bg-slate-950 dark:text-white"
                      />
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] text-slate-400">{reason.trim().length}/1000 characters · minimum 5</span>
                        <button
                          type="submit"
                          disabled={Boolean(busyAction) || reason.trim().length < 5}
                          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50 dark:bg-white dark:text-slate-900"
                        >
                          {busyAction === reasonMode ? <LoaderCircle size={14} className="animate-spin" /> : null}
                          Confirm {reasonMode === "reject" ? "rejection" : "deactivation"}
                        </button>
                      </div>
                    </form>
                  )}

                  {error && (
                    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                      <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
                    </div>
                  )}
                  {notice && (
                    <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                      <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> {notice}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
