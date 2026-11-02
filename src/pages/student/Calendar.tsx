import { useMemo, useState } from "react";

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
} from "lucide-react";

type EventCategory =
  | "Workshop"
  | "Hackathon"
  | "Seminar"
  | "Academic"
  | "Campus";

interface CampusEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  date: string;
  time: string;
  location: string;
  organizer: string;
}

const DEMO_EVENTS: CampusEvent[] = [
  {
    id: "EVT-001",
    title: "Web Development Workshop",
    description:
      "Explore modern frontend development, React fundamentals and practical web development concepts.",
    category: "Workshop",
    date: "2026-11-05",
    time: "10:00 AM",
    location: "Computer Lab 1",
    organizer: "Department of IT",
  },
  {
    id: "EVT-002",
    title: "Cybersecurity Awareness Seminar",
    description:
      "Learn about ethical hacking, online safety, vulnerabilities and responsible cybersecurity practices.",
    category: "Seminar",
    date: "2026-11-08",
    time: "11:30 AM",
    location: "Seminar Hall",
    organizer: "Cybersecurity Club",
  },
  {
    id: "EVT-003",
    title: "Campus Innovation Hackathon",
    description:
      "A student innovation challenge focused on building technology solutions for real-world problems.",
    category: "Hackathon",
    date: "2026-11-12",
    time: "09:00 AM",
    location: "Main Auditorium",
    organizer: "Innovation Cell",
  },
  {
    id: "EVT-004",
    title: "Career Guidance Session",
    description:
      "Explore career opportunities, internships, resumes and interview preparation.",
    category: "Seminar",
    date: "2026-11-15",
    time: "12:00 PM",
    location: "Conference Room",
    organizer: "Career Development Cell",
  },
  {
    id: "EVT-005",
    title: "Internal Assessment",
    description:
      "Internal academic assessment. Check with your department for subject-wise details.",
    category: "Academic",
    date: "2026-11-18",
    time: "09:30 AM",
    location: "Assigned Classroom",
    organizer: "Academic Department",
  },
  {
    id: "EVT-006",
    title: "Annual Cultural Gathering",
    description:
      "A campus celebration featuring student performances, activities and cultural events.",
    category: "Campus",
    date: "2026-11-22",
    time: "04:00 PM",
    location: "College Ground",
    organizer: "Student Council",
  },
  {
    id: "EVT-007",
    title: "Python Programming Workshop",
    description:
      "A beginner-friendly practical session covering Python programming and problem solving.",
    category: "Workshop",
    date: "2026-11-26",
    time: "10:30 AM",
    location: "Computer Lab 2",
    organizer: "Department of Computer Science",
  },
];

const categories = [
  "All",
  "Workshop",
  "Hackathon",
  "Seminar",
  "Academic",
  "Campus",
] as const;

const categoryStyles: Record<EventCategory, string> = {
  Workshop: "bg-blue-500/10 text-blue-300 border-blue-400/20",
  Hackathon: "bg-violet-500/10 text-violet-300 border-violet-400/20",
  Seminar: "bg-amber-500/10 text-amber-300 border-amber-400/20",
  Academic: "bg-emerald-500/10 text-emerald-300 border-emerald-400/20",
  Campus: "bg-pink-500/10 text-pink-300 border-pink-400/20",
};

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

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

function EventCard({ event }: { event: CampusEvent }) {
  const Icon = getCategoryIcon(event.category);

  return (
    <article className="rounded-xl border border-[#303030] bg-[#171717] p-4 transition hover:border-[#454545]">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#353535] bg-[#222222] text-blue-300">
          <Icon size={19} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2 py-1 text-[9px] font-semibold ${categoryStyles[event.category]}`}
            >
              {event.category}
            </span>

            <span className="rounded-full border border-amber-400/20 bg-amber-500/10 px-2 py-1 text-[9px] font-semibold text-amber-300">
              DEMO EVENT
            </span>
          </div>

          <h3 className="text-sm font-bold text-white">
            {event.title}
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {event.description}
          </p>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#303030] pt-3 text-[10px] text-slate-400 sm:flex-row sm:flex-wrap sm:gap-4">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={13} />
              {formatDate(event.date)}
            </span>

            <span className="flex items-center gap-1.5">
              <Clock3 size={13} />
              {event.time}
            </span>

            <span className="flex items-center gap-1.5">
              <MapPin size={13} />
              {event.location}
            </span>
          </div>

          <p className="mt-3 text-[10px] text-slate-500">
            Organized by {event.organizer}
          </p>
        </div>
      </div>
    </article>
  );
}

export default function Calendar() {
  const [viewDate, setViewDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(
    toDateKey(new Date()),
  );

  const [category, setCategory] =
    useState<(typeof categories)[number]>("All");

  const [search, setSearch] = useState("");

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthLabel = viewDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const filteredEvents = useMemo(() => {
    return DEMO_EVENTS.filter((event) => {
      const matchesCategory =
        category === "All" || event.category === category;

      const matchesSearch =
        event.title.toLowerCase().includes(search.toLowerCase()) ||
        event.description.toLowerCase().includes(search.toLowerCase());

      return (
        matchesCategory &&
        matchesSearch &&
        event.date.startsWith(
          `${year}-${String(month + 1).padStart(2, "0")}`,
        )
      );
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [category, search, year, month]);

  const selectedEvents = filteredEvents.filter(
    (event) => event.date === selectedDate,
  );

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells = Array.from(
    { length: Math.ceil((firstWeekday + daysInMonth) / 7) * 7 },
    (_, index) => {
      const day = index - firstWeekday + 1;
      return day > 0 && day <= daysInMonth ? day : null;
    },
  );

  function changeMonth(direction: number) {
    const nextDate = new Date(year, month + direction, 1);

    setViewDate(nextDate);
    setSelectedDate(toDateKey(nextDate));
  }

  function selectDay(day: number) {
    setSelectedDate(
      toDateKey(new Date(year, month, day)),
    );
  }

  const todayKey = toDateKey(new Date());

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-8">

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
            <span className="text-xs">Events this month</span>
          </div>

          <p className="mt-3 text-2xl font-bold text-white">
            {filteredEvents.length}
          </p>
        </div>

        <div className="rounded-xl border border-[#292929] bg-[#151515] p-4">
          <div className="flex items-center gap-2 text-emerald-400">
            <CalendarCheck size={16} />
            <span className="text-xs">Selected date</span>
          </div>

          <p className="mt-3 text-lg font-bold text-white">
            {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(
              "en-IN",
              { day: "numeric", month: "short" },
            )}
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
          onChange={(event) => setSearch(event.target.value)}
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
            {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map(
              (day) => (
                <div
                  key={day}
                  className="py-2 text-center text-[9px] font-bold tracking-wide text-slate-500"
                >
                  {day}
                </div>
              ),
            )}

            {calendarCells.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} />;
              }

              const dateKey = toDateKey(new Date(year, month, day));

              const hasEvent = DEMO_EVENTS.some(
                (event) =>
                  event.date === dateKey &&
                  (category === "All" || event.category === category) &&
                  (event.title.toLowerCase().includes(search.toLowerCase()) ||
                    event.description.toLowerCase().includes(search.toLowerCase())),
              );

              const selected = selectedDate === dateKey;
              const today = todayKey === dateKey;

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
                        selected ? "bg-white" : "bg-blue-400"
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
                <EventCard key={event.id} event={event} />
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
              <button
                key={event.id}
                type="button"
                onClick={() => setSelectedDate(event.date)}
                className="text-left"
              >
                <EventCard event={event} />
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[#303030] bg-[#151515] p-8 text-center">
            <p className="text-sm font-semibold text-white">
              No matching events
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Try a different category or search term.
            </p>
          </div>
        )}
      </section>

      {/* Demo notice */}

      <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.06] p-4">
        <p className="text-xs leading-relaxed text-amber-200">
          <strong>Demo calendar:</strong> The events shown here are sample
          data for the CampusFlow prototype. They are not confirmed college
          events or official schedules.
        </p>
      </div>
    </div>
  );
}