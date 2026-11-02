import { useEffect, useState } from "react";

import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileText,
  Filter,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import type {
  CampusIssue,
  IssueStatus,
} from "../../types/issues";

import {
  getAllIssues,
  updateIssueStatus,
} from "../../lib/issues";

const statusOptions: IssueStatus[] = [
  "submitted",
  "under-review",
  "in-progress",
  "resolved",
  "rejected",
];

const statusLabels: Record<IssueStatus, string> = {
  submitted: "Submitted",
  "under-review": "Under Review",
  "in-progress": "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

const statusStyles: Record<IssueStatus, string> = {
  submitted: "bg-blue-50 text-blue-700",
  "under-review": "bg-amber-50 text-amber-700",
  "in-progress": "bg-violet-50 text-violet-700",
  resolved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
};

type IssueFilter = "all" | IssueStatus;

function formatDate(value: string): string {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: IssueStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusLabels[status]}
    </span>
  );
}

export default function IssuesManagement() {
  const [issues, setIssues] = useState<CampusIssue[]>([]);
  const [activeId, setActiveId] = useState("");

  const [filter, setFilter] = useState<IssueFilter>("all");

  const [draftStatus, setDraftStatus] =
    useState<IssueStatus>("submitted");

  const [response, setResponse] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function refreshIssues() {
    try {
      const result = await getAllIssues();

      setIssues(result);

      if (
        !activeId ||
        !result.some((issue) => issue.id === activeId)
      ) {
        setActiveId(result[0]?.id || "");
      }

      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load campus issues.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshIssues();
  }, []);

  const activeIssue = issues.find(
    (issue) => issue.id === activeId,
  );

  const filteredIssues =
    filter === "all"
      ? issues
      : issues.filter((issue) => issue.status === filter);

  const statistics = {
    total: issues.length,
    submitted: issues.filter(
      (issue) => issue.status === "submitted",
    ).length,
    inProgress: issues.filter(
      (issue) => issue.status === "in-progress",
    ).length,
    resolved: issues.filter(
      (issue) => issue.status === "resolved",
    ).length,
  };

  function selectIssue(issue: CampusIssue) {
    setActiveId(issue.id);
    setDraftStatus(issue.status);
    setResponse(issue.adminResponse || "");
    setError("");
    setSuccess("");
  }

  async function saveUpdate() {
    if (!activeIssue) return;

    if (response.trim().length > 2000) {
      setError("Response cannot exceed 2000 characters.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateIssueStatus(
        activeIssue.id,
        draftStatus,
        response.trim(),
      );

      await refreshIssues();

      setSuccess(
        "Issue status and administration response updated successfully.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update this issue.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-6">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
            <ShieldCheck size={15} />
            Campus operations
          </div>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Issues Management
          </h1>

          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Review student reports, manage resolutions and communicate
            with the campus community.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshIssues()}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Total issues",
            value: statistics.total,
            icon: FileText,
            style: "text-slate-500",
          },
          {
            label: "New submissions",
            value: statistics.submitted,
            icon: AlertCircle,
            style: "text-blue-600",
          },
          {
            label: "In progress",
            value: statistics.inProgress,
            icon: Clock3,
            style: "text-violet-600",
          },
          {
            label: "Resolved",
            value: statistics.resolved,
            icon: CheckCircle2,
            style: "text-emerald-600",
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className={`flex items-center gap-2 ${stat.style}`}>
                <Icon size={17} />

                <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  {stat.label}
                </span>
              </div>

              <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Messages */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs text-emerald-700"
        >
          <CheckCircle2 size={15} />
          {success}
        </div>
      )}

      {/* Main workspace */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
        {/* Issue queue */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Submission queue
                </h2>

                <p className="mt-1 text-[10px] text-slate-400">
                  Select an issue to review its details.
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                {filteredIssues.length}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <Filter
                size={15}
                className="shrink-0 text-slate-400"
              />

              <select
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as IssueFilter)
                }
                className="min-h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-teal-500"
              >
                <option value="all">All submissions</option>

                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="max-h-[650px] divide-y divide-slate-100 overflow-y-auto">
            {loading ? (
              <div className="p-10 text-center text-xs text-slate-400">
                Loading submissions...
              </div>
            ) : filteredIssues.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <MessageSquare
                  size={25}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No issues found
                </p>

                <p className="mt-1 text-[11px] text-slate-400">
                  Student submissions will appear here.
                </p>
              </div>
            ) : (
              filteredIssues.map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => selectIssue(issue)}
                  className={`w-full p-4 text-left transition hover:bg-slate-50 ${
                    activeId === issue.id
                      ? "border-l-[3px] border-l-teal-600 bg-teal-50/40"
                      : "border-l-[3px] border-l-transparent"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {issue.title}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {issue.id.slice(0, 8)} · {issue.category}
                      </p>
                    </div>

                    <StatusBadge status={issue.status} />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 truncate text-[10px] text-slate-500">
                      <UserRound size={12} />
                      {issue.studentName}
                    </span>

                    <span className="shrink-0 text-[10px] text-slate-400">
                      {formatDate(issue.createdAt)}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                    {issue.description}
                  </p>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Issue details */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {!activeIssue ? (
            <div className="flex min-h-[350px] flex-col items-center justify-center p-8 text-center">
              <FileText
                size={30}
                className="text-slate-300"
              />

              <h3 className="mt-4 text-sm font-semibold text-slate-700">
                Select a submission
              </h3>

              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                Choose an issue from the submission queue to review
                its details and respond.
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Issue details · {activeIssue.id.slice(0, 8)}
                  </span>

                  <StatusBadge status={activeIssue.status} />
                </div>

                <h2 className="mt-3 break-words text-lg font-bold text-slate-900">
                  {activeIssue.title}
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  {activeIssue.description}
                </p>
              </div>

              {/* Student details */}
              <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-5 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Submitted by
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {activeIssue.studentName}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Student ID: {activeIssue.studentId.slice(0, 8)}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Submission type
                  </p>

                  <p className="mt-1 text-xs font-semibold capitalize text-slate-800">
                    {activeIssue.type}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    {activeIssue.category}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Campus location
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {activeIssue.location}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Submitted on
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {formatDate(activeIssue.createdAt)}
                  </p>
                </div>
              </div>

              {/* Administration response */}
              <div className="space-y-4 p-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Update submission
                  </h3>

                  <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                    Change the status and provide an official response
                    visible to the student.
                  </p>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Issue status
                  </span>

                  <select
                    value={draftStatus}
                    onChange={(event) =>
                      setDraftStatus(
                        event.target.value as IssueStatus,
                      )
                    }
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Administration response
                  </span>

                  <textarea
                    value={response}
                    onChange={(event) =>
                      setResponse(event.target.value)
                    }
                    rows={5}
                    maxLength={2000}
                    placeholder="Write an update or response for the student..."
                    className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm leading-relaxed outline-none transition placeholder:text-slate-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                  />

                  <p className="mt-1 text-right text-[10px] text-slate-400">
                    {response.length}/2000
                  </p>
                </label>

                {activeIssue.adminResponse && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                    <div className="flex items-center gap-2 text-blue-800">
                      <ShieldCheck size={15} />

                      <span className="text-xs font-semibold">
                        Previously saved response
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-blue-900">
                      {activeIssue.adminResponse}
                    </p>

                    {activeIssue.respondedAt && (
                      <p className="mt-2 text-[10px] text-blue-600">
                        Updated {formatDate(activeIssue.respondedAt)}
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void saveUpdate()}
                  disabled={saving}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send size={15} />

                  {saving
                    ? "Saving update..."
                    : "Save status and response"}
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      <p className="flex items-center gap-2 text-[10px] leading-relaxed text-slate-400">
        <ShieldCheck size={13} />
        Issue records are stored in the CampusFlow database. Confidential student identities remain hidden in the normal admin queue.
      </p>
    </div>
  );
}