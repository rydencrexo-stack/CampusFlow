
import { useEffect, useMemo, useState, type FormEvent } from "react";

import {
  Archive,
  BriefcaseBusiness,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";

import type {
  CareerOpportunity,
  OpportunityCategory,
  OpportunityCompensation,
  OpportunityStatus,
  OpportunityWorkMode,
} from "../../types/career";

import {
  getAllCareerOpportunities,
  createCareerOpportunity,
  updateCareerOpportunity,
  publishCareerOpportunity,
  unpublishCareerOpportunity,
  archiveCareerOpportunity,
} from "../../lib/career";

type StatusFilter = "All" | OpportunityStatus;

interface OpportunityForm {
  title: string;
  organization: string;
  category: OpportunityCategory;
  description: string;
  location: string;
  workMode: OpportunityWorkMode;
  compensation: OpportunityCompensation;
  stipend: string;
  eligibleCourses: string[];
  eligibleYears: string[];
  eligibilityDetails: string;
  deadline: string;
  applicationUrl: string;
  status: OpportunityStatus;
}

const categories: OpportunityCategory[] = [
  "Internship",
  "Placement",
  "Scholarship",
  "Hackathon",
  "Workshop",
  "Competition",
  "Event",
];

const courses = [
  "BMS",
  "BBA",
  "BCom",
  "BSc CS",
  "BSc IT",
  "Other",
];

const academicYears = ["FY", "SY", "TY"];

const initialForm: OpportunityForm = {
  title: "",
  organization: "",
  category: "Internship",
  description: "",
  location: "India",
  workMode: "Remote",
  compensation: "Paid",
  stipend: "",
  eligibleCourses: [],
  eligibleYears: [],
  eligibilityDetails: "",
  deadline: "",
  applicationUrl: "",
  status: "Draft",
};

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

function getStatusStyles(status: OpportunityStatus): string {
  switch (status) {
    case "Published":
      return "bg-emerald-50 text-emerald-700";
    case "Draft":
      return "bg-amber-50 text-amber-700";
    case "Archived":
      return "bg-slate-100 text-slate-600";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function getFormData(
  opportunity: CareerOpportunity,
): OpportunityForm {
  return {
    title: opportunity.title,
    organization: opportunity.organization,
    category: opportunity.category,
    description: opportunity.description,
    location: opportunity.location,
    workMode: opportunity.workMode,
    compensation: opportunity.compensation,
    stipend: opportunity.stipend ?? "",
    eligibleCourses: opportunity.eligibleCourses ?? [],
    eligibleYears: opportunity.eligibleYears ?? [],
    eligibilityDetails: opportunity.eligibilityDetails ?? "",
    deadline: opportunity.deadline?.slice(0, 10) ?? "",
    applicationUrl: opportunity.applicationUrl,
    status: opportunity.status,
  };
}

export default function CareerManagement() {
  const [opportunities, setOpportunities] = useState<
    CareerOpportunity[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<OpportunityForm>(initialForm);

  // Fetch opportunities from Supabase.
  async function refreshOpportunities() {
    try {
      const records = await getAllCareerOpportunities();

      setOpportunities(records);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Career Hub opportunities.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshOpportunities();
  }, []);

  // Search and filter opportunities.
  const filteredOpportunities = useMemo(() => {
    const query = search.trim().toLowerCase();

    return opportunities.filter((item) => {
      const matchesSearch =
        !query ||
        [
          item.title,
          item.organization,
          item.category,
          item.location,
        ].some((value) =>
          value.toLowerCase().includes(query),
        );

      const matchesStatus =
        statusFilter === "All" ||
        item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [opportunities, search, statusFilter]);

  // Statistics based on actual Supabase records.
  const statistics = {
    total: opportunities.length,
    published: opportunities.filter(
      (item) => item.status === "Published",
    ).length,
    drafts: opportunities.filter(
      (item) => item.status === "Draft",
    ).length,
    archived: opportunities.filter(
      (item) => item.status === "Archived",
    ).length,
  };

  function updateField<K extends keyof OpportunityForm>(
    field: K,
    value: OpportunityForm[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setSuccess("");
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(initialForm);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function openEditForm(opportunity: CareerOpportunity) {
    setEditingId(opportunity.id);
    setForm(getFormData(opportunity));
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  }

  function toggleArrayValue(
    field: "eligibleCourses" | "eligibleYears",
    value: string,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: previous[field].includes(value)
        ? previous[field].filter((item) => item !== value)
        : [...previous[field], value],
    }));
  }

  // Create or update an opportunity in Supabase.
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.eligibleCourses.length) {
      setError("Select at least one eligible course.");
      return;
    }

    if (!form.eligibleYears.length) {
      setError("Select at least one eligible academic year.");
      return;
    }

    if (
      form.deadline &&
      form.deadline < new Date().toISOString().slice(0, 10)
    ) {
      setError("The opportunity deadline cannot be in the past.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        stipend: form.stipend.trim() || undefined,
        deadline: form.deadline || undefined,
      };

      if (editingId) {
        await updateCareerOpportunity(editingId, payload);

        setSuccess("Opportunity updated successfully.");
      } else {
        await createCareerOpportunity(payload);

        setSuccess(
          form.status === "Published"
            ? "Opportunity created and published successfully."
            : "Opportunity saved as a draft.",
        );
      }

      closeForm();

      await refreshOpportunities();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save the opportunity.",
      );
    } finally {
      setSaving(false);
    }
  }

  // Publish, unpublish or archive an opportunity.
  async function performAction(
    action: () => Promise<CareerOpportunity>,
    successMessage: string,
  ) {
    setError("");
    setSuccess("");

    try {
      await action();

      setSuccess(successMessage);

      await refreshOpportunities();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update opportunity.",
      );
    }
  }

  if (error.startsWith("Only the Primary Central Admin")) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldCheck size={30} />
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">
          Access restricted
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Only the Primary Central Admin can create, edit and publish
          Career Hub opportunities.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700">
            <BriefcaseBusiness size={15} />
            Platform administration
          </div>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Career Hub Management
          </h1>

          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500 sm:text-sm">
            Create and manage internships, placements, scholarships,
            hackathons and other student opportunities.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
        >
          <Plus size={16} />
          Add opportunity
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Total listings",
            value: statistics.total,
            icon: FileText,
            color: "text-slate-600",
          },
          {
            label: "Published",
            value: statistics.published,
            icon: CheckCircle2,
            color: "text-emerald-600",
          },
          {
            label: "Drafts",
            value: statistics.drafts,
            icon: Edit3,
            color: "text-amber-600",
          },
          {
            label: "Archived",
            value: statistics.archived,
            icon: Archive,
            color: "text-slate-500",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className={`flex items-center gap-2 ${item.color}`}>
                <Icon size={16} />

                <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  {item.label}
                </span>
              </div>

              <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">
                {item.value}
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

      {/* Opportunity form */}
      {showForm && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? "Edit opportunity" : "Create opportunity"}
              </h2>

              <p className="mt-1 text-[10px] text-slate-400">
                Enter accurate information before publishing.
              </p>
            </div>

            <button
              type="button"
              onClick={closeForm}
              aria-label="Close opportunity form"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5 p-4 sm:p-6"
          >

            {/* Basic details */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Opportunity title
                </span>

                <input
                  value={form.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                  required
                  minLength={3}
                  maxLength={120}
                  placeholder="e.g. Software Development Internship"
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Organization
                </span>

                <input
                  value={form.organization}
                  onChange={(event) =>
                    updateField("organization", event.target.value)
                  }
                  required
                  maxLength={120}
                  placeholder="Company or organization name"
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Category
                </span>

                <select
                  value={form.category}
                  onChange={(event) =>
                    updateField(
                      "category",
                      event.target.value as OpportunityCategory,
                    )
                  }
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-teal-500"
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Location
                </span>

                <input
                  value={form.location}
                  onChange={(event) =>
                    updateField("location", event.target.value)
                  }
                  required
                  maxLength={150}
                  placeholder="e.g. India / Mumbai / Worldwide"
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-teal-500"
                />
              </label>
            </div>

            {/* Description */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Description
              </span>

              <textarea
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                required
                maxLength={5000}
                rows={5}
                placeholder="Describe the opportunity, responsibilities, benefits and other important details..."
                className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm leading-relaxed outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />

              <p className="mt-1 text-right text-[10px] text-slate-400">
                {form.description.length}/5000
              </p>
            </label>

            {/* Work and compensation */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Work mode
                </span>

                <select
                  value={form.workMode}
                  onChange={(event) =>
                    updateField(
                      "workMode",
                      event.target.value as OpportunityWorkMode,
                    )
                  }
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="Remote">Remote</option>
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Not applicable">Not applicable</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Compensation
                </span>

                <select
                  value={form.compensation}
                  onChange={(event) =>
                    updateField(
                      "compensation",
                      event.target.value as OpportunityCompensation,
                    )
                  }
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Not applicable">Not applicable</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Stipend / compensation details
                </span>

                <input
                  value={form.stipend}
                  onChange={(event) =>
                    updateField("stipend", event.target.value)
                  }
                  maxLength={100}
                  placeholder="e.g. ₹10,000/month"
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-teal-500"
                />
              </label>
            </div>

            {/* Eligibility */}
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold text-slate-800">
                Eligible students
              </h3>

              <div>
                <p className="mb-2 text-[10px] font-semibold text-slate-500">
                  Courses
                </p>

                <div className="flex flex-wrap gap-2">
                  {courses.map((course) => (
                    <label
                      key={course}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[10px] font-medium transition ${
                        form.eligibleCourses.includes(course)
                          ? "border-teal-300 bg-teal-50 text-teal-800"
                          : "border-slate-200 text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.eligibleCourses.includes(course)}
                        onChange={() =>
                          toggleArrayValue("eligibleCourses", course)
                        }
                        className="accent-teal-700"
                      />

                      {course}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-semibold text-slate-500">
                  Academic year
                </p>

                <div className="flex flex-wrap gap-2">
                  {academicYears.map((year) => (
                    <label
                      key={year}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[10px] font-medium transition ${
                        form.eligibleYears.includes(year)
                          ? "border-teal-300 bg-teal-50 text-teal-800"
                          : "border-slate-200 text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.eligibleYears.includes(year)}
                        onChange={() =>
                          toggleArrayValue("eligibleYears", year)
                        }
                        className="accent-teal-700"
                      />

                      {year}
                    </label>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Additional eligibility details
                </span>

                <textarea
                  value={form.eligibilityDetails}
                  onChange={(event) =>
                    updateField("eligibilityDetails", event.target.value)
                  }
                  rows={3}
                  maxLength={2000}
                  placeholder="Minimum CGPA, skills, experience, age restrictions or other eligibility criteria..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500"
                />
              </label>
            </div>

            {/* Application details */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Application deadline
                </span>

                <input
                  type="date"
                  value={form.deadline}
                  onChange={(event) =>
                    updateField("deadline", event.target.value)
                  }
                  min={new Date().toISOString().slice(0, 10)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-teal-500"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  External application URL
                </span>

                <input
                  type="url"
                  value={form.applicationUrl}
                  onChange={(event) =>
                    updateField("applicationUrl", event.target.value)
                  }
                  required
                  placeholder="https://example.com/apply"
                  className="min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-teal-500"
                />
              </label>
            </div>

            {/* Publishing status */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Listing status
              </span>

              <select
                value={form.status}
                onChange={(event) =>
                  updateField(
                    "status",
                    event.target.value as OpportunityStatus,
                  )
                }
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm sm:max-w-xs"
              >
                <option value="Draft">Save as draft</option>
                <option value="Published">Publish immediately</option>
              </select>

              <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                Drafts are visible only in administration. Published
                opportunities appear in the student Career Hub.
              </p>
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="min-h-11 rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
              >
                {form.status === "Published" ? (
                  <Send size={14} />
                ) : (
                  <FileText size={14} />
                )}

                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : form.status === "Published"
                      ? "Create and publish"
                      : "Save draft"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Listings */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Opportunity listings
              </h2>

              <p className="mt-1 text-[10px] text-slate-400">
                Manage and publish opportunities for students.
              </p>
            </div>

            <button
              type="button"
              onClick={refreshOpportunities}
              className="inline-flex min-h-9 items-center justify-center gap-2 self-start rounded-lg border border-slate-200 px-3 text-[10px] font-semibold text-slate-500 hover:bg-slate-50"
            >
              <RefreshCw size={13} />
              Refresh
            </button>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_190px]">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title or organization..."
                className="min-h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-teal-500"
              />
            </div>

            <div className="relative">
              <Filter
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                className="min-h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none focus:border-teal-500"
              >
                <option value="All">All statuses</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="p-12 text-center text-xs text-slate-400">
              Loading opportunities...
            </div>
          ) : filteredOpportunities.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                <BriefcaseBusiness size={23} />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-slate-800">
                No opportunities found
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                Create your first listing to get started.
              </p>

              <button
                type="button"
                onClick={openCreateForm}
                className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Plus size={14} />
                Add opportunity
              </button>
            </div>
          ) : (
            filteredOpportunities.map((opportunity) => (
              <article
                key={opportunity.id}
                className="p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${getStatusStyles(
                          opportunity.status,
                        )}`}
                      >
                        {opportunity.status}
                      </span>

                      <span className="text-[10px] text-slate-400">
                        {opportunity.category}
                      </span>
                    </div>

                    <h3 className="mt-2 break-words text-sm font-bold text-slate-900">
                      {opportunity.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {opportunity.organization}
                    </p>

                    <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                      {opportunity.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-slate-400">
                      <span>{opportunity.workMode}</span>
                      <span>{opportunity.compensation}</span>
                      <span>
                        Deadline: {formatDate(opportunity.deadline)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:max-w-[220px] sm:justify-end">
                    <button
                      type="button"
                      onClick={() => openEditForm(opportunity)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <Edit3 size={13} />
                      Edit
                    </button>

                    {opportunity.status === "Draft" && (
                      <button
                        type="button"
                        onClick={() =>
                          performAction(
                            () =>
                              publishCareerOpportunity(opportunity.id),
                            "Opportunity published successfully.",
                          )
                        }
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[10px] font-semibold text-white hover:bg-emerald-700"
                      >
                        <Send size={13} />
                        Publish
                      </button>
                    )}

                    {opportunity.status === "Published" && (
                      <button
                        type="button"
                        onClick={() =>
                          performAction(
                            () =>
                              unpublishCareerOpportunity(opportunity.id),
                            "Opportunity unpublished and saved as draft.",
                          )
                        }
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-200 px-3 text-[10px] font-semibold text-amber-700 hover:bg-amber-50"
                      >
                        <Eye size={13} />
                        Unpublish
                      </button>
                    )}

                    {opportunity.status !== "Archived" && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              "Archive this opportunity? Students will no longer see it.",
                            )
                          ) {
                            performAction(
                              () =>
                                archiveCareerOpportunity(opportunity.id),
                              "Opportunity archived successfully.",
                            );
                          }
                        }}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[10px] font-semibold text-slate-500 hover:bg-slate-100"
                      >
                        <Archive size={13} />
                        Archive
                      </button>
                    )}

                    {opportunity.applicationUrl && (
                      <a
                        href={opportunity.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open application URL"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-teal-700"
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="flex items-center gap-2 text-[10px] leading-relaxed text-slate-400">
        <ShieldCheck size={13} />
        Career Hub management is reserved for the Primary Central Admin.
      </p>
    </div>
  );
}
