import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Filter,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  X,
  MapPin,
  RefreshCw,
} from "lucide-react";

import type {
  CampusIssue,
  IssueCategory,
  IssueStatus,
  IssueType,
} from "../../types/issues";

import {
  createIssue,
  getStudentIssues,
} from "../../lib/issues";

// =====================================================
// TYPES
// =====================================================

type IssueFilter = "all" | "open" | "resolved";

// =====================================================
// CONSTANTS
// =====================================================

const categories: IssueCategory[] = [
  "Classroom & Infrastructure",
  "IT & Network",
  "Cleanliness",
  "Faculty & Academics",
  "Administration",
  "Safety & Security",
  "Other",
];

const statusLabels: Record<IssueStatus, string> = {
  submitted: "Submitted",
  "under-review": "Under Review",
  "in-progress": "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

const statusStyles: Record<IssueStatus, string> = {
  submitted:
    "border-blue-400/20 bg-blue-500/10 text-blue-300",

  "under-review":
    "border-amber-400/20 bg-amber-500/10 text-amber-300",

  "in-progress":
    "border-violet-400/20 bg-violet-500/10 text-violet-300",

  resolved:
    "border-emerald-400/20 bg-emerald-500/10 text-emerald-300",

  rejected:
    "border-red-400/20 bg-red-500/10 text-red-300",
};

const initialForm = {
  type: "complaint" as IssueType,
  category: "Classroom & Infrastructure" as IssueCategory,
  title: "",
  description: "",
  location: "",
  isConfidential: false,
};

const panelClass =
  "rounded-2xl border border-[#292929] bg-[#151515]";

const inputClass =
  "min-h-11 w-full rounded-xl border border-[#353535] bg-[#101010] px-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-slate-300";

// =====================================================
// HELPERS
// =====================================================

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isOpenIssue(status: IssueStatus): boolean {
  return (
    status === "submitted" ||
    status === "under-review" ||
    status === "in-progress"
  );
}

// =====================================================
// STATUS BADGE
// =====================================================

function StatusBadge({
  status,
}: {
  status: IssueStatus;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {statusLabels[status]}
    </span>
  );
}

// =====================================================
// ISSUE CARD
// =====================================================

function IssueCard({
  issue,
}: {
  issue: CampusIssue;
}) {
  return (
    <article className="rounded-2xl border border-[#292929] bg-[#151515] p-4 transition duration-200 hover:border-[#414141] sm:p-5">

      {/* Card heading */}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">

          {/* Metadata */}

          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              {issue.id.slice(0, 8)}
            </span>

            <span className="rounded-md border border-[#353535] bg-[#202020] px-2 py-1 text-[10px] font-medium capitalize text-slate-300">
              {issue.type}
            </span>

            {issue.isConfidential && (
              <span className="inline-flex items-center gap-1 rounded-md border border-violet-400/20 bg-violet-500/10 px-2 py-1 text-[10px] font-semibold text-violet-300">
                <ShieldCheck size={11} />
                Confidential
              </span>
            )}
          </div>

          {/* Title */}

          <h3 className="break-words text-sm font-bold leading-relaxed text-white">
            {issue.title}
          </h3>

          {/* Description */}

          <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-slate-400">
            {issue.description}
          </p>
        </div>

        <StatusBadge status={issue.status} />
      </div>

      {/* Issue metadata */}

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#292929] pt-3 text-[10px] text-slate-500">
        <span className="flex items-center gap-1.5">
          <FileText size={13} />
          {issue.category}
        </span>

        <span className="flex items-center gap-1.5">
          <CalendarDays size={13} />
          {formatDate(issue.createdAt)}
        </span>

        <span className="flex items-center gap-1.5">
          <MapPin size={13} />
          {issue.location}
        </span>
      </div>

      {/* Administration response */}

      {issue.adminResponse && (
        <div className="mt-4 rounded-xl border border-blue-400/20 bg-blue-500/[0.07] p-4">

          <div className="flex items-center gap-2 text-blue-300">
            <ShieldCheck size={16} />

            <span className="text-xs font-semibold">
              Administration response
            </span>
          </div>

          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">
            {issue.adminResponse}
          </p>

          {issue.respondedAt && (
            <p className="mt-3 border-t border-blue-400/10 pt-2 text-[10px] text-slate-500">
              Updated {formatDate(issue.respondedAt)}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function Issues() {
  const [issues, setIssues] = useState<CampusIssue[]>([]);

  const [filter, setFilter] =
    useState<IssueFilter>("all");

  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  // ===================================================
  // LOAD STUDENT ISSUES
  // ===================================================

  const refreshIssues = useCallback(
    async (showLoading = true) => {
      if (showLoading) {
        setLoading(true);
      }

      try {
        const result = await getStudentIssues();

        setIssues(result);
        setError("");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your issues.",
        );
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [],
  );

  // ===================================================
  // INITIAL LOAD AND FOCUS REFRESH
  // ===================================================

  useEffect(() => {
    void refreshIssues();

    const handleFocus = () => {
      void refreshIssues(false);
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshIssues]);

  // ===================================================
  // STATISTICS
  // ===================================================

  const statistics = useMemo(() => {
    return {
      total: issues.length,

      open: issues.filter((issue) =>
        isOpenIssue(issue.status),
      ).length,

      resolved: issues.filter(
        (issue) => issue.status === "resolved",
      ).length,
    };
  }, [issues]);

  // ===================================================
  // FILTER ISSUES
  // ===================================================

  const filteredIssues = useMemo(() => {
    if (filter === "open") {
      return issues.filter((issue) =>
        isOpenIssue(issue.status),
      );
    }

    if (filter === "resolved") {
      return issues.filter(
        (issue) => issue.status === "resolved",
      );
    }

    return issues;
  }, [issues, filter]);

  // ===================================================
  // FORM FIELD UPDATES
  // ===================================================

  function updateField<K extends keyof typeof initialForm>(
    field: K,
    value: (typeof initialForm)[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setSuccess("");
  }

  // ===================================================
  // SUBMIT ISSUE
  // ===================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");

    setSubmitting(true);

    try {
      const submittedConfidentially = form.isConfidential;

      await createIssue({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
      });

      setForm(initialForm);
      setShowForm(false);
      setFilter("all");

      await refreshIssues(false);

      setSuccess(
        submittedConfidentially
          ? "Your confidential issue has been submitted successfully."
          : "Your issue has been submitted successfully.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your issue.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ===================================================
  // PAGE UI
  // ===================================================

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-8">

      {/* =============================================
          HEADER
      ============================================= */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
            <MessageSquare size={15} />

            Campus support
          </div>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
            Issues & Feedback
          </h1>

          <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
            Report campus problems, share suggestions and track
            administration responses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm(true);
            setError("");
            setSuccess("");
          }}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 active:scale-[0.98]"
        >
          <Plus size={17} />

          New submission
        </button>
      </div>

      {/* =============================================
          STATISTICS
      ============================================= */}

      <div className="grid grid-cols-3 gap-2 sm:gap-4">

        {/* Total */}

        <div className={`${panelClass} p-3 sm:p-4`}>
          <div className="flex items-center gap-2 text-slate-400">
            <FileText size={16} />

            <span className="text-[10px] font-medium sm:text-xs">
              Total
            </span>
          </div>

          <p className="mt-3 text-xl font-bold tabular-nums text-white sm:text-2xl">
            {statistics.total}
          </p>
        </div>

        {/* Open */}

        <div className={`${panelClass} p-3 sm:p-4`}>
          <div className="flex items-center gap-2 text-amber-400">
            <Clock3 size={16} />

            <span className="text-[10px] font-medium sm:text-xs">
              Open
            </span>
          </div>

          <p className="mt-3 text-xl font-bold tabular-nums text-white sm:text-2xl">
            {statistics.open}
          </p>
        </div>

        {/* Resolved */}

        <div className={`${panelClass} p-3 sm:p-4`}>
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 size={16} />

            <span className="text-[10px] font-medium sm:text-xs">
              Resolved
            </span>
          </div>

          <p className="mt-3 text-xl font-bold tabular-nums text-white sm:text-2xl">
            {statistics.resolved}
          </p>
        </div>
      </div>

      {/* =============================================
          PRIVACY INFORMATION
      ============================================= */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-400/20 bg-blue-500/[0.07] p-4">
        <ShieldCheck
          size={18}
          className="mt-0.5 shrink-0 text-blue-300"
        />

        <p className="text-xs leading-relaxed text-slate-300">
          Your submissions are associated with your student
          account. You can view your own submissions and
          administration responses here.
        </p>
      </div>

      {/* =============================================
          SUCCESS MESSAGE
      ============================================= */}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-300"
        >
          <CheckCircle2
            size={16}
            className="mt-0.5 shrink-0"
          />

          {success}
        </div>
      )}

      {/* =============================================
          SUBMISSION FORM
      ============================================= */}

      {showForm && (
        <section className="overflow-hidden rounded-2xl border border-[#303030] bg-[#151515]">

          {/* Form heading */}

          <div className="flex items-center justify-between border-b border-[#292929] px-4 py-4 sm:px-5">

            <div>
              <h2 className="text-sm font-bold text-white">
                Submit a new issue
              </h2>

              <p className="mt-1 text-[10px] text-slate-400">
                Provide accurate details so the administration can help.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setError("");
              }}
              aria-label="Close submission form"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#252525] hover:text-white"
            >
              <X size={19} />
            </button>
          </div>

          {/* Form body */}

          <form
            onSubmit={handleSubmit}
            className="space-y-5 p-4 sm:p-5"
          >

            {/* Submission type */}

            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-slate-300">
                Submission type
              </legend>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    "complaint",
                    "suggestion",
                    "feedback",
                  ] as IssueType[]
                ).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => updateField("type", type)}
                    className={`min-h-11 rounded-xl border px-2 text-xs font-semibold capitalize transition ${
                      form.type === type
                        ? "border-blue-500/50 bg-blue-500/10 text-blue-300"
                        : "border-[#353535] bg-[#101010] text-slate-400 hover:border-blue-500/40 hover:text-white"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Category and location */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <label className="block">
                <span className={labelClass}>
                  Category
                </span>

                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField(
                      "category",
                      event.target.value as IssueCategory,
                    )
                  }
                  className={inputClass}
                >
                  {categories.map((category) => (
                    <option
                      key={category}
                      value={category}
                      className="bg-[#171717] text-white"
                    >
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className={labelClass}>
                  Campus location
                </span>

                <input
                  value={form.location}
                  onChange={(event) =>
                    updateField("location", event.target.value)
                  }
                  placeholder="e.g. Library, Room 204"
                  maxLength={150}
                  required
                  className={inputClass}
                />
              </label>
            </div>

            {/* Confidential submission */}

            <section
              className="rounded-xl border p-3 sm:p-4"
              style={{
                backgroundColor: "#21182b",
                borderColor: "#8056a8",
              }}
            >
              <label className="flex cursor-pointer items-start gap-3">

                <input
                  type="checkbox"
                  checked={form.isConfidential}
                  onChange={(event) =>
                    updateField(
                      "isConfidential",
                      event.target.checked,
                    )
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-violet-500"
                />

                <span className="min-w-0 flex-1">

                  <span
                    className="flex flex-wrap items-center gap-2 text-xs font-semibold"
                    style={{ color: "#f5edff" }}
                  >
                    <ShieldCheck
                      size={15}
                      style={{ color: "#c4a1ff" }}
                    />

                    Submit confidentially

                    {form.isConfidential && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
                        style={{
                          backgroundColor: "#493366",
                          color: "#ead9ff",
                        }}
                      >
                        Enabled
                      </span>
                    )}
                  </span>

                  <span
                    className="mt-1 block text-[11px] leading-relaxed"
                    style={{ color: "#d8c9e8" }}
                  >
                    Your name will be hidden in the normal
                    admin issue queue and shown as
                    "Anonymous Student".
                  </span>
                </span>
              </label>

              {form.isConfidential && (
                <div
                  className="mt-3 rounded-lg border p-3"
                  style={{
                    backgroundColor: "#30223e",
                    borderColor: "#604477",
                  }}
                >
                  <p
                    className="text-[10px] leading-relaxed"
                    style={{ color: "#eadcff" }}
                  >
                    Your identity remains linked to this report.
                    The primary Central Admin may access it when
                    there is a legitimate need to investigate
                    misuse or a serious report. Each identity reveal
                    is recorded. This prototype does not provide
                    production-grade anonymity.
                  </p>
                </div>
              )}
            </section>

            {/* Title */}

            <label className="block">
              <span className={labelClass}>
                Title
              </span>

              <input
                value={form.title}
                onChange={(event) =>
                  updateField("title", event.target.value)
                }
                placeholder="Briefly describe the issue"
                minLength={5}
                maxLength={120}
                required
                className={inputClass}
              />

              <p className="mt-1 text-right text-[10px] text-slate-500">
                {form.title.length}/120
              </p>
            </label>

            {/* Description */}

            <label className="block">
              <span className={labelClass}>
                Detailed description
              </span>

              <textarea
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Explain what happened and how it affects you..."
                minLength={15}
                maxLength={3000}
                rows={5}
                required
                className="w-full resize-y rounded-xl border border-[#353535] bg-[#101010] px-3 py-3 text-sm leading-relaxed text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />

              <p className="mt-1 text-right text-[10px] text-slate-500">
                {form.description.length}/3000
              </p>
            </label>

            {/* Sensitive information warning */}

            <div className="flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-500/[0.06] p-3">
              <AlertCircle
                size={15}
                className="mt-0.5 shrink-0 text-amber-300"
              />

              <p className="text-[10px] leading-relaxed text-slate-300">
                Please do not include passwords, OTPs or other
                sensitive personal information in your submission.
              </p>
            </div>

            {/* Form error */}

            {error && showForm && (
              <div
                role="alert"
                className="rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-3 text-xs leading-relaxed text-red-300"
              >
                {error}
              </div>
            )}

            {/* Form actions */}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
                disabled={submitting}
                className="min-h-11 rounded-xl border border-[#353535] px-5 text-xs font-semibold text-slate-300 transition hover:bg-[#252525] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <RefreshCw
                    size={15}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={15} />
                )}

                {submitting
                  ? "Submitting..."
                  : "Submit issue"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* =============================================
          ISSUE HISTORY
      ============================================= */}

      <section>

        {/* Section heading */}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <h2 className="text-base font-bold text-white">
              My submissions
            </h2>

            <p className="mt-1 text-[11px] text-slate-400">
              Track the progress of your requests.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#303030] bg-[#151515] p-1">
            <Filter
              size={14}
              className="ml-2 shrink-0 text-slate-500"
            />

            {(
              [
                { value: "all", label: "All" },
                { value: "open", label: "Open" },
                { value: "resolved", label: "Resolved" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`min-h-8 rounded-lg px-3 text-[10px] font-semibold transition ${
                  filter === item.value
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:bg-[#252525] hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Issue list */}

        <div className="mt-4 space-y-3">

          {loading ? (
            <div className={`${panelClass} p-10 text-center`}>
              <RefreshCw
                size={22}
                className="mx-auto animate-spin text-blue-400"
              />

              <p className="mt-3 text-xs text-slate-400">
                Loading your submissions...
              </p>
            </div>
          ) : error && issues.length === 0 ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-400/20 bg-red-500/10 p-5 text-center text-xs text-red-300"
            >
              {error}
            </div>
          ) : filteredIssues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#3a3a3a] bg-[#151515] px-5 py-14 text-center">

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#303030] bg-[#202020] text-slate-400">
                <MessageSquare size={22} />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-white">
                {filter === "all"
                  ? "No submissions yet"
                  : `No ${filter} issues`}
              </h3>

              <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
                {filter === "all"
                  ? "Your complaints, suggestions and feedback will appear here."
                  : "Try another filter to see your other submissions."}
              </p>

              {filter === "all" && (
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(true);
                    setError("");
                    setSuccess("");
                  }}
                  className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-500"
                >
                  <Plus size={15} />

                  Create your first submission
                </button>
              )}
            </div>
          ) : (
            filteredIssues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
              />
            ))
          )}
        </div>
      </section>

      {/* =============================================
          FOOTER
      ============================================= */}

      <p className="flex items-center gap-2 text-[10px] leading-relaxed text-slate-500">
        <ShieldCheck size={13} className="shrink-0" />

        Your submissions are saved to the CampusFlow database.
        Confidential reports keep identity details in a separate
        restricted record.
      </p>
    </div>
  );
}