import { supabase } from "./supabase";

export type EventCategory =
  | "Workshop"
  | "Hackathon"
  | "Seminar"
  | "Academic"
  | "Campus";

export type CampusEventStatus =
  | "Draft"
  | "Published"
  | "Cancelled";

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  date: string;
  startTime: string;
  endTime?: string;
  location: string;
  organizer: string;
  status: CampusEventStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export type CampusEventInput = Omit<
  CampusEvent,
  | "id"
  | "createdBy"
  | "createdAt"
  | "updatedAt"
  | "publishedAt"
>;

export type CampusEventUpdates = Partial<CampusEventInput>;

interface CampusEventRow {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  event_date: string;
  start_time: string;
  end_time: string | null;
  location: string;
  organizer: string;
  status: CampusEventStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export class CalendarError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CalendarError";
  }
}

function throwDatabaseError(
  error: { message: string } | null,
  fallback: string,
): void {
  if (error) {
    throw new CalendarError(error.message || fallback);
  }
}

async function requireAuthenticatedUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new CalendarError(
      "Please sign in with your CampusFlow account.",
    );
  }

  return data.user;
}

function mapCampusEvent(row: CampusEventRow): CampusEvent {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.event_date,
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time?.slice(0, 5) ?? undefined,
    location: row.location,
    organizer: row.organizer,
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at ?? undefined,
  };
}

function validateCampusEvent(
  data: Partial<CampusEventInput>,
): void {
  if (data.title !== undefined) {
    if (data.title.trim().length < 3) {
      throw new CalendarError(
        "Event title must contain at least 3 characters.",
      );
    }

    if (data.title.length > 120) {
      throw new CalendarError(
        "Event title cannot exceed 120 characters.",
      );
    }
  }

  if (
    data.description !== undefined &&
    data.description.length > 5000
  ) {
    throw new CalendarError(
      "Event description cannot exceed 5000 characters.",
    );
  }

  if (
    data.location !== undefined &&
    data.location.length > 200
  ) {
    throw new CalendarError(
      "Event location cannot exceed 200 characters.",
    );
  }

  if (
    data.organizer !== undefined &&
    data.organizer.length > 150
  ) {
    throw new CalendarError(
      "Organizer name cannot exceed 150 characters.",
    );
  }

  if (
    data.date !== undefined &&
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date)
  ) {
    throw new CalendarError("Please enter a valid event date.");
  }

  const timePattern =
    /^(?:[01]\d|2[0-3]):[0-5]\d$/;

  if (
    data.startTime !== undefined &&
    !timePattern.test(data.startTime)
  ) {
    throw new CalendarError(
      "Please enter a valid event start time.",
    );
  }

  if (
    data.endTime &&
    !timePattern.test(data.endTime)
  ) {
    throw new CalendarError(
      "Please enter a valid event end time.",
    );
  }

  if (
    data.startTime &&
    data.endTime &&
    data.endTime <= data.startTime
  ) {
    throw new CalendarError(
      "Event end time must be later than its start time.",
    );
  }

  if (
    data.category !== undefined &&
    ![
      "Workshop",
      "Hackathon",
      "Seminar",
      "Academic",
      "Campus",
    ].includes(data.category)
  ) {
    throw new CalendarError("Invalid event category.");
  }

  if (
    data.status !== undefined &&
    !["Draft", "Published", "Cancelled"].includes(data.status)
  ) {
    throw new CalendarError("Invalid event status.");
  }
}

function toDatabasePayload(
  data: CampusEventInput,
  userId: string,
) {
  return {
    title: data.title.trim(),
    description: data.description.trim(),
    category: data.category,
    event_date: data.date,
    start_time: data.startTime,
    end_time: data.endTime || null,
    location: data.location.trim(),
    organizer: data.organizer.trim(),
    status: data.status,
    created_by: userId,
  };
}

// Admin: retrieve all events visible under RLS.
export async function getAllCampusEvents(): Promise<
  CampusEvent[]
> {
  await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("campus_events")
    .select("*")
    .order("event_date", { ascending: true })
    .order("start_time", { ascending: true });

  throwDatabaseError(
    error,
    "Unable to load campus events.",
  );

  return ((data ?? []) as CampusEventRow[]).map(
    mapCampusEvent,
  );
}

// Student: retrieve published events and published cancellations.
// RLS additionally ensures only active students can read them.
export async function getPublishedCampusEvents(): Promise<
  CampusEvent[]
> {
  await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("campus_events")
    .select("*")
    .in("status", ["Published", "Cancelled"])
    .not("published_at", "is", null)
    .order("event_date", { ascending: true })
    .order("start_time", { ascending: true });

  throwDatabaseError(
    error,
    "Unable to load the campus calendar.",
  );

  return ((data ?? []) as CampusEventRow[]).map(
    mapCampusEvent,
  );
}

// Admin: create an event.
export async function createCampusEvent(
  data: CampusEventInput,
): Promise<CampusEvent> {
  const user = await requireAuthenticatedUser();

  validateCampusEvent(data);

  const { data: result, error } = await supabase
    .from("campus_events")
    .insert(toDatabasePayload(data, user.id))
    .select("*")
    .single();

  throwDatabaseError(
    error,
    "Unable to create the event. Check your admin permissions.",
  );

  return mapCampusEvent(result as CampusEventRow);
}

// Admin: update an existing event.
export async function updateCampusEvent(
  eventId: string,
  updates: CampusEventUpdates,
): Promise<CampusEvent> {
  await requireAuthenticatedUser();

  validateCampusEvent(updates);

  const payload: Record<string, unknown> = {};

  if ("title" in updates) {
    payload.title = updates.title?.trim();
  }

  if ("description" in updates) {
    payload.description = updates.description?.trim();
  }

  if ("category" in updates) {
    payload.category = updates.category;
  }

  if ("date" in updates) {
    payload.event_date = updates.date;
  }

  if ("startTime" in updates) {
    payload.start_time = updates.startTime;
  }

  if ("endTime" in updates) {
    payload.end_time = updates.endTime || null;
  }

  if ("location" in updates) {
    payload.location = updates.location?.trim();
  }

  if ("organizer" in updates) {
    payload.organizer = updates.organizer?.trim();
  }

  if ("status" in updates) {
    payload.status = updates.status;
  }

  if (Object.keys(payload).length === 0) {
    throw new CalendarError("No event changes were provided.");
  }

  const { data, error } = await supabase
    .from("campus_events")
    .update(payload)
    .eq("id", eventId)
    .select("*")
    .single();

  throwDatabaseError(
    error,
    "Unable to update the event. Check your admin permissions.",
  );

  return mapCampusEvent(data as CampusEventRow);
}

// Admin: publish an event.
export async function publishCampusEvent(
  eventId: string,
): Promise<CampusEvent> {
  return updateCampusEvent(eventId, {
    status: "Published",
  });
}

// Admin: return an event to Draft.
export async function unpublishCampusEvent(
  eventId: string,
): Promise<CampusEvent> {
  return updateCampusEvent(eventId, {
    status: "Draft",
  });
}

// Admin: cancel a published event.
export async function cancelCampusEvent(
  eventId: string,
): Promise<CampusEvent> {
  return updateCampusEvent(eventId, {
    status: "Cancelled",
  });
}