
import { useEffect, useMemo, useState } from "react";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Search,
  CalendarCheck,
  GraduationCap,
  Code2,
  Users,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  XCircle,
} from "lucide-react";

import {
  getPublishedCampusEvents,
  type CampusEvent,
  type EventCategory,
} from "../../lib/calendar";

// =====================================================
// CONSTANTS
// =====================================================

const categories = [
  "All",
  "Workshop",
  "Hackathon",
  "Seminar",
  "Academic",
  "Campus",
] as const;

type CategoryFilter = (typeof categories)[number];

const categoryStyles: Record<EventCategory, string> = {
  Workshop: "bg-blue-500/10 text-blue-300 border-blue-400/20",
  Hackathon: "bg-violet-500/10 text-violet-300 border-violet-400/20",
  Seminar: "bg-amber-500/10 text-amber-300 border-amber-400/20",
  Academic: "bg-emerald-500/10 text-emerald-300 border-emerald-400/20",
  Campus: "bg-pink-500/10 text-pink-300 border-pink-400/20",
};

// =====================================================
// DATE HELPERS
// =====================================================

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );
}

function formatTime(date: string, time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  const dateValue = new Date(`${date}T00:00:00`);

  dateValue.setHours(hours, minutes, 0, 0);

  return dateValue.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

// =====================================================
// CATEGORY ICON
// =====================================================

function getCategoryIcon(category: EventCategory) {
  switch (category) {
    case "Workshop":
      return Code2;

    case "Hackathon":
      return GraduationCap;

    case "Seminar":
      return Users;

    case "Academic":
      return CalendarCheck;

    default:
      return CalendarDays;
  }
}

// =====================================================
// EVENT CARD
// =====================================================

function EventCard({
  event,
}: {
  event: CampusEvent;
}) {
  const Icon = getCategoryIcon(event.category);
  const isCancelled = event.status === "Cancelled";

  return (
    <article
      className={`rounded-xl border p-4 transition ${
        isCancelled
          ? "border-rose-400/20 bg-rose-500/[0.04]"
          : "border-[#303030] bg-[#171717] hover:border-[#454545]"
      }`}
    >
      <div className="flex items-start gap-3">

        {/* Category icon */}

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
            isCancelled
              ? "border-rose-400/20 bg-rose-500/10 text-rose-300"
              : "border-[#353535] bg-[#222222] text-blue-300"
          }`}
        >
          <Icon size={19} />
        </div>

        <div className="min-w-0 flex-1">

          {/* Event labels */}

          <div className="mb-2 flex flex-wrap items-center gap-2">

            <span
              className={`rounded-full border px-2 py-1 text-[9px] font-semibold ${
                categoryStyles[event.category]
              }`}
            >
              {event.category}
            </span>

            {isCancelled && (
              <span className="flex items-center gap-1 rounded-full border border-rose-400/20 bg-rose-500/10 px-2 py-1 text-[9px] font-semibold text-rose-300">
                <XCircle size={11} />
                CANCELLED
              </span>
            )}

          </div>

          {/* Title */}

          <h3
            className={`text-sm font-bold ${
              isCancelled
                ? "text-rose-200 line-through decoration-rose-400/50"
                : "text-white"
            }`}
          >
            {event.title}
          </h3>

          {/* Description */}

          <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-400">
            {event.description || "No event description provided."}
          </p>

          {/* Cancel notice */}

          {isCancelled && (
            <p className="mt-3 rounded-lg border border-rose-400/10 bg-rose-500/[0.06] px-3 py-2 text-[10px] leading-relaxed text-rose-300">
              This event has been cancelled by the college administration.
              Please check the calendar for other activities.
            </p>
          )}

          {/* Event information */}

          <div className="mt-4 flex flex-col gap-2 border-t border-[#303030] pt-3 text-[10px] text-slate-400 sm:flex-row sm:flex-wrap sm:gap-4">

            <span className="flex items-center gap-1.5">
              <CalendarDays size={13} />
              {formatDate(event.date)}
            </span>

            <span className="flex items-center gap-1.5">
              <Clock3 size={13} />
              {formatTime(event.date, event.startTime)}
              {event.endTime &&
                ` – ${formatTime(event.date, event.endTime)}`}
            </span>

            {event.location && (
              <span className="flex items-center gap-1.5">
                <MapPin size={13} />
                {event.location}
              </span>
            )}

          </div>

          {event.organizer && (
            <p className="mt-3 text-[10px] text-slate-500">
              Organized by {event.organizer}
            </p>
          )}

        </div>
      </div>
    </article>
  );
}

// =====================================================
// STUDENT CALENDAR
// =====================================================

export default function Calendar() {
  const [events, setEvents] = useState<CampusEvent[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [viewDate, setViewDate] = useState(() => {
    const today = new Date();

    return new Date(
      today.getFullYear(),
      today.getMonth(),
      1,
    );
  });

  const [selectedDate, setSelectedDate] = useState(
    toDateKey(new Date()),
  );

  const [category, setCategory] =
    useState<CategoryFilter>("All");

  const [search, setSearch] = useState("");

  // =====================================================
  // FETCH EVENTS FROM SUPABASE
  // =====================================================

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      try {
        setLoading(true);
        setError("");

        const records = await getPublishedCampusEvents();

        if (active) {
          setEvents(records);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load campus events.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadEvents();

    return () => {
      active = false;
    };
  }, []);

  // =====================================================
  // MONTH INFORMATION
  // =====================================================

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthLabel = viewDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const todayKey = toDateKey(new Date());

  // =====================================================
  // FILTER EVENTS
  // =====================================================

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return events
      .filter((event) => {
        const matchesCategory =
          category === "All" ||
          event.category === category;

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

        const matchesMonth = event.date.startsWith(
          `${year}-${String(month + 1).padStart(2, "0")}`,
        );

        return (
          matchesCategory &&
          matchesSearch &&
          matchesMonth
        );
      })
      .sort((a, b) => {
        const dateComparison = a.date.localeCompare(b.date);

        if (dateComparison !== 0) {
          return dateComparison;
        }

        return a.startTime.localeCompare(b.startTime);
      });
  }, [events, category, search, year, month]);

  // =====================================================
  // SELECTED DATE EVENTS
  // =====================================================

  const selectedEvents = filteredEvents.filter(
    (event) => event.date === selectedDate,
  );

  // =====================================================
  // CALENDAR GRID
  // =====================================================

  const firstWeekday =
    (new Date(year, month, 1).getDay() + 6) % 7;

  const daysInMonth = new Date(
    year,
    month + 1,
    0,
  ).getDate();

  const calendarCells = Array.from(
    {
      length:
        Math.ceil((firstWeekday + daysInMonth) / 7) * 7,
    },
    (_, index) => {
      const day = index - firstWeekday + 1;

      return day > 0 && day <= daysInMonth
        ? day
        : null;
    },
  );

  // =====================================================
  // CALENDAR ACTIONS
  // =====================================================

  function changeMonth(direction: number) {
    const nextDate = new Date(
      year,
      month + direction,
      1,
    );

    setViewDate(nextDate);
    setSelectedDate(toDateKey(nextDate));
  }

  function selectDay(day: number) {
    setSelectedDate(
      toDateKey(new Date(year, month, day)),
    );
  }

  // =====================================================
  // LOADING STATE
  // =====================================================

  if (loading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">

        <LoaderCircle
          size={30}
          className="animate-spin text-blue-400"
        />

        <p className="text-sm text-slate-400">
          Loading campus events...
        </p>

      </div>
    );
  }

  // =====================================================
  // ERROR STATE
  // =====================================================

  if (error) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-lg flex-col items-center justify-center px-4 text-center">

        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/20 bg-rose-500/10 text-rose-300">
          <AlertCircle size={25} />
        </div>

        <h2 className="mt-5 text-base font-bold text-white">
          Unable to load Campus Calendar
        </h2>

        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          {error}
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 flex min-h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700"
        >
          <RefreshCw size={14} />
          Reload calendar
        </button>

      </div>
    );
  }

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 rounded-2xl bg-[#0b1220] p-4 text-white sm:p-6">

      {/* Header */}

      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
          <CalendarDays size={15} />
          Campus activities
        </div>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
          Campus Calendar
        </h1>

        <p className="mt-1 text-xs text-slate-400 sm:text-sm">
          Explore upcoming college events, workshops and activities.
        </p>
      </div>

      {/* Summary */}

      <div className="grid grid-cols-2 gap-3">

        <div className="rounded-xl border border-[#292929] bg-[#151515] p-4">

          <div className="flex items-center gap-2 text-slate-400">
            <CalendarDays size={16} />
            <span className="text-xs">
              Events this month
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold text-white">
            {filteredEvents.length}
          </p>

        </div>

        <div className="rounded-xl border border-[#292929] bg-[#151515] p-4">

          <div className="flex items-center gap-2 text-emerald-400">
            <CalendarCheck size={16} />
            <span className="text-xs">
              Selected date
            </span>
          </div>

          <p className="mt-3 text-lg font-bold text-white">
            {new Date(
              `${selectedDate}T00:00:00`,
            ).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })}
          </p>

        </div>
      </div>

      {/* Search */}

      <div className="relative">

        <Search
          size={17}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
        />

        <input
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Search events and activities..."
          className="min-h-11 w-full rounded-xl border border-[#353535] bg-[#151515] pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
        />

      </div>

      {/* Category filters */}

      <div className="flex flex-wrap gap-2">

        {categories.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            className={`rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${
              category === item
                ? "border-blue-500 bg-blue-600 text-white"
                : "border-[#353535] bg-[#151515] text-slate-400 hover:text-white"
            }`}
          >
            {item}
          </button>
        ))}

      </div>

      {/* Calendar and events */}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1fr]">

        {/* Month calendar */}

        <section className="rounded-2xl border border-[#292929] bg-[#151515] p-4 sm:p-5">

          <div className="flex items-center justify-between">

            <div>
              <h2 className="text-base font-bold text-white">
                {monthLabel}
              </h2>

              <p className="mt-1 text-[10px] text-slate-500">
                Select a date to view events
              </p>
            </div>

            <div className="flex items-center gap-1">

              <button
                type="button"
                aria-label="Previous month"
                onClick={() => changeMonth(-1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#353535] text-slate-400 hover:bg-[#252525] hover:text-white"
              >
                <ChevronLeft size={17} />
              </button>

              <button
                type="button"
                aria-label="Next month"
                onClick={() => changeMonth(1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#353535] text-slate-400 hover:bg-[#252525] hover:text-white"
              >
                <ChevronRight size={17} />
              </button>

            </div>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-1">

            {[
              "MON",
              "TUE",
              "WED",
              "THU",
              "FRI",
              "SAT",
              "SUN",
            ].map((day) => (
              <div
                key={day}
                className="py-2 text-center text-[9px] font-bold tracking-wide text-slate-500"
              >
                {day}
              </div>
            ))}

            {calendarCells.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} />;
              }

              const dateKey = toDateKey(
                new Date(year, month, day),
              );

              const hasEvent = filteredEvents.some(
                (event) => event.date === dateKey,
              );

              const selected =
                selectedDate === dateKey;

              const today =
                todayKey === dateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-xs font-semibold transition ${
                    selected
                      ? "bg-blue-600 text-white"
                      : today
                        ? "border border-blue-400/50 bg-blue-500/10 text-blue-300"
                        : "text-slate-300 hover:bg-[#282828]"
                  }`}
                >
                  {day}

                  {hasEvent && (
                    <span
                      className={`absolute bottom-1 h-1 w-1 rounded-full ${
                        selected
                          ? "bg-white"
                          : "bg-blue-400"
                      }`}
                    />
                  )}
                </button>
              );
            })}

          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#292929] pt-4 text-[10px] text-slate-500">

            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              Event scheduled
            </span>

            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full border border-blue-400" />
              Today
            </span>

          </div>

        </section>

        {/* Selected day events */}

        <section className="min-w-0">

          <div className="mb-4">

            <h2 className="text-base font-bold text-white">
              Events on this date
            </h2>

            <p className="mt-1 text-[11px] text-slate-500">
              {formatDate(selectedDate)}
            </p>

          </div>

          <div className="space-y-3">

            {selectedEvents.length > 0 ? (
              selectedEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                />
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-[#353535] bg-[#151515] px-5 py-12 text-center">

                <CalendarDays
                  size={26}
                  className="mx-auto text-slate-500"
                />

                <h3 className="mt-4 text-sm font-semibold text-white">
                  No events on this date
                </h3>

                <p className="mt-2 text-xs text-slate-500">
                  Select another date to explore scheduled activities.
                </p>

              </div>
            )}

          </div>

        </section>

      </div>

      {/* Monthly event list */}

      <section>

        <div className="mb-4">

          <h2 className="text-base font-bold text-white">
            All events
          </h2>

          <p className="mt-1 text-[11px] text-slate-500">
            Events and activities for {monthLabel}
          </p>

        </div>

        {filteredEvents.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">

            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
              />
            ))}

          </div>
        ) : (
          <div className="rounded-xl border border-[#303030] bg-[#151515] p-8 text-center">

            <CalendarDays
              size={26}
              className="mx-auto text-slate-500"
            />

            <p className="mt-4 text-sm font-semibold text-white">
              {events.length === 0
                ? "No published campus events yet"
                : "No matching events"}
            </p>

            <p className="mt-2 text-xs text-slate-500">
              {events.length === 0
                ? "Published college events will appear here when they are added by the administration."
                : "Try a different category, search term or month."}
            </p>

          </div>
        )}

      </section>

      {/* Information notice */}

      <div className="rounded-xl border border-blue-400/20 bg-blue-500/[0.06] p-4">

        <p className="text-xs leading-relaxed text-blue-200">
          <strong>Campus updates:</strong> Events displayed here are
          retrieved from the CampusFlow database. Check event details
          and cancellation notices before attending.
        </p>

      </div>

    </div>
  );
}
