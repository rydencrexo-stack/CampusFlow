import type {
  CareerOpportunity,
  OpportunityBookmark,
  OpportunityApplication,
  OpportunityStatus,
} from "../types/career";

import {
  getCurrentSession,
  getStudentById,
  getAdminAccounts,
} from "./auth";

import {
  readStorage,
  writeStorage,
} from "./storage";

const OPPORTUNITIES_KEY = "campusflow_opportunities";
const BOOKMARKS_KEY = "campusflow_opportunity_bookmarks";
const APPLICATIONS_KEY = "campusflow_opportunity_applications";

export class CareerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CareerError";
  }
}

// Storage helpers
function readOpportunities(): CareerOpportunity[] {
  return readStorage<CareerOpportunity[]>(
    OPPORTUNITIES_KEY,
    [],
  );
}

function saveOpportunities(
  opportunities: CareerOpportunity[],
): void {
  if (!writeStorage(OPPORTUNITIES_KEY, opportunities)) {
    throw new CareerError(
      "Unable to save opportunities. Please try again.",
    );
  }
}

function readBookmarks(): OpportunityBookmark[] {
  return readStorage<OpportunityBookmark[]>(
    BOOKMARKS_KEY,
    [],
  );
}

function saveBookmarks(bookmarks: OpportunityBookmark[]): void {
  if (!writeStorage(BOOKMARKS_KEY, bookmarks)) {
    throw new CareerError(
      "Unable to save bookmarks. Please try again.",
    );
  }
}

function readApplications(): OpportunityApplication[] {
  return readStorage<OpportunityApplication[]>(
    APPLICATIONS_KEY,
    [],
  );
}

function saveApplications(
  applications: OpportunityApplication[],
): void {
  if (!writeStorage(APPLICATIONS_KEY, applications)) {
    throw new CareerError(
      "Unable to save application tracking data.",
    );
  }
}

// Require an active student session.
function requireStudent() {
  const session = getCurrentSession();

  if (
    !session?.authenticated ||
    session.role !== "student"
  ) {
    throw new CareerError(
      "Please sign in with your student account.",
    );
  }

  const student = getStudentById(session.userId);

  if (!student || student.accountStatus !== "active") {
    throw new CareerError(
      "Your student account is unavailable or restricted.",
    );
  }

  return { session, student };
}

// Only the Primary Central Admin can manage opportunities.
function requireCentralAdmin() {
  const session = getCurrentSession();

  if (
    !session?.authenticated ||
    session.role !== "admin"
  ) {
    throw new CareerError(
      "Administrator access is required.",
    );
  }

  const additionalAdmins = getAdminAccounts();

  const isAdditionalAdmin = additionalAdmins.some(
    (admin) => admin.id === session.userId,
  );

  if (isAdditionalAdmin) {
    throw new CareerError(
      "Only the Primary Central Admin can manage Career Hub opportunities.",
    );
  }

  return session;
}

// Validate opportunity fields.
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

  if (data.applicationUrl?.trim()) {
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
    data.status &&
    !["Draft", "Published", "Archived"].includes(data.status)
  ) {
    throw new CareerError(
      "Invalid opportunity status.",
    );
  }

  if (
    data.deadline &&
    Number.isNaN(Date.parse(data.deadline))
  ) {
    throw new CareerError(
      "Please enter a valid application deadline.",
    );
  }
}

// Create an opportunity. Central Admin only.
export function createCareerOpportunity(
  data: Omit<
    CareerOpportunity,
    | "id"
    | "createdBy"
    | "createdAt"
    | "updatedAt"
    | "publishedAt"
  >,
): CareerOpportunity {
  const session = requireCentralAdmin();

  validateOpportunity(data);

  const now = new Date().toISOString();

  const opportunity: CareerOpportunity = {
    ...data,
    id: crypto.randomUUID(),
    createdBy: session.userId,
    createdAt: now,
    updatedAt: now,
    publishedAt:
      data.status === "Published" ? now : undefined,
  };

  const opportunities = readOpportunities();

  saveOpportunities([
    opportunity,
    ...opportunities,
  ]);

  return opportunity;
}

// Get every opportunity for Central Admin management.
export function getAllCareerOpportunities(): CareerOpportunity[] {
  requireCentralAdmin();

  return readOpportunities().sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() -
      new Date(a.updatedAt).getTime(),
  );
}

// Get published opportunities for students.
export function getPublishedOpportunities(): CareerOpportunity[] {
  requireStudent();

  return readOpportunities()
    .filter((item) => item.status === "Published")
    .sort((a, b) => {
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;

      return (
        new Date(a.deadline).getTime() -
        new Date(b.deadline).getTime()
      );
    });
}

// Get a published opportunity by ID for students.
export function getPublishedOpportunityById(
  opportunityId: string,
): CareerOpportunity | undefined {
  requireStudent();

  return readOpportunities().find(
    (item) =>
      item.id === opportunityId &&
      item.status === "Published",
  );
}

// Update an opportunity. Central Admin only.
export function updateCareerOpportunity(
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
): CareerOpportunity {
  requireCentralAdmin();

  validateOpportunity(updates);

  const opportunities = readOpportunities();

  const existing = opportunities.find(
    (item) => item.id === opportunityId,
  );

  if (!existing) {
    throw new CareerError(
      "Opportunity was not found.",
    );
  }

  const now = new Date().toISOString();

  const nextStatus =
    updates.status ?? existing.status;

  const updated: CareerOpportunity = {
    ...existing,
    ...updates,
    updatedAt: now,
    publishedAt:
      nextStatus === "Published"
        ? existing.publishedAt ?? now
        : existing.publishedAt,
  };

  saveOpportunities(
    opportunities.map((item) =>
      item.id === opportunityId ? updated : item,
    ),
  );

  return updated;
}

// Publish an opportunity.
export function publishCareerOpportunity(
  opportunityId: string,
): CareerOpportunity {
  return updateCareerOpportunity(
    opportunityId,
    { status: "Published" as OpportunityStatus },
  );
}

// Unpublish an opportunity and save it as a draft.
export function unpublishCareerOpportunity(
  opportunityId: string,
): CareerOpportunity {
  return updateCareerOpportunity(
    opportunityId,
    { status: "Draft" },
  );
}

// Archive an opportunity instead of permanently deleting its record.
export function archiveCareerOpportunity(
  opportunityId: string,
): CareerOpportunity {
  return updateCareerOpportunity(
    opportunityId,
    { status: "Archived" },
  );
}

// Save an opportunity to the student's bookmarks.
export function bookmarkOpportunity(
  opportunityId: string,
): OpportunityBookmark {
  const { session } = requireStudent();

  const opportunity = readOpportunities().find(
    (item) =>
      item.id === opportunityId &&
      item.status === "Published",
  );

  if (!opportunity) {
    throw new CareerError(
      "This opportunity is unavailable.",
    );
  }

  const bookmarks = readBookmarks();

  const existing = bookmarks.find(
    (item) =>
      item.studentId === session.userId &&
      item.opportunityId === opportunityId,
  );

  if (existing) {
    return existing;
  }

  const bookmark: OpportunityBookmark = {
    id: crypto.randomUUID(),
    studentId: session.userId,
    opportunityId,
    savedAt: new Date().toISOString(),
  };

  saveBookmarks([bookmark, ...bookmarks]);

  return bookmark;
}

// Remove a bookmark belonging to the signed-in student.
export function removeOpportunityBookmark(
  opportunityId: string,
): void {
  const { session } = requireStudent();

  const bookmarks = readBookmarks();

  saveBookmarks(
    bookmarks.filter(
      (item) =>
        !(
          item.studentId === session.userId &&
          item.opportunityId === opportunityId
        ),
    ),
  );
}

// Get bookmarks belonging to the signed-in student.
export function getStudentBookmarks(): OpportunityBookmark[] {
  const { session } = requireStudent();

  return readBookmarks().filter(
    (item) => item.studentId === session.userId,
  );
}

// Check whether an opportunity is bookmarked.
export function isOpportunityBookmarked(
  opportunityId: string,
): boolean {
  const { session } = requireStudent();

  return readBookmarks().some(
    (item) =>
      item.studentId === session.userId &&
      item.opportunityId === opportunityId,
  );
}

// Start or update personal application tracking.
// This does not submit an application to the organization.
export function trackOpportunityApplication(
  opportunityId: string,
  status: "Interested" | "Applied",
): OpportunityApplication {
  const { session } = requireStudent();

  const opportunity = readOpportunities().find(
    (item) =>
      item.id === opportunityId &&
      item.status === "Published",
  );

  if (!opportunity) {
    throw new CareerError(
      "This opportunity is unavailable.",
    );
  }

  const applications = readApplications();

  const existing = applications.find(
    (item) =>
      item.studentId === session.userId &&
      item.opportunityId === opportunityId,
  );

  const now = new Date().toISOString();

  const application: OpportunityApplication = {
    id: existing?.id ?? crypto.randomUUID(),
    studentId: session.userId,
    opportunityId,
    status,
    appliedAt:
      status === "Applied"
        ? existing?.appliedAt ?? now
        : existing?.appliedAt,
    updatedAt: now,
  };

  const updatedApplications = existing
    ? applications.map((item) =>
        item.id === existing.id ? application : item,
      )
    : [application, ...applications];

  saveApplications(updatedApplications);

  return application;
}

// Get application tracking records for the signed-in student.
export function getStudentApplications(): OpportunityApplication[] {
  const { session } = requireStudent();

  return readApplications()
    .filter(
      (item) => item.studentId === session.userId,
    )
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() -
        new Date(a.updatedAt).getTime(),
    );
}