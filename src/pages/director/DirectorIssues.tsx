import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Filter,
  MapPin,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

// =====================================================
// TYPES
// =====================================================

type IssueStatus =
  | "submitted"
  | "under-review"
  | "in-progress"
  | "resolved"
  | "rejected";

type IssueFilter = "all" | IssueStatus;

interface DirectorIssue {
  id: string;
  type: string;
  category: string;
  title: string;
  description: string;
  location: string;

  is_confidential: boolean;
  attachment_path: string | null;

  status: IssueStatus;
  admin_response: string | null;
  responded_by: string | null;
  responded_at: string | null;

  created_at: string;
  updated_at: string;

  student_name: string;
  student_id: string | null;
}

interface IssueStatistics {
  total: number;
  submitted: number;
  under_review: number;
  in_progress: number;
  resolved: number;
  rejected: number;
}

interface IssuesResponse {
  issues?: DirectorIssue[];
  statistics?: IssueStatistics;
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}

interface Feedback {
  type: "success" | "error";
  message: string;
}

// =====================================================
// CONSTANTS
// =====================================================

const PAGE_SIZE_OPTIONS = [20, 50, 100];

const EMPTY_STATISTICS: IssueStatistics = {
  total: 0,
  submitted: 0,
  under_review: 0,
  in_progress: 0,
  resolved: 0,
  rejected: 0,
};

const STATUS_OPTIONS: {
  value: IssueFilter;
  label: string;
}[] = [
  { value: "all", label: "All Issues" },
  { value: "submitted", label: "Submitted" },
  { value: "under-review", label: "Under Review" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "rejected", label: "Rejected" },
];

const STATUS_LABELS: Record<IssueStatus, string> = {
  submitted: "Submitted",
  "under-review": "Under Review",
  "in-progress": "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

// =====================================================
// HELPERS
// =====================================================

function formatDate(value: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getAttachmentName(path: string | null): string | null {
  if (!path) return null;

  const parts = path.split("/");
  return parts[parts.length - 1] || "Attached file";
}

function getIssueInitials(title: string): string {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("") || "CF";
}

// =====================================================
// STATUS BADGE
// =====================================================

function StatusBadge({
  status,
}: {
  status: IssueStatus;
}) {
  const styles: Record<IssueStatus, string> = {
    submitted:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",

    "under-review":
      "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",

    "in-progress":
      "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",

    resolved:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",

    rejected:
      "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${styles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {STATUS_LABELS[status]}
    </span>
  );
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof FileText;
}) {
  return (
    <div className="rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] p-5 shadow-sm dark:border-[#303036] dark:bg-[#141416]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#85766B] dark:text-slate-400">
            {title}
          </p>

          <p className="mt-3 text-3xl font-extrabold text-[#382A22] dark:text-white">
            {value.toLocaleString("en-IN")}
          </p>

          <p className="mt-1 text-[10px] text-[#9A897C] dark:text-slate-500">
            {description}
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// =====================================================
// DETAIL ROW
// =====================================================

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-[#E9DBCE] py-3 last:border-0 dark:border-[#303036] sm:flex-row sm:justify-between sm:gap-5">
      <span className="shrink-0 text-xs text-[#85766B] dark:text-slate-400">
        {label}
      </span>

      <span className="break-all text-xs font-semibold text-[#382A22] dark:text-slate-200 sm:text-right">
        {value}
      </span>
    </div>
  );
}

// =====================================================
// ISSUE CARD
// =====================================================

function IssueCard({
  issue,
  selected,
  onClick,
}: {
  issue: DirectorIssue;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border p-4 text-left transition ${
        selected
          ? "border-[#315C67] bg-[#EDF4F1] shadow-sm dark:border-teal-700 dark:bg-[#172725]"
          : "border-[#E9DBCE] bg-[#FFF9F2] hover:border-[#C9A68D] hover:shadow-md dark:border-[#303036] dark:bg-[#141416] dark:hover:border-[#615044]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F3E5D7] text-xs font-extrabold text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
            {getIssueInitials(issue.title)}
          </div>

          <div className="min-w-0">
            <h3 className="line-clamp-2 text-sm font-extrabold text-[#382A22] dark:text-white">
              {issue.title}
            </h3>

            <p className="mt-1 text-[10px] text-[#85766B] dark:text-slate-400">
              ID: {issue.id.slice(0, 8)}
            </p>
          </div>
        </div>

        <StatusBadge status={issue.status} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-[#F3EAE1] px-2 py-1 text-[9px] font-semibold text-[#604735] dark:bg-[#202024] dark:text-slate-300">
          {issue.type}
        </span>

        <span className="rounded-md bg-[#F3EAE1] px-2 py-1 text-[9px] font-semibold text-[#604735] dark:bg-[#202024] dark:text-slate-300">
          {issue.category}
        </span>

        {issue.is_confidential && (
          <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-1 text-[9px] font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
            <ShieldCheck size={10} />
            Confidential
          </span>
        )}
      </div>

      <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-[#85766B] dark:text-slate-400">
        {issue.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E9DBCE] pt-3 dark:border-[#303036]">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-[10px] text-[#85766B] dark:text-slate-400">
          <UserRound size={12} />
          {issue.is_confidential
            ? "Anonymous Student"
            : issue.student_name}
        </span>

        <span className="shrink-0 text-[10px] text-[#9A897C] dark:text-slate-500">
          {formatDate(issue.created_at)}
        </span>
      </div>
    </button>
  );
}

// =====================================================
// ISSUE DETAILS
// =====================================================

function IssueDetails({
  issue,
}: {
  issue: DirectorIssue;
}) {
  const attachmentName = getAttachmentName(
    issue.attachment_path
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] dark:border-[#303036] dark:bg-[#141416]">
      {/* HEADER */}

      <div className="border-b border-[#E9DBCE] p-5 dark:border-[#303036] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A897C] dark:text-slate-500">
            Issue ID · {issue.id.slice(0, 8)}
          </span>

          <StatusBadge status={issue.status} />
        </div>

        <h2 className="mt-4 break-words text-xl font-extrabold text-[#382A22] dark:text-white">
          {issue.title}
        </h2>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-[#F3EAE1] px-2.5 py-1 text-[10px] font-semibold text-[#604735] dark:bg-[#202024] dark:text-slate-300">
            {issue.type}
          </span>

          <span className="rounded-md bg-[#F3EAE1] px-2.5 py-1 text-[10px] font-semibold text-[#604735] dark:bg-[#202024] dark:text-slate-300">
            {issue.category}
          </span>

          {issue.is_confidential && (
            <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
              <ShieldCheck size={12} />
              Confidential submission
            </span>
          )}
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-6">

        {/* REPORT DESCRIPTION */}

        <section>
          <h3 className="text-sm font-extrabold text-[#382A22] dark:text-white">
            Report Description
          </h3>

          <div className="mt-3 whitespace-pre-wrap rounded-xl border border-[#E9DBCE] bg-white/60 p-4 text-xs leading-relaxed text-[#604735] dark:border-[#303036] dark:bg-[#202024] dark:text-slate-300">
            {issue.description}
          </div>
        </section>

        {/* REPORTER INFORMATION */}

        <section>
          <h3 className="mb-3 text-sm font-extrabold text-[#382A22] dark:text-white">
            Reporter Information
          </h3>

          <div className="rounded-xl border border-[#E9DBCE] bg-white/50 px-4 dark:border-[#303036] dark:bg-[#202024]/50">
            <DetailRow
              label="Reporter"
              value={
                issue.is_confidential
                  ? "Anonymous Student"
                  : issue.student_name || "Student"
              }
            />

            <DetailRow
              label="Student ID"
              value={
                issue.is_confidential
                  ? "Protected"
                  : issue.student_id || "Not available"
              }
            />

            <DetailRow
              label="Confidential submission"
              value={issue.is_confidential ? "Yes" : "No"}
            />
          </div>

          {issue.is_confidential && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50 p-3 dark:border-violet-900 dark:bg-violet-950/30">
              <ShieldCheck
                size={15}
                className="mt-0.5 shrink-0 text-violet-600 dark:text-violet-300"
              />

              <p className="text-[10px] leading-relaxed text-violet-800 dark:text-violet-200">
                This report was submitted confidentially.
                The reporter's identity remains protected in
                the Director's standard oversight view.
              </p>
            </div>
          )}
        </section>

        {/* LOCATION */}

        <section>
          <h3 className="mb-3 text-sm font-extrabold text-[#382A22] dark:text-white">
            Campus Location
          </h3>

          <div className="flex items-start gap-3 rounded-xl border border-[#E9DBCE] bg-white/50 p-4 dark:border-[#303036] dark:bg-[#202024]/50">
            <MapPin
              size={17}
              className="mt-0.5 shrink-0 text-[#A85E32]"
            />

            <p className="text-xs leading-relaxed text-[#604735] dark:text-slate-300">
              {issue.location || "Not provided"}
            </p>
          </div>
        </section>

        {/* ATTACHMENT */}

        <section>
          <h3 className="mb-3 text-sm font-extrabold text-[#382A22] dark:text-white">
            Supporting Attachment
          </h3>

          <div className="flex items-center gap-3 rounded-xl border border-[#E9DBCE] bg-white/50 p-4 dark:border-[#303036] dark:bg-[#202024]/50">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
              <Paperclip size={18} />
            </div>

            <div className="min-w-0">
              <p className="break-all text-xs font-semibold text-[#382A22] dark:text-white">
                {attachmentName || "No attachment"}
              </p>

              <p className="mt-1 text-[10px] text-[#85766B] dark:text-slate-400">
                {attachmentName
                  ? "Attachment recorded with submission"
                  : "No supporting file was submitted"}
              </p>
            </div>
          </div>
        </section>

        {/* ADMINISTRATION RESPONSE */}

        <section>
          <h3 className="mb-3 text-sm font-extrabold text-[#382A22] dark:text-white">
            Administration Response
          </h3>

          {issue.admin_response ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
              <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300">
                <MessageSquare size={15} />

                <span className="text-xs font-bold">
                  Official response recorded
                </span>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-blue-900 dark:text-blue-200">
                {issue.admin_response}
              </p>

              {issue.responded_at && (
                <p className="mt-3 text-[10px] text-blue-700 dark:text-blue-400">
                  Responded on {formatDateTime(issue.responded_at)}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#D8C8B8] p-4 text-center dark:border-[#383036]">
              <MessageSquare
                size={21}
                className="mx-auto text-[#A58D7C]"
              />

              <p className="mt-2 text-xs font-semibold text-[#604735] dark:text-slate-300">
                No administration response recorded
              </p>
            </div>
          )}
        </section>

        {/* TIMELINE */}

        <section>
          <h3 className="mb-3 text-sm font-extrabold text-[#382A22] dark:text-white">
            Submission Timeline
          </h3>

          <div className="rounded-xl border border-[#E9DBCE] bg-white/50 px-4 dark:border-[#303036] dark:bg-[#202024]/50">
            <DetailRow
              label="Submitted"
              value={formatDateTime(issue.created_at)}
            />

            <DetailRow
              label="Last updated"
              value={formatDateTime(issue.updated_at)}
            />

            <DetailRow
              label="Response date"
              value={formatDateTime(issue.responded_at)}
            />

            <DetailRow
              label="Current status"
              value={STATUS_LABELS[issue.status]}
            />
          </div>
        </section>

        {/* READ ONLY NOTICE */}

        <div className="flex items-start gap-2 rounded-xl border border-[#E5D8CC] bg-[#F8F0E8] p-4 dark:border-[#383036] dark:bg-[#202024]">
          <ShieldCheck
            size={17}
            className="mt-0.5 shrink-0 text-[#A85E32] dark:text-orange-300"
          />

          <p className="text-[10px] leading-relaxed text-[#604735] dark:text-slate-300">
            Director oversight mode: this report is view-only.
            Status changes and administration responses remain
            in the authorized administration workflow.
          </p>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// MAIN DIRECTOR ISSUES PAGE
// =====================================================

export default function DirectorIssues() {

  // ---------------------------------------------------
  // DIRECTORY STATE
  // ---------------------------------------------------

  const [issues, setIssues] = useState<DirectorIssue[]>([]);

  const [statistics, setStatistics] =
    useState<IssueStatistics>(EMPTY_STATISTICS);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ---------------------------------------------------
  // SEARCH AND FILTERS
  // ---------------------------------------------------

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState<IssueFilter>("all");

  // ---------------------------------------------------
  // PAGINATION
  // ---------------------------------------------------

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [totalIssues, setTotalIssues] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const requestId = useRef(0);

  // ---------------------------------------------------
  // SELECTED ISSUE
  // ---------------------------------------------------

  const [selectedIssueId, setSelectedIssueId] =
    useState<string | null>(null);

  const selectedIssue = useMemo(
    () =>
      issues.find((issue) => issue.id === selectedIssueId) ??
      null,
    [issues, selectedIssueId]
  );

  // ---------------------------------------------------
  // FEEDBACK
  // ---------------------------------------------------

  const [feedback, setFeedback] =
    useState<Feedback | null>(null);

  // ===================================================
  // DEBOUNCED SEARCH
  // ===================================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // ===================================================
  // LOAD ISSUES
  // ===================================================

  const loadIssues = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setError("");

    try {
      const { data, error: rpcError } =
        await supabase.rpc("director_list_issues", {
          p_search: search || null,
          p_status: filter,
          p_page: page,
          p_page_size: pageSize,
        });

      if (rpcError) {
        throw rpcError;
      }

      const result =
        data as unknown as IssuesResponse;

      if (currentRequest !== requestId.current) {
        return;
      }

      const rows = Array.isArray(result?.issues)
        ? result.issues
        : [];

      setIssues(rows);

      setStatistics({
        total: Number(result.statistics?.total ?? 0),
        submitted: Number(
          result.statistics?.submitted ?? 0
        ),
        under_review: Number(
          result.statistics?.under_review ?? 0
        ),
        in_progress: Number(
          result.statistics?.in_progress ?? 0
        ),
        resolved: Number(
          result.statistics?.resolved ?? 0
        ),
        rejected: Number(
          result.statistics?.rejected ?? 0
        ),
      });

      setTotalIssues(Number(result?.total ?? 0));
      setTotalPages(Number(result?.total_pages ?? 0));

      // Keep the selected issue when it remains on this page.
      if (
        selectedIssueId &&
        !rows.some((issue) => issue.id === selectedIssueId)
      ) {
        setSelectedIssueId(rows[0]?.id ?? null);
      } else if (!selectedIssueId && rows.length > 0) {
        setSelectedIssueId(rows[0].id);
      }
    } catch (err) {
      if (currentRequest !== requestId.current) {
        return;
      }

      console.error("Director issues error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load campus issues."
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [
    search,
    filter,
    page,
    pageSize,
    selectedIssueId,
  ]);

  useEffect(() => {
    void loadIssues();

    return () => {
      requestId.current += 1;
    };
  }, [loadIssues]);

  // ===================================================
  // REFRESH
  // ===================================================

  async function handleRefresh() {
    setFeedback(null);
    await loadIssues();
  }

  // ===================================================
  // PAGINATION
  // ===================================================

  const pageNumbers = useMemo(() => {
    if (totalPages <= 0) return [];

    const visibleCount = Math.min(5, totalPages);

    const start = Math.max(
      1,
      Math.min(
        page - 2,
        totalPages - visibleCount + 1
      )
    );

    return Array.from(
      { length: visibleCount },
      (_, index) => start + index
    );
  }, [page, totalPages]);

  const firstRecord =
    totalIssues === 0 ? 0 : (page - 1) * pageSize + 1;

  const lastRecord = Math.min(
    page * pageSize,
    totalIssues
  );

  // ===================================================
  // FILTER LABEL
  // ===================================================

  const selectedFilterLabel =
    STATUS_OPTIONS.find((item) => item.value === filter)
      ?.label ?? "All Issues";

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <main className="min-h-screen bg-[#F3EAE1] px-4 py-6 dark:bg-[#09090B] sm:px-7 sm:py-8 lg:px-12">

      <div className="mx-auto w-full max-w-[1500px]">

        {/* HEADER */}

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/director/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-[#A85E32] transition hover:underline dark:text-orange-300"
            >
              <ChevronLeft size={15} />
              Back to Director Overview
            </Link>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#263F56] text-white">
                <ShieldCheck size={24} />
              </div>

              <div>
                <h1 className="text-xl font-extrabold text-[#382A22] dark:text-white">
                  Issues Oversight
                </h1>

                <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#A85E32] dark:text-orange-300">
                  DIRECTOR · READ ONLY
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={loading}
            className="flex min-h-10 items-center gap-2 rounded-xl border border-[#E5D8CC] bg-[#FFF9F2] px-4 text-xs font-semibold text-[#604735] transition hover:bg-[#F8F0E8] disabled:opacity-50 dark:border-[#303036] dark:bg-[#141416] dark:text-slate-300"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />

            Refresh
          </button>
        </header>

        {/* INTRODUCTION */}

        <section className="mt-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5D8CC] bg-[#FFF9F2] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#856047] dark:border-[#303036] dark:bg-[#141416] dark:text-orange-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Director access verified
          </div>

          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#382A22] dark:text-white">
            Campus Issues
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#85766B] dark:text-slate-400">
            Review student complaints, suggestions, issue
            categories, resolution progress and official
            administration responses.
          </p>
        </section>

        {/* FEEDBACK */}

        {feedback && (
          <div
            className={`mt-5 rounded-xl border p-4 text-xs ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* STATISTICS */}

        <section className="mt-8">
          <div className="mb-4">
            <h3 className="text-lg font-extrabold text-[#382A22] dark:text-white">
              Issue Statistics
            </h3>

            <p className="mt-1 text-xs text-[#85766B] dark:text-slate-400">
              Counts cover all campus submissions, not just
              the currently selected page.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Total Issues"
              value={statistics.total}
              description="All recorded submissions"
              icon={FileText}
            />

            <StatCard
              title="New Submissions"
              value={statistics.submitted}
              description="Awaiting initial review"
              icon={AlertCircle}
            />

            <StatCard
              title="Under Review"
              value={statistics.under_review}
              description="Currently being reviewed"
              icon={Search}
            />

            <StatCard
              title="In Progress"
              value={statistics.in_progress}
              description="Resolution underway"
              icon={Clock3}
            />

            <StatCard
              title="Resolved"
              value={statistics.resolved}
              description="Marked as resolved"
              icon={CheckCircle2}
            />

            <StatCard
              title="Rejected"
              value={statistics.rejected}
              description="Marked as rejected"
              icon={XCircle}
            />
          </div>
        </section>

        {/* DIRECTORY */}

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-[#382A22] dark:text-white">
                Submission Directory
              </h3>

              <p className="mt-1 text-xs text-[#85766B] dark:text-slate-400">
                Search and inspect individual student submissions.
              </p>
            </div>

            <span className="rounded-lg bg-[#EAD8C9] px-3 py-1.5 text-[10px] font-bold text-[#604735] dark:bg-[#302116] dark:text-orange-200">
              {totalIssues.toLocaleString("en-IN")} Total Issues
            </span>
          </div>

          {/* SEARCH */}

          <div className="relative mt-6">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9A897C]"
            />

            <input
              type="search"
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              placeholder="Search issue title, description, category, location or issue ID..."
              className="min-h-12 w-full rounded-xl border border-[#E5D8CC] bg-[#FFF9F2] pl-11 pr-4 text-sm text-[#382A22] outline-none transition placeholder:text-[#A99B8F] focus:border-[#B96F3E] focus:ring-2 focus:ring-[#B96F3E]/10 dark:border-[#303036] dark:bg-[#141416] dark:text-white dark:placeholder:text-slate-600"
            />
          </div>

          {/* FILTERS */}

          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            <Filter
              size={15}
              className="shrink-0 text-[#85766B]"
            />

            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setFilter(option.value);
                  setPage(1);
                  setSelectedIssueId(null);
                }}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  filter === option.value
                    ? "bg-[#263F56] text-white"
                    : "border border-[#E5D8CC] bg-[#FFF9F2] text-[#604735] hover:bg-[#F8F0E8] dark:border-[#303036] dark:bg-[#141416] dark:text-slate-300 dark:hover:bg-[#202024]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {/* TOOLBAR */}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#85766B] dark:text-slate-400">
              Showing{" "}
              <strong className="text-[#382A22] dark:text-white">
                {firstRecord.toLocaleString("en-IN")}–
                {lastRecord.toLocaleString("en-IN")}
              </strong>{" "}
              of{" "}
              <strong className="text-[#382A22] dark:text-white">
                {totalIssues.toLocaleString("en-IN")}
              </strong>{" "}
              submissions
            </p>

            <label className="flex items-center gap-2 text-xs text-[#85766B] dark:text-slate-400">
              Per page

              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                  setSelectedIssueId(null);
                }}
                className="rounded-lg border border-[#E5D8CC] bg-[#FFF9F2] px-3 py-2 text-xs font-semibold text-[#382A22] outline-none dark:border-[#303036] dark:bg-[#141416] dark:text-white"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* ERROR */}

          {!loading && error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/30">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
                <XCircle size={18} />

                <h4 className="text-sm font-bold">
                  Unable to load issues
                </h4>
              </div>

              <p className="mt-2 break-words text-xs text-red-700 dark:text-red-400">
                {error}
              </p>

              <button
                type="button"
                onClick={() => void loadIssues()}
                className="mt-4 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          )}

          {/* MAIN WORKSPACE */}

          {!error && (
            <div className="mt-6 grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">

              {/* ISSUE LIST */}

              <div className="min-w-0">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-[#382A22] dark:text-white">
                    {selectedFilterLabel}
                  </h4>

                  <span className="text-[10px] text-[#85766B] dark:text-slate-400">
                    {issues.length} loaded
                  </span>
                </div>

                {loading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-36 animate-pulse rounded-2xl bg-[#E5D8CC] dark:bg-[#202024]"
                      />
                    ))}
                  </div>
                ) : issues.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#D8C8B8] bg-[#FFF9F2] px-5 py-14 text-center dark:border-[#383036] dark:bg-[#141416]">
                    <FileText
                      size={34}
                      className="mx-auto text-[#A58D7C]"
                    />

                    <h4 className="mt-3 text-sm font-bold text-[#382A22] dark:text-white">
                      No submissions found
                    </h4>

                    <p className="mt-2 text-xs text-[#85766B] dark:text-slate-400">
                      Try a different search or status filter.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput("");
                        setSearch("");
                        setFilter("all");
                        setPage(1);
                      }}
                      className="mt-4 text-xs font-bold text-[#A85E32] hover:underline dark:text-orange-300"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {issues.map((issue) => (
                      <IssueCard
                        key={issue.id}
                        issue={issue}
                        selected={selectedIssueId === issue.id}
                        onClick={() =>
                          setSelectedIssueId(issue.id)
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* ISSUE DETAIL PANEL */}

              <div className="min-w-0 xl:sticky xl:top-5">
                {loading && !selectedIssue ? (
                  <div className="h-[500px] animate-pulse rounded-2xl bg-[#E5D8CC] dark:bg-[#202024]" />
                ) : selectedIssue ? (
                  <IssueDetails issue={selectedIssue} />
                ) : (
                  <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8C8B8] bg-[#FFF9F2] p-8 text-center dark:border-[#383036] dark:bg-[#141416]">
                    <MessageSquare
                      size={32}
                      className="text-[#A58D7C]"
                    />

                    <h4 className="mt-3 text-sm font-bold text-[#382A22] dark:text-white">
                      Select an issue
                    </h4>

                    <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#85766B] dark:text-slate-400">
                      Choose a submission from the directory to
                      inspect its details and administration response.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PAGINATION */}

          {!loading && !error && totalPages > 1 && (
            <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] p-4 dark:border-[#303036] dark:bg-[#141416] sm:flex-row">
              <p className="text-xs text-[#85766B] dark:text-slate-400">
                Page{" "}
                <strong className="text-[#382A22] dark:text-white">
                  {page}
                </strong>{" "}
                of{" "}
                <strong className="text-[#382A22] dark:text-white">
                  {totalPages}
                </strong>
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setSelectedIssueId(null);
                  }}
                  disabled={page === 1}
                  className="rounded-lg border border-[#E5D8CC] px-3 py-2 text-xs font-bold text-[#604735] disabled:opacity-40 dark:border-[#303036] dark:text-slate-300"
                >
                  First
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPage((current) =>
                      Math.max(1, current - 1)
                    );
                    setSelectedIssueId(null);
                  }}
                  disabled={page === 1}
                  aria-label="Previous page"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5D8CC] text-[#604735] disabled:opacity-40 dark:border-[#303036] dark:text-slate-300"
                >
                  <ChevronLeft size={16} />
                </button>

                {pageNumbers.map((number) => (
                  <button
                    key={number}
                    type="button"
                    onClick={() => {
                      setPage(number);
                      setSelectedIssueId(null);
                    }}
                    className={`h-9 min-w-9 rounded-lg px-2 text-xs font-bold ${
                      number === page
                        ? "bg-[#263F56] text-white"
                        : "border border-[#E5D8CC] text-[#604735] dark:border-[#303036] dark:text-slate-300"
                    }`}
                  >
                    {number}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setPage((current) =>
                      Math.min(totalPages, current + 1)
                    );
                    setSelectedIssueId(null);
                  }}
                  disabled={page === totalPages}
                  aria-label="Next page"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5D8CC] text-[#604735] disabled:opacity-40 dark:border-[#303036] dark:text-slate-300"
                >
                  <ChevronRight size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPage(totalPages);
                    setSelectedIssueId(null);
                  }}
                  disabled={page === totalPages}
                  className="rounded-lg border border-[#E5D8CC] px-3 py-2 text-xs font-bold text-[#604735] disabled:opacity-40 dark:border-[#303036] dark:text-slate-300"
                >
                  Last
                </button>
              </div>
            </div>
          )}
        </section>

        {/* FOOTER */}

        <footer className="mt-12 border-t border-[#E5D8CC] py-6 text-center dark:border-[#303036]">
          <div className="flex items-center justify-center gap-2">
            <ShieldCheck
              size={14}
              className="text-[#A85E32] dark:text-orange-300"
            />

            <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#85766B] dark:text-slate-500">
              CampusFlow Director Console
            </p>
          </div>

          <p className="mt-2 text-[10px] text-[#A99B8F] dark:text-slate-600">
            Institutional issue oversight · Read-only access
          </p>
        </footer>
      </div>
    </main>
  );
}