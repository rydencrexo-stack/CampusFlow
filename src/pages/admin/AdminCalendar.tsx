import { useEffect, useMemo, useState, type FormEvent } from "react";

import {
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit3,
  LoaderCircle,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";

import type {
  CampusEvent,
  CampusEventInput,
  CampusEventStatus,
  EventCategory,
} from "../../lib/calendar";

import {
  getAllCampusEvents,
  createCampusEvent,
  updateCampusEvent,
  publishCampusEvent,
  unpublishCampusEvent,
  cancelCampusEvent,
} from "../../lib/calendar";

type StatusFilter = "All" | CampusEventStatus;

interface EventForm {
  title: string;
  description: string;
  category: EventCategory;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  organizer: string;
  status: CampusEventStatus;
}

const categories: EventCategory[] = [
  "Workshop",
  "Hackathon",
  "Seminar",
  "Academic",
  "Campus",
];

const initialForm: EventForm = {
  title: "",
  description: "",
  category: "Workshop",
  date: "",
  startTime: "10:00",
  endTime: "",
  location: "",
  organizer: "",
  status: "Draft",
};

const statusFilters: StatusFilter[] = [
  "All",
  "Published",
  "Draft",
  "Cancelled",
];

function formatDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  );
}

function formatTime(value: string): string {
  const [hours, minutes] = value.split(":").map(Number);

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getStatusStyles(status: CampusEventStatus): string {
  switch (status) {
    case "Published":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "Draft":
      return "bg-amber-50 text-amber-700 border-amber-200";

    case "Cancelled":
      return "bg-rose-50 text-rose-700 border-rose-200";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

function getFormData(event: CampusEvent): EventForm {
  return {
    title: event.title,
    description: event.description,
    category: event.category,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime ?? "",
    location: event.location,
    organizer: event.organizer,
    status: event.status,
  };
}

export default function AdminCalendar() {
  const [events, setEvents] = useState<CampusEvent[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState<EventForm>(initialForm);

  async function refreshEvents() {
    try {
      const records = await getAllCampusEvents();

      setEvents(records);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load campus events.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshEvents();
  }, []);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return events
      .filter((event) => {
        const matchesSearch =
          !query ||
          [
            event.title,
            event.description,
            event.category,
            event.location,
            event.organizer,
          ].some((value) =>
            value.toLowerCase().includes(query),
          );

        const matchesStatus =
          statusFilter === "All" ||
          event.status === statusFilter;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateComparison = a.date.localeCompare(b.date);

        if (dateComparison !== 0) {
          return dateComparison;
        }

        return a.startTime.localeCompare(b.startTime);
      });
  }, [events, search, statusFilter]);

  const statistics = {
    total: events.length,
    published: events.filter(
      (event) => event.status === "Published",
    ).length,
    drafts: events.filter(
      (event) => event.status === "Draft",
    ).length,
    cancelled: events.filter(
      (event) => event.status === "Cancelled",
    ).length,
  };

  function updateField<K extends keyof EventForm>(
    field: K,
    value: EventForm[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(event: CampusEvent) {
    setEditingId(event.id);
    setForm(getFormData(event));
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const payload: CampusEventInput = {
      title: form.title,
      description: form.description,
      category: form.category,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime || undefined,
      location: form.location,
      organizer: form.organizer,
      status: form.status,
    };

    try {
      if (editingId) {
        await updateCampusEvent(editingId, payload);
        setSuccess("Event updated successfully.");
      } else {
        await createCampusEvent(payload);
        setSuccess("Event created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);

      await refreshEvents();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save the event.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(
    eventId: string,
    action: "publish" | "draft" | "cancel",
  ) {
    if (actionId) return;

    const messages = {
      publish: "Event published successfully.",
      draft: "Event moved to Draft.",
      cancel: "Event cancelled successfully.",
    };

    setActionId(eventId);
    setError("");
    setSuccess("");

    try {
      if (action === "publish") {
        await publishCampusEvent(eventId);
      } else if (action === "draft") {
        await unpublishCampusEvent(eventId);
      } else {
        await cancelCampusEvent(eventId);
      }

      setSuccess(messages[action]);

      await refreshEvents();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the event status.",
      );
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">

      {/* Header */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <CalendarDays size={15} />
            Campus operations
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Campus Calendar
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create, publish and manage college events and activities.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void refreshEvents()}
            disabled={loading}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateForm}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            <Plus size={16} />
            Create event
          </button>
        </div>
      </div>

      {/* Success */}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={17} />
          {success}
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto"
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Error */}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-slate-500">
            <CalendarDays size={17} />
            <span className="text-xs">Total events</span>
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {statistics.total}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-emerald-600">
            <CalendarCheck size={17} />
            <span className="text-xs">Published</span>
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {statistics.published}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-amber-600">
            <Edit3 size={17} />
            <span className="text-xs">Drafts</span>
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {statistics.drafts}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-rose-600">
            <X size={17} />
            <span className="text-xs">Cancelled</span>
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {statistics.cancelled}
          </p>
        </div>
      </div>

      {/* Search */}

      <div className="relative">
        <Search
          size={17}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search events, organizers and venues..."
          className="min-h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {/* Status filters */}

      <div className="flex flex-wrap gap-2">
        {statusFilters.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
              statusFilter === status
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
            }`}
          >
            {status}
            {status === "All"
              ? ` (${statistics.total})`
              : status === "Published"
                ? ` (${statistics.published})`
                : status === "Draft"
                  ? ` (${statistics.drafts})`
                  : ` (${statistics.cancelled})`}
          </button>
        ))}
      </div>

      {/* Events list */}

      <section className="space-y-3">

        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Events
          </h2>

          <span className="text-xs text-slate-500">
            {filteredEvents.length} result(s)
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-52 items-center justify-center rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col items-center gap-3 text-slate-500">
              <LoaderCircle size={25} className="animate-spin text-blue-600" />
              <p className="text-sm">Loading campus events...</p>
            </div>
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">

            {filteredEvents.map((event) => (
              <article
                key={event.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">

                  <div className="min-w-0 flex-1">

                    <div className="mb-2 flex flex-wrap items-center gap-2">

                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700">
                        {event.category}
                      </span>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${getStatusStyles(event.status)}`}
                      >
                        {event.status}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {event.title}
                    </h3>

                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {event.description || "No description provided."}
                    </p>

                  </div>

                  <button
                    type="button"
                    onClick={() => openEditForm(event)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-blue-600 dark:border-slate-700 dark:hover:bg-slate-800"
                    aria-label={`Edit ${event.title}`}
                  >
                    <Edit3 size={15} />
                  </button>

                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500 sm:grid-cols-2 dark:border-slate-800 dark:text-slate-400">

                  <span className="flex items-center gap-2">
                    <CalendarDays size={13} />
                    {formatDate(event.date)}
                  </span>

                  <span className="flex items-center gap-2">
                    <Clock3 size={13} />
                    {formatTime(event.startTime)}
                    {event.endTime &&
                      ` – ${formatTime(event.endTime)}`}
                  </span>

                  {event.location && (
                    <span className="flex items-center gap-2">
                      <MapPin size={13} />
                      {event.location}
                    </span>
                  )}

                  {event.organizer && (
                    <span>
                      Organized by {event.organizer}
                    </span>
                  )}

                </div>

                {/* Event actions */}

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">

                  {event.status === "Draft" && (
                    <button
                      type="button"
                      disabled={actionId === event.id}
                      onClick={() =>
                        void handleStatusChange(event.id, "publish")
                      }
                      className="flex min-h-9 items-center gap-2 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {actionId === event.id ? (
                        <LoaderCircle size={13} className="animate-spin" />
                      ) : (
                        <Send size={13} />
                      )}
                      Publish
                    </button>
                  )}

                  {event.status === "Published" && (
                    <>
                      <button
                        type="button"
                        disabled={actionId === event.id}
                        onClick={() =>
                          void handleStatusChange(event.id, "draft")
                        }
                        className="flex min-h-9 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 text-[11px] font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                      >
                        Move to draft
                      </button>

                      <button
                        type="button"
                        disabled={actionId === event.id}
                        onClick={() =>
                          void handleStatusChange(event.id, "cancel")
                        }
                        className="flex min-h-9 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                      >
                        <X size={13} />
                        Cancel event
                      </button>
                    </>
                  )}

                  {event.status === "Cancelled" && (
                    <button
                      type="button"
                      disabled={actionId === event.id}
                      onClick={() =>
                        void handleStatusChange(event.id, "publish")
                      }
                      className="flex min-h-9 items-center gap-2 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Send size={13} />
                      Republish
                    </button>
                  )}

                  {actionId === event.id && (
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      <LoaderCircle
                        size={12}
                        className="animate-spin"
                      />
                      Updating...
                    </span>
                  )}

                </div>
              </article>
            ))}

          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">

            <CalendarDays
              size={30}
              className="mx-auto text-slate-400"
            />

            <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
              {events.length === 0
                ? "No events created yet"
                : "No matching events"}
            </h3>

            <p className="mt-2 text-xs text-slate-500">
              {events.length === 0
                ? "Create your first campus event to get started."
                : "Try changing the search or status filter."}
            </p>

            {events.length === 0 && (
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={15} />
                Create first event
              </button>
            )}

          </div>
        )}

      </section>

      {/* Create / Edit modal */}

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 py-8 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-form-title"
            className="my-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >

            <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">

              <div>
                <h2
                  id="event-form-title"
                  className="text-lg font-bold text-slate-900 dark:text-white"
                >
                  {editingId ? "Edit event" : "Create campus event"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Enter the details of the campus activity.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close event form"
              >
                <X size={18} />
              </button>

            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Event title *
                </label>

                <input
                  required
                  minLength={3}
                  maxLength={120}
                  value={form.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                  placeholder="e.g. Web Development Workshop"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Category *
                  </label>

                  <select
                    required
                    value={form.category}
                    onChange={(event) =>
                      updateField(
                        "category",
                        event.target.value as EventCategory,
                      )
                    }
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Status *
                  </label>

                  <select
                    required
                    value={form.status}
                    onChange={(event) =>
                      updateField(
                        "status",
                        event.target.value as CampusEventStatus,
                      )
                    }
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Description *
                </label>

                <textarea
                  required
                  maxLength={5000}
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Describe the event and what students can expect..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />

                <p className="mt-1 text-right text-[10px] text-slate-400">
                  {form.description.length}/5000
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Event date *
                  </label>

                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={(event) =>
                      updateField("date", event.target.value)
                    }
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Start time *
                  </label>

                  <input
                    required
                    type="time"
                    value={form.startTime}
                    onChange={(event) =>
                      updateField("startTime", event.target.value)
                    }
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    End time
                  </label>

                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(event) =>
                      updateField("endTime", event.target.value)
                    }
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Location
                  </label>

                  <input
                    maxLength={200}
                    value={form.location}
                    onChange={(event) =>
                      updateField("location", event.target.value)
                    }
                    placeholder="e.g. Computer Lab 1"
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Organizer
                  </label>

                  <input
                    maxLength={150}
                    value={form.organizer}
                    onChange={(event) =>
                      updateField("organizer", event.target.value)
                    }
                    placeholder="e.g. Department of IT"
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end dark:border-slate-800">

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="min-h-11 rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Close
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle size={15} className="animate-spin" />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Create event"}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}