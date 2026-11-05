
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  GraduationCap,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";

import {
  getAdminCertificationData,
  getCertificateEvidenceUrl,
  reviewCertificateSubmission,
  type AdminCertificationData,
  type CertificateSubmissionRecord,
  type CertificationProgressRecord,
  type CertificateReviewStatus,
  type StudentProfileSummary,
} from "../../lib/certifications";

// =====================================================
// TYPES
// =====================================================

type ManagementTab = "Progress" | "Certificates";

type StatusFilter =
  | "All"
  | "In progress"
  | "Completed"
  | "Pending"
  | "Verified"
  | "Rejected";

interface EvidencePreview {
  url: string;
  filePath: string;
  isPdf: boolean;
}

// =====================================================
// CONSTANTS
// =====================================================

const initialData: AdminCertificationData = {
  progress: [],
  submissions: [],
  students: [],
};

// =====================================================
// HELPERS
// =====================================================

function getStudentName(
  student?: StudentProfileSummary,
): string {
  if (!student) return "Student profile unavailable";

  return [
    student.first_name,
    student.middle_name,
    student.last_name,
  ]
    .filter(Boolean)
    .join(" ");
}

function getStudentCourse(
  student?: StudentProfileSummary,
): string {
  if (!student) return "Not available";

  return (
    student.custom_course ||
    student.course ||
    "Course not specified"
  );
}

function formatDate(value?: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getProgressStyles(
  status: "In progress" | "Completed",
): string {
  return status === "Completed"
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : "border-blue-200 bg-blue-50 text-blue-700";
}

function getCertificateStyles(
  status: CertificateReviewStatus,
): string {
  switch (status) {
    case "Pending":
      return "border-amber-200 bg-amber-50 text-amber-700";

    case "Verified":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";

    case "Rejected":
      return "border-rose-200 bg-rose-50 text-rose-700";

    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  icon: typeof Users;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">

      <div className={`flex items-center gap-2 ${color}`}>
        <Icon size={18} />

        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      </div>

      <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
        {value}
      </p>

    </div>
  );
}

// =====================================================
// STUDENT INFORMATION
// =====================================================

function StudentInformation({
  student,
}: {
  student?: StudentProfileSummary;
}) {
  return (
    <div className="min-w-0">

      <p className="break-words text-sm font-bold text-slate-900 dark:text-white">
        {getStudentName(student)}
      </p>

      <p className="mt-1 break-all text-[11px] text-slate-500">
        {student?.email || "Email unavailable"}
      </p>

      <div className="mt-2 flex flex-wrap gap-2">

        {student?.roll_number && (
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[9px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Roll No: {student.roll_number}
          </span>
        )}

        {student?.academic_year && (
          <span className="rounded-md bg-blue-50 px-2 py-1 text-[9px] font-medium text-blue-700">
            {student.academic_year}
          </span>
        )}

        <span className="rounded-md bg-slate-100 px-2 py-1 text-[9px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {getStudentCourse(student)}
        </span>

      </div>

    </div>
  );
}

// =====================================================
// PROGRESS CARD
// =====================================================

function ProgressCard({
  record,
  student,
}: {
  record: CertificationProgressRecord;
  student?: StudentProfileSummary;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">

      <div className="flex flex-col justify-between gap-4 sm:flex-row">

        <div className="min-w-0 flex-1">

          <div className="flex items-center gap-2 text-blue-600">
            <GraduationCap size={17} />

            <span className="text-[10px] font-semibold uppercase tracking-wide">
              Student learning record
            </span>
          </div>

          <h3 className="mt-3 break-words text-sm font-bold text-slate-900 dark:text-white">
            {record.course_title}
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            {record.provider}
          </p>

        </div>

        <div className="shrink-0">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px] font-semibold ${getProgressStyles(record.status)}`}
          >
            {record.status === "Completed" ? (
              <CheckCircle2 size={12} />
            ) : (
              <Clock3 size={12} />
            )}

            {record.status}
          </span>
        </div>

      </div>

      <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
        <StudentInformation student={student} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 text-[10px] text-slate-500 sm:grid-cols-2 dark:border-slate-800">

        <span className="flex items-center gap-2">
          <CalendarDays size={13} />
          Started: {formatDateTime(record.started_at)}
        </span>

        <span className="flex items-center gap-2">
          <CheckCircle2 size={13} />
          Completed: {formatDateTime(record.completed_at)}
        </span>

      </div>

      {record.status === "Completed" && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-[10px] leading-relaxed text-amber-800">
            Student-reported completion. This record does not establish
            that a provider-issued certificate has been earned.
          </p>
        </div>
      )}

    </article>
  );
}

// =====================================================
// CERTIFICATE CARD
// =====================================================

function CertificateCard({
  record,
  student,
  reviewing,
  loadingEvidence,
  onViewEvidence,
  onVerify,
  onReject,
}: {
  record: CertificateSubmissionRecord;
  student?: StudentProfileSummary;
  reviewing: boolean;
  loadingEvidence: boolean;
  onViewEvidence: (record: CertificateSubmissionRecord) => void;
  onVerify: (record: CertificateSubmissionRecord) => void;
  onReject: (record: CertificateSubmissionRecord) => void;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">

      {/* Header */}

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex min-w-0 items-start gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-700">
            <Award size={21} />
          </div>

          <div className="min-w-0">

            <h3 className="break-words text-sm font-bold text-slate-900 dark:text-white">
              {record.certificate_name}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {record.course_title}
            </p>

            <p className="mt-1 text-[10px] text-slate-400">
              Provider: {record.provider}
            </p>

          </div>

        </div>

        <span
          className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] font-semibold ${getCertificateStyles(record.status)}`}
        >
          {record.status}
        </span>

      </div>

      {/* Student */}

      <div className="mt-4 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-wide text-slate-400">
          Submitted by
        </p>

        <StudentInformation student={student} />
      </div>

      {/* Certificate information */}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

        <div>
          <p className="text-[9px] font-semibold uppercase text-slate-400">
            Certificate number
          </p>

          <p className="mt-1 break-all text-xs font-medium text-slate-700 dark:text-slate-200">
            {record.certificate_number || "Not provided"}
          </p>
        </div>

        <div>
          <p className="text-[9px] font-semibold uppercase text-slate-400">
            Issue date
          </p>

          <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            {formatDate(record.issue_date)}
          </p>
        </div>

        <div>
          <p className="text-[9px] font-semibold uppercase text-slate-400">
            Submitted
          </p>

          <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            {formatDateTime(record.submitted_at)}
          </p>
        </div>

        <div>
          <p className="text-[9px] font-semibold uppercase text-slate-400">
            Review date
          </p>

          <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            {formatDateTime(record.reviewed_at)}
          </p>
        </div>

      </div>

      {/* Previous rejection reason */}

      {record.status === "Rejected" && record.review_reason && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3">

          <p className="text-[10px] font-bold text-rose-700">
            Rejection reason
          </p>

          <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-rose-700">
            {record.review_reason}
          </p>

        </div>
      )}

      {/* Verified notice */}

      {record.status === "Verified" && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-700">

          <ShieldCheck size={17} />

          <p className="text-[10px] font-semibold">
            Certificate evidence verified by CampusFlow Admin
          </p>

        </div>
      )}

      {/* Actions */}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">

        <button
  type="button"
  disabled={reviewing || loadingEvidence}
  onClick={() => onViewEvidence(record)}
  className="flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
>
  {loadingEvidence ? (
    <LoaderCircle size={14} className="animate-spin" />
  ) : (
    <Eye size={14} />
  )}

  {loadingEvidence ? "Opening..." : "View certificate"}
</button>

        {record.status === "Pending" && (
          <>
            <button
              type="button"
              disabled={reviewing}
              onClick={() => onVerify(record)}
              className="flex min-h-10 items-center gap-2 rounded-lg bg-emerald-600 px-3 text-[10px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {reviewing ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <CheckCircle2 size={14} />
              )}

              Verify certificate
            </button>

            <button
              type="button"
              disabled={reviewing}
              onClick={() => onReject(record)}
              className="flex min-h-10 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 text-[10px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
            >
              <XCircle size={14} />
              Reject
            </button>
          </>
        )}

      </div>

    </article>
  );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function CertificationManagement() {
  const [data, setData] =
    useState<AdminCertificationData>(initialData);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [tab, setTab] = useState<ManagementTab>("Progress");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");

  const [search, setSearch] = useState("");

  const [rejectTarget, setRejectTarget] =
    useState<CertificateSubmissionRecord | null>(null);

  const [rejectionReason, setRejectionReason] = useState("");

  const [submittingRejection, setSubmittingRejection] =
    useState(false);

  const [evidencePreview, setEvidencePreview] =
    useState<EvidencePreview | null>(null);

  const [loadingEvidenceId, setLoadingEvidenceId] =
    useState<string | null>(null);

  // ===================================================
  // PROFILE LOOKUP
  // ===================================================

  const studentMap = useMemo(() => {
    return new Map(
      data.students.map((student) => [
        student.id,
        student,
      ]),
    );
  }, [data.students]);

  function findStudent(
    studentId: string,
  ): StudentProfileSummary | undefined {
    return studentMap.get(studentId);
  }

  // ===================================================
  // FETCH ADMIN DATA
  // ===================================================

  async function refreshData(showSpinner = true) {
    if (showSpinner) {
      setRefreshing(true);
    }

    setError("");

    try {
      const result = await getAdminCertificationData();

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Certification Management.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void refreshData();
  }, []);

  // ===================================================
  // STATISTICS
  // ===================================================

  const totalStudents = new Set([
    ...data.progress.map((item) => item.student_id),
    ...data.submissions.map((item) => item.student_id),
  ]).size;

  const completedCount = data.progress.filter(
    (item) => item.status === "Completed",
  ).length;

  const inProgressCount = data.progress.filter(
    (item) => item.status === "In progress",
  ).length;

  const pendingCount = data.submissions.filter(
    (item) => item.status === "Pending",
  ).length;

  const verifiedCount = data.submissions.filter(
    (item) => item.status === "Verified",
  ).length;

  const rejectedCount = data.submissions.filter(
    (item) => item.status === "Rejected",
  ).length;

  // ===================================================
  // SEARCH AND FILTER
  // ===================================================

  const filteredProgress = useMemo(() => {
    const query = search.trim().toLowerCase();

    return data.progress.filter((record) => {
      const student = studentMap.get(record.student_id);

      const studentName = getStudentName(student);

      const matchesSearch =
        !query ||
        [
          studentName,
          student?.email ?? "",
          student?.roll_number ?? "",
          student?.course ?? "",
          student?.custom_course ?? "",
          record.course_title,
          record.provider,
          student?.academic_year ?? "",
        ].some((value) =>
          value.toLowerCase().includes(query),
        );

      const matchesStatus =
        statusFilter === "All" ||
        record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [data.progress, studentMap, search, statusFilter]);

  const filteredSubmissions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return data.submissions.filter((record) => {
      const student = studentMap.get(record.student_id);

      const studentName = getStudentName(student);

      const matchesSearch =
        !query ||
        [
          studentName,
          student?.email ?? "",
          student?.roll_number ?? "",
          student?.course ?? "",
          student?.custom_course ?? "",
          record.course_title,
          record.provider,
          record.certificate_name,
          record.certificate_number ?? "",
        ].some((value) =>
          value.toLowerCase().includes(query),
        );

      const matchesStatus =
        statusFilter === "All" ||
        record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [data.submissions, studentMap, search, statusFilter]);

  // ===================================================
  // TAB CHANGE
  // ===================================================

  function changeTab(nextTab: ManagementTab) {
    setTab(nextTab);
    setStatusFilter("All");
    setSearch("");
    setError("");
    setSuccess("");
  }

  // ===================================================
  // VERIFY CERTIFICATE
  // ===================================================

  async function handleVerify(
    record: CertificateSubmissionRecord,
  ) {
    const confirmed = window.confirm(
      `Verify the submitted certificate evidence for "${record.certificate_name}"?`,
    );

    if (!confirmed) return;

    if (reviewingId) return;

    setReviewingId(record.id);
    setError("");
    setSuccess("");

    try {
      const updated = await reviewCertificateSubmission(
        record.id,
        "Verified",
      );

      setData((current) => ({
        ...current,
        submissions: current.submissions.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      }));

      setSuccess(
        `Certificate evidence for ${record.course_title} has been verified.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify this certificate.",
      );
    } finally {
      setReviewingId(null);
    }
  }

  // ===================================================
  // REJECT CERTIFICATE
  // ===================================================

  function openRejectionForm(
    record: CertificateSubmissionRecord,
  ) {
    setRejectTarget(record);
    setRejectionReason("");
    setError("");
    setSuccess("");
  }

  function closeRejectionForm() {
    if (submittingRejection) return;

    setRejectTarget(null);
    setRejectionReason("");
  }

  async function handleRejectSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!rejectTarget || !rejectionReason.trim()) {
      setError("A rejection reason is required.");
      return;
    }

    setSubmittingRejection(true);
    setError("");
    setSuccess("");

    try {
      const updated = await reviewCertificateSubmission(
        rejectTarget.id,
        "Rejected",
        rejectionReason,
      );

      setData((current) => ({
        ...current,
        submissions: current.submissions.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      }));

      setSuccess(
        `Certificate submission for ${updated.course_title} was rejected. The reason is available to the student.`,
      );

      setRejectTarget(null);
      setRejectionReason("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reject the certificate.",
      );
    } finally {
      setSubmittingRejection(false);
    }
  }

  // ===================================================
  // VIEW PRIVATE CERTIFICATE EVIDENCE
  // ===================================================

  async function handleViewEvidence(
    record: CertificateSubmissionRecord,
  ) {
    setLoadingEvidenceId(record.id);
    setError("");

    try {
      const signedUrl = await getCertificateEvidenceUrl(
        record.file_path,
      );

      setEvidencePreview({
        url: signedUrl,
        filePath: record.file_path,
        isPdf: record.file_path.toLowerCase().endsWith(".pdf"),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to open certificate evidence.",
      );
    } finally {
      setLoadingEvidenceId(null);
    }
  }

  // ===================================================
  // LOADING SCREEN
  // ===================================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">

        <LoaderCircle
          size={30}
          className="animate-spin text-blue-600"
        />

        <p className="text-sm text-slate-500">
          Loading certification records...
        </p>

      </div>
    );
  }

  // ===================================================
  // MAIN UI
  // ===================================================

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">

      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <Award size={16} />
            Career and learning
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Certification Management
          </h1>

          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Track student learning progress and review submitted
            certificates.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void refreshData()}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          {refreshing ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : (
            <RefreshCw size={15} />
          )}

          Refresh records
        </button>

      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />

          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto"
            aria-label="Dismiss success"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">

        <StatCard
          label="Students tracked"
          value={totalStudents}
          icon={Users}
          color="text-blue-600"
        />

        <StatCard
          label="Completed courses"
          value={completedCount}
          icon={CheckCircle2}
          color="text-emerald-600"
        />

        <StatCard
          label="In progress"
          value={inProgressCount}
          icon={BookOpen}
          color="text-blue-600"
        />

        <StatCard
          label="Pending certificates"
          value={pendingCount}
          icon={Clock3}
          color="text-amber-600"
        />

        <StatCard
          label="Verified certificates"
          value={verifiedCount}
          icon={ShieldCheck}
          color="text-emerald-600"
        />

      </div>

      {/* REVIEW SUMMARY */}

      <div className="grid grid-cols-2 gap-3">

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-[10px] font-semibold text-emerald-700">
            Verified submissions
          </p>

          <p className="mt-2 text-xl font-bold text-emerald-800">
            {verifiedCount}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <p className="text-[10px] font-semibold text-rose-700">
            Rejected submissions
          </p>

          <p className="mt-2 text-xl font-bold text-rose-800">
            {rejectedCount}
          </p>
        </div>

      </div>

      {/* MANAGEMENT TABS */}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">

        <button
          type="button"
          onClick={() => changeTab("Progress")}
          className={`flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition ${
            tab === "Progress"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          <BookOpen size={15} />
          Learning progress
          <span className="rounded-full bg-black/10 px-2 py-0.5 text-[9px]">
            {data.progress.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => changeTab("Certificates")}
          className={`flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition ${
            tab === "Certificates"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          <FileCheck2 size={15} />
          Certificate submissions
          <span className="rounded-full bg-black/10 px-2 py-0.5 text-[9px]">
            {data.submissions.length}
          </span>
        </button>

      </div>

      {/* SEARCH */}

      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={
            tab === "Progress"
              ? "Search student, roll number, course or provider..."
              : "Search student, certificate, course or provider..."
          }
          className="min-h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {/* STATUS FILTERS */}

      <div className="flex flex-wrap gap-2">

        {(tab === "Progress"
          ? (["All", "In progress", "Completed"] as const)
          : (["All", "Pending", "Verified", "Rejected"] as const)
        ).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-lg border px-3 py-2 text-[10px] font-semibold transition ${
              statusFilter === status
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-500 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900"
            }`}
          >
            {status}
          </button>
        ))}

      </div>

      {/* LEARNING PROGRESS LIST */}

      {tab === "Progress" && (
        <section className="space-y-3">

          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Student learning records
            </h2>

            <span className="text-[10px] text-slate-500">
              {filteredProgress.length} record(s)
            </span>
          </div>

          {filteredProgress.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">

              {filteredProgress.map((record) => (
                <ProgressCard
                  key={record.id}
                  record={record}
                  student={findStudent(record.student_id)}
                />
              ))}

            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">

              <BookOpen
                size={28}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-4 text-sm font-semibold text-slate-800 dark:text-white">
                No learning records found
              </h3>

              <p className="mt-2 text-xs text-slate-500">
                Student progress will appear here once students start
                tracking courses.
              </p>

            </div>
          )}

        </section>
      )}

      {/* CERTIFICATE SUBMISSIONS LIST */}

      {tab === "Certificates" && (
        <section className="space-y-3">

          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Submitted certificates
            </h2>

            <span className="text-[10px] text-slate-500">
              {filteredSubmissions.length} submission(s)
            </span>
          </div>

          {filteredSubmissions.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">

              {filteredSubmissions.map((record) => (
                <CertificateCard
                  key={record.id}
                  record={record}
                  student={findStudent(record.student_id)}
                  reviewing={reviewingId === record.id}
                  loadingEvidence={loadingEvidenceId === record.id}
                  onViewEvidence={handleViewEvidence}
                  onVerify={(item) => void handleVerify(item)}
                  onReject={openRejectionForm}
                />
              ))}

            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">

              <FileText
                size={28}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-4 text-sm font-semibold text-slate-800 dark:text-white">
                No certificate submissions found
              </h3>

              <p className="mt-2 text-xs text-slate-500">
                Certificates submitted by students will appear here
                for administrative review.
              </p>

            </div>
          )}

        </section>
      )}

      {/* REJECTION MODAL */}

      {rejectTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-5">

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="rejection-title"
            className="my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >

            <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">

              <div>
                <h2
                  id="rejection-title"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  Reject certificate
                </h2>

                <p className="mt-1 text-[10px] text-slate-500">
                  {rejectTarget.certificate_name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeRejectionForm}
                disabled={submittingRejection}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
                aria-label="Close rejection form"
              >
                <X size={18} />
              </button>

            </div>

            <form
              onSubmit={handleRejectSubmit}
              className="space-y-4 p-5"
            >

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-[10px] leading-relaxed text-amber-800">
                  The rejection reason will be saved and shown to the
                  student in their Certification Hub.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Rejection reason *
                </label>

                <textarea
                  required
                  minLength={5}
                  maxLength={1000}
                  rows={4}
                  value={rejectionReason}
                  onChange={(event) =>
                    setRejectionReason(event.target.value)
                  }
                  placeholder="Explain why this certificate evidence cannot be accepted..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-rose-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />

                <p className="mt-1 text-right text-[9px] text-slate-400">
                  {rejectionReason.length}/1000
                </p>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeRejectionForm}
                  disabled={submittingRejection}
                  className="min-h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Go back
                </button>

                <button
                  type="submit"
                  disabled={
                    submittingRejection ||
                    rejectionReason.trim().length < 5
                  }
                  className="flex min-h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submittingRejection ? (
                    <LoaderCircle
                      size={14}
                      className="animate-spin"
                    />
                  ) : (
                    <XCircle size={14} />
                  )}

                  Confirm rejection
                </button>

              </div>

            </form>

          </section>

        </div>
      )}

      {/* PRIVATE CERTIFICATE PREVIEW */}

      {evidencePreview && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/80 p-3 sm:p-5">

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="evidence-preview-title"
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
          >

            <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-700">

              <div className="flex items-center gap-2">
                <FileCheck2
                  size={17}
                  className="text-blue-600"
                />

                <div>
                  <h2
                    id="evidence-preview-title"
                    className="text-sm font-bold text-slate-900 dark:text-white"
                  >
                    Certificate evidence
                  </h2>

                  <p className="mt-0.5 text-[9px] text-slate-500">
                    Private preview · Signed URL expires after 60 seconds
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">

                <a
                  href={evidencePreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  <ExternalLink size={13} />
                  Open
                </a>

                <button
                  type="button"
                  onClick={() => setEvidencePreview(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close certificate preview"
                >
                  <X size={18} />
                </button>

              </div>

            </div>

            <div className="min-h-[55vh] flex-1 overflow-auto bg-slate-100 p-2 dark:bg-slate-950">

              {evidencePreview.isPdf ? (
                <iframe
                  title="Submitted certificate PDF"
                  src={evidencePreview.url}
                  className="h-[70vh] w-full rounded-lg bg-white"
                />
              ) : (
                <img
                  src={evidencePreview.url}
                  alt="Submitted certificate evidence"
                  className="mx-auto max-h-[75vh] max-w-full rounded-lg object-contain"
                />
              )}

            </div>

          </section>

        </div>
      )}

      {/* FOOTER */}

      <p className="flex items-start gap-2 text-[10px] leading-relaxed text-slate-400">
        <ShieldCheck size={14} className="mt-0.5 shrink-0" />
        Only Central Admin can review certificate submissions. A verified
        status means CampusFlow Admin reviewed the uploaded evidence; it
        does not independently authenticate the certificate with the
        external provider.
      </p>

    </div>
  );
}
