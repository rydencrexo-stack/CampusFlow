
import type {
  CareerOpportunity,
  OpportunityBookmark,
  OpportunityApplication,
  OpportunityStatus,
} from "../types/career";

import { supabase } from "./supabase";

export class CareerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CareerError";
  }
}

type OpportunityRow = {
  id: string;
  title: string;
  organization: string;
  category: CareerOpportunity["category"];
  description: string;
  location: string;
  work_mode: CareerOpportunity["workMode"];
  compensation: CareerOpportunity["compensation"];
  stipend: string | null;
  eligible_courses: string[];
  eligible_years: string[];
  eligibility_details: string;
  deadline: string | null;
  application_url: string;
  status: OpportunityStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

type BookmarkRow = {
  id: string;
  student_id: string;
  opportunity_id: string;
  saved_at: string;
};

type ApplicationRow = {
  id: string;
  student_id: string;
  opportunity_id: string;
  status: OpportunityApplication["status"];
  applied_at: string | null;
  updated_at: string;
};

function throwDatabaseError(
  error: { message: string } | null,
  fallback: string,
): void {
  if (error) {
    throw new CareerError(error.message || fallback);
  }
}

async function requireAuthenticatedUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new CareerError(
      "Please sign in with your CampusFlow account.",
    );
  }

  return data.user;
}

function mapOpportunity(row: OpportunityRow): CareerOpportunity {
  return {
    id: row.id,
    title: row.title,
    organization: row.organization,
    category: row.category,
    description: row.description,
    location: row.location,
    workMode: row.work_mode,
    compensation: row.compensation,
    stipend: row.stipend ?? undefined,
    eligibleCourses: row.eligible_courses ?? [],
    eligibleYears: row.eligible_years ?? [],
    eligibilityDetails: row.eligibility_details,
    deadline: row.deadline ?? undefined,
    applicationUrl: row.application_url,
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at ?? undefined,
  };
}

function mapBookmark(row: BookmarkRow): OpportunityBookmark {
  return {
    id: row.id,
    studentId: row.student_id,
    opportunityId: row.opportunity_id,
    savedAt: row.saved_at,
  };
}

function mapApplication(
  row: ApplicationRow,
): OpportunityApplication {
  return {
    id: row.id,
    studentId: row.student_id,
    opportunityId: row.opportunity_id,
    status: row.status,
    appliedAt: row.applied_at ?? undefined,
    updatedAt: row.updated_at,
  };
}

// Validate opportunity fields before sending them to Supabase.
function validateOpportunity(
  data: Partial<CareerOpportunity>,
): void {
  if (data.title !== undefined) {
    if (!data.title.trim() || data.title.trim().length < 3) {
      throw new CareerError(
        "Opportunity title must contain at least 3 characters.",
      );
    }

    if (data.title.length > 120) {
      throw new CareerError(
        "Opportunity title cannot exceed 120 characters.",
      );
    }
  }

  if (data.organization !== undefined) {
    if (!data.organization.trim()) {
      throw new CareerError(
        "Please enter the organization name.",
      );
    }

    if (data.organization.length > 120) {
      throw new CareerError(
        "Organization name cannot exceed 120 characters.",
      );
    }
  }

  if (data.description !== undefined) {
    if (!data.description.trim()) {
      throw new CareerError(
        "Please provide an opportunity description.",
      );
    }

    if (data.description.length > 5000) {
      throw new CareerError(
        "Description cannot exceed 5000 characters.",
      );
    }
  }

  if (data.applicationUrl !== undefined) {
    try {
      const url = new URL(data.applicationUrl);

      if (
        url.protocol !== "http:" &&
        url.protocol !== "https:"
      ) {
        throw new Error("Invalid protocol");
      }
    } catch {
      throw new CareerError(
        "Please enter a valid application URL beginning with https:// or http://.",
      );
    }
  }

  if (
    data.status !== undefined &&
    !["Draft", "Published", "Archived"].includes(data.status)
  ) {
    throw new CareerError("Invalid opportunity status.");
  }

  if (
    data.deadline &&
    Number.isNaN(Date.parse(data.deadline))
  ) {
    throw new CareerError("Please enter a valid application deadline.");
  }
}

function toOpportunityInsert(
  data: Omit<
    CareerOpportunity,
    | "id"
    | "createdBy"
    | "createdAt"
    | "updatedAt"
    | "publishedAt"
  >,
  userId: string,
) {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    title: data.title.trim(),
    organization: data.organization.trim(),
    category: data.category,
    description: data.description.trim(),
    location: data.location.trim(),
    work_mode: data.workMode,
    compensation: data.compensation,
    stipend: data.stipend?.trim() || null,
    eligible_courses: data.eligibleCourses,
    eligible_years: data.eligibleYears,
    eligibility_details: data.eligibilityDetails.trim(),
    deadline: data.deadline || null,
    application_url: data.applicationUrl.trim(),
    status: data.status,
    created_by: userId,
    created_at: now,
    updated_at: now,
    published_at: data.status === "Published" ? now : null,
  };
}

// Create an opportunity. Database RLS restricts this to Central Admin.
export async function createCareerOpportunity(
  data: Omit<
    CareerOpportunity,
    | "id"
    | "createdBy"
    | "createdAt"
    | "updatedAt"
    | "publishedAt"
  >,
): Promise<CareerOpportunity> {
  const user = await requireAuthenticatedUser();

  validateOpportunity(data);

  const { data: result, error } = await supabase
    .from("career_opportunities")
    .insert(toOpportunityInsert(data, user.id))
    .select("*")
    .single();

  throwDatabaseError(
    error,
    "Unable to create the opportunity. Check your admin permissions.",
  );

  return mapOpportunity(result as OpportunityRow);
}

// Get all opportunities. RLS controls Central Admin visibility.
export async function getAllCareerOpportunities(): Promise<
  CareerOpportunity[]
> {
  await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("career_opportunities")
    .select("*")
    .order("updated_at", { ascending: false });

  throwDatabaseError(error, "Unable to load Career Hub opportunities.");

  return ((data ?? []) as OpportunityRow[]).map(mapOpportunity);
}

// Get published opportunities for active students.
export async function getPublishedOpportunities(): Promise<
  CareerOpportunity[]
> {
  await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("career_opportunities")
    .select("*")
    .eq("status", "Published")
    .order("deadline", {
      ascending: true,
      nullsFirst: false,
    });

  throwDatabaseError(error, "Unable to load Career Hub.");

  return ((data ?? []) as OpportunityRow[]).map(mapOpportunity);
}

// Get one published opportunity.
export async function getPublishedOpportunityById(
  opportunityId: string,
): Promise<CareerOpportunity | undefined> {
  await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("career_opportunities")
    .select("*")
    .eq("id", opportunityId)
    .eq("status", "Published")
    .maybeSingle();

  throwDatabaseError(error, "Unable to load this opportunity.");

  return data
    ? mapOpportunity(data as OpportunityRow)
    : undefined;
}

// Update an opportunity. Database RLS restricts this to Central Admin.
export async function updateCareerOpportunity(
  opportunityId: string,
  updates: Partial<
    Omit<
      CareerOpportunity,
      | "id"
      | "createdBy"
      | "createdAt"
      | "updatedAt"
      | "publishedAt"
    >
  >,
): Promise<CareerOpportunity> {
  await requireAuthenticatedUser();

  validateOpportunity(updates);

  const { data: existing, error: fetchError } = await supabase
    .from("career_opportunities")
    .select("*")
    .eq("id", opportunityId)
    .single();

  if (fetchError || !existing) {
    throw new CareerError(
      "Opportunity was not found or you do not have permission to edit it.",
    );
  }

  const current = existing as OpportunityRow;
  const nextStatus = updates.status ?? current.status;

  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
    published_at:
      nextStatus === "Published"
        ? current.published_at ?? new Date().toISOString()
        : current.published_at,
  };

  if ("title" in updates) payload.title = updates.title?.trim();
  if ("organization" in updates) {
    payload.organization = updates.organization?.trim();
  }
  if ("category" in updates) payload.category = updates.category;
  if ("description" in updates) {
    payload.description = updates.description?.trim();
  }
  if ("location" in updates) payload.location = updates.location?.trim();
  if ("workMode" in updates) payload.work_mode = updates.workMode;
  if ("compensation" in updates) {
    payload.compensation = updates.compensation;
  }
  if ("stipend" in updates) {
    payload.stipend = updates.stipend?.trim() || null;
  }
  if ("eligibleCourses" in updates) {
    payload.eligible_courses = updates.eligibleCourses;
  }
  if ("eligibleYears" in updates) {
    payload.eligible_years = updates.eligibleYears;
  }
  if ("eligibilityDetails" in updates) {
    payload.eligibility_details = updates.eligibilityDetails?.trim();
  }
  if ("deadline" in updates) {
    payload.deadline = updates.deadline || null;
  }
  if ("applicationUrl" in updates) {
    payload.application_url = updates.applicationUrl?.trim();
  }
  if ("status" in updates) payload.status = updates.status;

  const { data, error } = await supabase
    .from("career_opportunities")
    .update(payload)
    .eq("id", opportunityId)
    .select("*")
    .single();

  throwDatabaseError(
    error,
    "Unable to update the opportunity. Check your admin permissions.",
  );

  return mapOpportunity(data as OpportunityRow);
}

export async function publishCareerOpportunity(
  opportunityId: string,
): Promise<CareerOpportunity> {
  return updateCareerOpportunity(opportunityId, {
    status: "Published",
  });
}

export async function unpublishCareerOpportunity(
  opportunityId: string,
): Promise<CareerOpportunity> {
  return updateCareerOpportunity(opportunityId, {
    status: "Draft",
  });
}

export async function archiveCareerOpportunity(
  opportunityId: string,
): Promise<CareerOpportunity> {
  return updateCareerOpportunity(opportunityId, {
    status: "Archived",
  });
}

// Save an opportunity to the signed-in student's bookmarks.
export async function bookmarkOpportunity(
  opportunityId: string,
): Promise<OpportunityBookmark> {
  const user = await requireAuthenticatedUser();

  const { data: opportunity, error: opportunityError } = await supabase
    .from("career_opportunities")
    .select("id")
    .eq("id", opportunityId)
    .eq("status", "Published")
    .maybeSingle();

  if (opportunityError || !opportunity) {
    throw new CareerError("This opportunity is unavailable.");
  }

  const { data: existing, error: existingError } = await supabase
    .from("opportunity_bookmarks")
    .select("*")
    .eq("student_id", user.id)
    .eq("opportunity_id", opportunityId)
    .maybeSingle();

  throwDatabaseError(existingError, "Unable to check your saved opportunities.");

  if (existing) {
    return mapBookmark(existing as BookmarkRow);
  }

  const { data, error } = await supabase
    .from("opportunity_bookmarks")
    .insert({
      id: crypto.randomUUID(),
      student_id: user.id,
      opportunity_id: opportunityId,
      saved_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error?.code === "23505") {
    const { data: duplicate, error: duplicateError } = await supabase
      .from("opportunity_bookmarks")
      .select("*")
      .eq("student_id", user.id)
      .eq("opportunity_id", opportunityId)
      .single();

    throwDatabaseError(
      duplicateError,
      "Unable to save this opportunity.",
    );

    return mapBookmark(duplicate as BookmarkRow);
  }

  throwDatabaseError(error, "Unable to save this opportunity.");

  return mapBookmark(data as BookmarkRow);
}

// Remove a bookmark belonging to the signed-in student.
export async function removeOpportunityBookmark(
  opportunityId: string,
): Promise<void> {
  const user = await requireAuthenticatedUser();

  const { error } = await supabase
    .from("opportunity_bookmarks")
    .delete()
    .eq("student_id", user.id)
    .eq("opportunity_id", opportunityId);

  throwDatabaseError(error, "Unable to remove this saved opportunity.");
}

// Get bookmarks belonging to the signed-in student.
export async function getStudentBookmarks(): Promise<
  OpportunityBookmark[]
> {
  const user = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("opportunity_bookmarks")
    .select("*")
    .eq("student_id", user.id)
    .order("saved_at", { ascending: false });

  throwDatabaseError(error, "Unable to load your saved opportunities.");

  return ((data ?? []) as BookmarkRow[]).map(mapBookmark);
}

// Check whether an opportunity is bookmarked.
export async function isOpportunityBookmarked(
  opportunityId: string,
): Promise<boolean> {
  const user = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("opportunity_bookmarks")
    .select("id")
    .eq("student_id", user.id)
    .eq("opportunity_id", opportunityId)
    .maybeSingle();

  throwDatabaseError(error, "Unable to check your saved opportunities.");

  return Boolean(data);
}

// Start or update personal application tracking.
// This does not submit an application to the organization.
export async function trackOpportunityApplication(
  opportunityId: string,
  status: "Interested" | "Applied",
): Promise<OpportunityApplication> {
  const user = await requireAuthenticatedUser();

  const { data: opportunity, error: opportunityError } = await supabase
    .from("career_opportunities")
    .select("id")
    .eq("id", opportunityId)
    .eq("status", "Published")
    .maybeSingle();

  if (opportunityError || !opportunity) {
    throw new CareerError("This opportunity is unavailable.");
  }

  const { data: existing, error: existingError } = await supabase
    .from("opportunity_applications")
    .select("*")
    .eq("student_id", user.id)
    .eq("opportunity_id", opportunityId)
    .maybeSingle();

  throwDatabaseError(
    existingError,
    "Unable to check your application tracking record.",
  );

  const now = new Date().toISOString();
  const appliedAt =
    status === "Applied"
      ? (existing as ApplicationRow | null)?.applied_at ?? now
      : (existing as ApplicationRow | null)?.applied_at ?? null;

  if (existing) {
    const { data, error } = await supabase
      .from("opportunity_applications")
      .update({
        status,
        applied_at: appliedAt,
        updated_at: now,
      })
      .eq("id", (existing as ApplicationRow).id)
      .select("*")
      .single();

    throwDatabaseError(
      error,
      "Unable to update your application tracking.",
    );

    return mapApplication(data as ApplicationRow);
  }

  const { data, error } = await supabase
    .from("opportunity_applications")
    .insert({
      id: crypto.randomUUID(),
      student_id: user.id,
      opportunity_id: opportunityId,
      status,
      applied_at: appliedAt,
      updated_at: now,
    })
    .select("*")
    .single();

  if (error?.code === "23505") {
    const { data: duplicate, error: duplicateError } = await supabase
      .from("opportunity_applications")
      .select("*")
      .eq("student_id", user.id)
      .eq("opportunity_id", opportunityId)
      .single();

    throwDatabaseError(
      duplicateError,
      "Unable to update your application tracking.",
    );

    const duplicateRow = duplicate as ApplicationRow;

    const { data: updated, error: updateError } = await supabase
      .from("opportunity_applications")
      .update({
        status,
        applied_at:
          status === "Applied"
            ? duplicateRow.applied_at ?? now
            : duplicateRow.applied_at,
        updated_at: now,
      })
      .eq("id", duplicateRow.id)
      .select("*")
      .single();

    throwDatabaseError(
      updateError,
      "Unable to update your application tracking.",
    );

    return mapApplication(updated as ApplicationRow);
  }

  throwDatabaseError(
    error,
    "Unable to create your application tracking record.",
  );

  return mapApplication(data as ApplicationRow);
}

// Get application tracking records for the signed-in student.
export async function getStudentApplications(): Promise<
  OpportunityApplication[]
> {
  const user = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("opportunity_applications")
    .select("*")
    .eq("student_id", user.id)
    .order("updated_at", { ascending: false });

  throwDatabaseError(
    error,
    "Unable to load your application tracking records.",
  );

  return ((data ?? []) as ApplicationRow[]).map(mapApplication);
}
