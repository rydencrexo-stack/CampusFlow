import { useEffect, useMemo, useState } from "react";

import {
  AlertCircle,
  ArrowUpRight,
  Award,
  Bookmark,
  BookmarkCheck,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Filter,
  GraduationCap,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react";

import type {
  CareerOpportunity,
  OpportunityCategory,
  OpportunityApplication,
  OpportunityBookmark,
} from "../../types/career";

import {
  getPublishedOpportunities,
  getStudentBookmarks,
  getStudentApplications,
  bookmarkOpportunity,
  removeOpportunityBookmark,
  trackOpportunityApplication,
} from "../../lib/career";

type CategoryFilter = "All" | OpportunityCategory;
type ModeFilter = "All" | "Remote" | "On-site" | "Hybrid";
type CompensationFilter = "All" | "Paid" | "Unpaid";
type ViewFilter = "All" | "Saved";

const categories: CategoryFilter[] = [
  "All",
  "Internship",
  "Placement",
  "Scholarship",
  "Hackathon",
  "Workshop",
  "Competition",
  "Event",
];

const workModes: ModeFilter[] = [
  "All",
  "Remote",
  "On-site",
  "Hybrid",
];

const compensationOptions: CompensationFilter[] = [
  "All",
  "Paid",
  "Unpaid",
];

function formatDate(value?: string): string {
  if (!value) return "Not specified";

  return new Date(
    `${value.slice(0, 10)}T00:00:00`,
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isExpired(deadline?: string): boolean {
  if (!deadline) return false;

  return (
    new Date(`${deadline.slice(0, 10)}T23:59:59`).getTime() <
    Date.now()
  );
}

function getApplication(
  applications: OpportunityApplication[],
  opportunityId: string,
) {
  return applications.find(
    (item) => item.opportunityId === opportunityId,
  );
}

function OpportunityCard({
  opportunity,
  isBookmarked,
  application,
  onBookmark,
  onDetails,
}: {
  opportunity: CareerOpportunity;
  isBookmarked: boolean;
  application?: OpportunityApplication;
  onBookmark: (id: string) => void;
  onDetails: (opportunity: CareerOpportunity) => void;
}) {
  const expired = isExpired(opportunity.deadline);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/50 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-semibold text-blue-700">
            {opportunity.category}
          </span>

          {opportunity.status === "Published" && (
            <span className="flex items-center gap-1 text-[9px] font-medium text-emerald-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Published
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onBookmark(opportunity.id)}
          aria-label={
            isBookmarked
              ? "Remove bookmark"
              : "Save opportunity"
          }
          title={isBookmarked ? "Remove saved item" : "Save opportunity"}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
            isBookmarked
              ? "border-blue-200 bg-blue-50 text-blue-700"
              : "border-slate-200 text-slate-400 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
          }`}
        >
          {isBookmarked ? (
            <BookmarkCheck size={17} />
          ) : (
            <Bookmark size={17} />
          )}
        </button>
      </div>

      <h3 className="mt-5 break-words text-base font-bold leading-snug text-slate-900">
        {opportunity.title}
      </h3>

      <p className="mt-1 text-xs font-medium text-slate-500">
        {opportunity.organization}
      </p>

      <p className="mt-3 line-clamp-3 text-xs leading-6 text-slate-500">
        {opportunity.description}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-slate-600">
          <MapPin size={12} />
          {opportunity.workMode === "Remote"
            ? "Remote"
            : opportunity.location}
        </span>

        <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-slate-600">
          {opportunity.workMode}
        </span>

        <span
          className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold ${
            opportunity.compensation === "Paid"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {opportunity.compensation}
        </span>
      </div>

      {opportunity.stipend && (
        <p className="mt-3 text-xs font-semibold text-emerald-700">
          {opportunity.stipend}
        </p>
      )}

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <CalendarDays size={12} />
              Deadline
            </p>

            <p
              className={`mt-1 text-[11px] font-semibold ${
                expired ? "text-red-600" : "text-slate-700"
              }`}
            >
              {expired ? "Deadline passed" : formatDate(opportunity.deadline)}
            </p>
          </div>

          {application && (
            <span className="rounded-full bg-violet-50 px-2 py-1 text-[9px] font-semibold text-violet-700">
              {application.status}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDetails(opportunity)}
          className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-blue-700"
        >
          View opportunity
          <ArrowUpRight size={14} />
        </button>
      </div>
    </article>
  );
}

export default function CareerHub() {
  const [opportunities, setOpportunities] = useState<
    CareerOpportunity[]
  >([]);

  const [bookmarks, setBookmarks] = useState<
    OpportunityBookmark[]
  >([]);

  const [applications, setApplications] = useState<
    OpportunityApplication[]
  >([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] =
    useState<CategoryFilter>("All");

  const [workMode, setWorkMode] =
    useState<ModeFilter>("All");

  const [compensation, setCompensation] =
    useState<CompensationFilter>("All");

  const [view, setView] = useState<ViewFilter>("All");

  const [selectedOpportunity, setSelectedOpportunity] =
    useState<CareerOpportunity | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  async function refreshData() {
  try {
    const [
      opportunityRecords,
      bookmarkRecords,
      applicationRecords,
    ] = await Promise.all([
      getPublishedOpportunities(),
      getStudentBookmarks(),
      getStudentApplications(),
    ]);

    setOpportunities(opportunityRecords);
    setBookmarks(bookmarkRecords);
    setApplications(applicationRecords);
    setError("");
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to load Career Hub.",
    );
  } finally {
    setLoading(false);
  }
}

  useEffect(() => {
  void refreshData();
}, []);

  const filteredOpportunities = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return opportunities.filter((opportunity) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          opportunity.title,
          opportunity.organization,
          opportunity.description,
          opportunity.location,
        ].some((value) =>
          value.toLowerCase().includes(normalizedSearch),
        );

      const matchesCategory =
        category === "All" ||
        opportunity.category === category;

      const matchesMode =
        workMode === "All" ||
        opportunity.workMode === workMode;

      const matchesCompensation =
        compensation === "All" ||
        opportunity.compensation === compensation;

      const isSaved = bookmarks.some(
        (bookmark) =>
          bookmark.opportunityId === opportunity.id,
      );

      const matchesView =
        view === "All" || isSaved;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesMode &&
        matchesCompensation &&
        matchesView
      );
    });
  }, [
    opportunities,
    bookmarks,
    search,
    category,
    workMode,
    compensation,
    view,
  ]);

  const paidCount = opportunities.filter(
    (item) => item.compensation === "Paid",
  ).length;

  const expiredCount = opportunities.filter(
    (item) => isExpired(item.deadline),
  ).length;

  async function handleBookmark(opportunityId: string) {
  setError("");
  setSuccess("");

  try {
    const exists = bookmarks.some(
      (item) => item.opportunityId === opportunityId,
    );

    if (exists) {
      await removeOpportunityBookmark(opportunityId);
      setSuccess("Opportunity removed from your saved list.");
    } else {
      await bookmarkOpportunity(opportunityId);
      setSuccess("Opportunity saved successfully.");
    }

    await refreshData();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to update bookmark.",
    );
  }
}

  async function handleApplicationTracking(
  opportunityId: string,
  status: "Interested" | "Applied",
) {
  setActionLoading(true);
  setError("");
  setSuccess("");

  try {
    await trackOpportunityApplication(
      opportunityId,
      status,
    );

    await refreshData();

    if (status === "Applied") {
      setSuccess(
        "Marked as applied. Remember, this only updates your CampusFlow tracking record.",
      );
    } else {
      setSuccess(
        "Opportunity added to your interested list.",
      );
    }
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to update application tracking.",
    );
  } finally {
    setActionLoading(false);
  }
}

  const selectedApplication = selectedOpportunity
    ? getApplication(applications, selectedOpportunity.id)
    : undefined;

  const selectedBookmarked = selectedOpportunity
    ? bookmarks.some(
        (item) => item.opportunityId === selectedOpportunity.id,
      )
    : false;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <BriefcaseBusiness size={15} />
            Student opportunities
          </div>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Career Hub
          </h1>

          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500 sm:text-sm">
            Discover internships, placements, scholarships,
            hackathons and opportunities to grow.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2.5">
          <Sparkles size={16} className="text-blue-600" />
          <span className="text-[10px] font-semibold text-blue-800">
            Discover your next opportunity
          </span>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <div className="flex items-center gap-2 text-blue-600">
            <BriefcaseBusiness size={16} />
            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
              Published
            </span>
          </div>

          <p className="mt-2 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
            {opportunities.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <div className="flex items-center gap-2 text-emerald-600">
            <CheckCircle2 size={16} />
            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
              Paid
            </span>
          </div>

          <p className="mt-2 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
            {paidCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <div className="flex items-center gap-2 text-violet-600">
            <BookmarkCheck size={16} />
            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
              Saved
            </span>
          </div>

          <p className="mt-2 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
            {bookmarks.length}
          </p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-700"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs text-emerald-700"
        >
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* Search and filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title, organization, skill or location..."
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter
              size={15}
              className="shrink-0 text-slate-400"
            />

            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as CategoryFilter)
              }
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-500 sm:w-44"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item === "All" ? "All categories" : item}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("All");
                setWorkMode("All");
                setCompensation("All");
                setView("All");
              }}
              className="min-h-11 shrink-0 rounded-xl border border-slate-200 px-3 text-[10px] font-semibold text-slate-500 transition hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[10px] font-semibold text-slate-400">
            Work mode
          </span>

          {workModes.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setWorkMode(item)}
              className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${
                workMode === item
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[10px] font-semibold text-slate-400">
            Compensation
          </span>

          {compensationOptions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCompensation(item)}
              className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${
                compensation === item
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-1 rounded-xl bg-slate-50 p-1">
            {(
              [
                { value: "All", label: "All opportunities" },
                { value: "Saved", label: "Saved" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setView(item.value)}
                className={`min-h-9 rounded-lg px-3 text-[10px] font-semibold transition ${
                  view === item.value
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="text-[10px] font-medium text-slate-400">
            {filteredOpportunities.length} result
            {filteredOpportunities.length === 1 ? "" : "s"}
          </span>
        </div>
      </section>

      {/* Opportunity catalogue */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Explore opportunities
            </h2>

            <p className="mt-1 text-[11px] text-slate-400">
              Find something that matches your interests.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshData}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50"
            title="Refresh opportunities"
          >
            <Clock3 size={15} />
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
            Loading opportunities...
          </div>
        ) : filteredOpportunities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
              <BriefcaseBusiness size={23} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-slate-800">
              {view === "Saved"
                ? "No saved opportunities"
                : "No opportunities found"}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-slate-400">
              {view === "Saved"
                ? "Bookmark opportunities that interest you and find them here later."
                : "Try changing your search or filters. New opportunities will appear when the Central Admin publishes them."}
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("All");
                setWorkMode("All");
                setCompensation("All");
                setView("All");
              }}
              className="mt-5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredOpportunities.map((opportunity) => (
              <OpportunityCard
                key={opportunity.id}
                opportunity={opportunity}
                isBookmarked={bookmarks.some(
                  (item) => item.opportunityId === opportunity.id,
                )}
                application={getApplication(
                  applications,
                  opportunity.id,
                )}
                onBookmark={handleBookmark}
                onDetails={setSelectedOpportunity}
              />
            ))}
          </div>
        )}

        {expiredCount > 0 && (
          <p className="mt-4 text-[10px] text-slate-400">
            {expiredCount} published opportunity
            {expiredCount === 1 ? " has" : "ies have"} a past deadline.
            Check eligibility and application availability before applying.
          </p>
        )}
      </section>

      {/* Opportunity detail dialog */}
      {selectedOpportunity && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOpportunity(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="opportunity-title"
            className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                Opportunity details
              </span>

              <button
                type="button"
                onClick={() => setSelectedOpportunity(null)}
                aria-label="Close opportunity details"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-[10px] font-semibold text-blue-700">
                  {selectedOpportunity.category}
                </span>

                <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-700">
                  {selectedOpportunity.compensation}
                </span>

                {selectedOpportunity.workMode !== "Not applicable" && (
                  <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-[10px] font-semibold text-slate-600">
                    {selectedOpportunity.workMode}
                  </span>
                )}
              </div>

              <h2
                id="opportunity-title"
                className="mt-4 break-words text-xl font-bold leading-tight text-slate-900 sm:text-2xl"
              >
                {selectedOpportunity.title}
              </h2>

              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-500">
                <GraduationCap size={16} />
                {selectedOpportunity.organization}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] text-slate-400">
                    Location
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {selectedOpportunity.location}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] text-slate-400">
                    Application deadline
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {formatDate(selectedOpportunity.deadline)}
                  </p>
                </div>
              </div>

              {selectedOpportunity.stipend && (
                <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                    Compensation
                  </p>

                  <p className="mt-1 text-sm font-bold text-emerald-800">
                    {selectedOpportunity.stipend}
                  </p>
                </div>
              )}

              <div className="mt-6">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                  About this opportunity
                </h3>

                <p className="mt-2 whitespace-pre-line text-xs leading-7 text-slate-600">
                  {selectedOpportunity.description}
                </p>
              </div>

              <div className="mt-6">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                  Eligibility
                </h3>

                <p className="mt-2 whitespace-pre-line text-xs leading-6 text-slate-600">
                  {selectedOpportunity.eligibilityDetails ||
                    "Please refer to the organization's application page for eligibility details."}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedOpportunity.eligibleCourses.map((course) => (
                    <span
                      key={course}
                      className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-medium text-blue-700"
                    >
                      {course}
                    </span>
                  ))}

                  {selectedOpportunity.eligibleYears.map((year) => (
                    <span
                      key={year}
                      className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-[10px] font-medium text-violet-700"
                    >
                      {year}
                    </span>
                  ))}
                </div>
              </div>

              {/* Application tracking */}
              <div className="mt-6 rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-800">
                    My application tracking
                  </h3>

                  {selectedApplication && (
                    <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[9px] font-semibold text-violet-700">
                      {selectedApplication.status}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                  Keep track of your own progress. These actions do not
                  submit an application to the organization.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() =>
                      handleApplicationTracking(
                        selectedOpportunity.id,
                        "Interested",
                      )
                    }
                    className="min-h-10 rounded-xl border border-slate-200 px-3 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    I'm interested
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() =>
                      handleApplicationTracking(
                        selectedOpportunity.id,
                        "Applied",
                      )
                    }
                    className="min-h-10 rounded-xl bg-violet-700 px-3 text-[10px] font-semibold text-white transition hover:bg-violet-800 disabled:opacity-50"
                  >
                    I've applied
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() =>
                    handleBookmark(selectedOpportunity.id)
                  }
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  {selectedBookmarked ? (
                    <>
                      <BookmarkCheck size={15} />
                      Remove saved item
                    </>
                  ) : (
                    <>
                      <Bookmark size={15} />
                      Save opportunity
                    </>
                  )}
                </button>

                <a
                  href={selectedOpportunity.applicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (!selectedApplication?.appliedAt) {
                      handleApplicationTracking(
                        selectedOpportunity.id,
                        "Applied",
                      );
                    }
                  }}
                  className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold text-white transition ${
                    isExpired(selectedOpportunity.deadline)
                      ? "bg-slate-500 hover:bg-slate-600"
                      : "bg-blue-600 hover:bg-blue-700"
                  }`}
                >
                  Visit application page
                  <ExternalLink size={14} />
                </a>
              </div>

              <p className="mt-3 text-[10px] leading-relaxed text-slate-400">
                You will be redirected to the external organization or
                application provider. Always verify eligibility and
                application details before submitting personal information.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* Footer */}
      <p className="flex items-center gap-2 text-[10px] leading-relaxed text-slate-400">
        <Award size={13} />
        Opportunities are published and maintained by the Primary Central Admin.
      </p>
    </div>
  );
}