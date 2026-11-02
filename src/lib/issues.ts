import type {
  CampusIssue,
  IssueStatus,
} from "../types/issues";

import { supabase } from "./supabase";

export class IssueError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IssueError";
  }
}

export interface CreateIssueInput {
  type: CampusIssue["type"];
  category: CampusIssue["category"];
  title: string;
  description: string;
  location: string;
  attachmentName?: string;
  attachmentPath?: string;
  isConfidential?: boolean;
}

type ProfileRow = {
  id: string;
  role: string;
  account_status: string;
  is_primary_admin: boolean;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  email: string | null;
};

type IssueRow = {
  id: string;
  type: string;
  category: string;
  title: string;
  description: string;
  location: string;
  is_confidential: boolean;
  attachment_path: string | null;
  status: string;
  admin_response: string | null;
  responded_by: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
};

type PrivateDetailsRow = {
  issue_id: string;
  student_id: string;
  student_name_snapshot: string;
  created_at: string;
};

const validStatuses: IssueStatus[] = [
  "submitted",
  "under-review",
  "in-progress",
  "resolved",
  "rejected",
];


function fail(message: string): never {
  throw new IssueError(message);
}

function readError(
  error: { message?: string } | null | undefined,
): string {
  return (
    error?.message ||
    "An unexpected database error occurred."
  );
}

// =====================================================
// AUTHENTICATION AND PROFILE VALIDATION
// =====================================================

async function getSignedInProfile(
  expectedRole?: "student" | "admin",
) {
  const {
    data: authData,
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    fail(readError(authError));
  }

  if (!authData.user) {
    fail(
      "Your session has expired. Please sign in again.",
    );
  }

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select(
      "id, role, account_status, is_primary_admin, first_name, middle_name, last_name, email",
    )
    .eq("id", authData.user.id)
    .single();

  if (profileError || !profile) {
    fail(
      `Unable to verify your CampusFlow profile: ${readError(
        profileError,
      )}`,
    );
  }

  const profileRow = profile as ProfileRow;

  if (
    expectedRole &&
    profileRow.role !== expectedRole
  ) {
    fail(
      expectedRole === "student"
        ? "Please sign in with a student account to continue."
        : "Only administrators can manage campus issues.",
    );
  }

  if (profileRow.account_status !== "active") {
    fail(
      "Your account is not active. Contact CampusFlow administration.",
    );
  }

  return {
    user: authData.user,
    profile: profileRow,
  };
}

// =====================================================
// DATABASE ROW MAPPING
// =====================================================

function mapIssue(
  row: IssueRow,
  privateDetails?: PrivateDetailsRow,
  revealHistory: CampusIssue["identityRevealHistory"] = [],
): CampusIssue {
  const isConfidential = Boolean(
    row.is_confidential,
  );

  const privateName =
    privateDetails?.student_name_snapshot || "Student";

  return {
    id: row.id,

    studentId: isConfidential
      ? "REDACTED"
      : privateDetails?.student_id || "",

    studentName: isConfidential
      ? "Anonymous Student"
      : privateName,

    isConfidential,

    identityRevealHistory: revealHistory ?? [],

    type: row.type as CampusIssue["type"],

    category: row.category as CampusIssue["category"],

    title: row.title,

    description: row.description,

    location: row.location,

    attachmentName: row.attachment_path
      ? row.attachment_path.split("/").pop()
      : undefined,

    status: row.status as IssueStatus,

    adminResponse:
      row.admin_response || undefined,

    respondedBy:
      row.responded_by || undefined,

    respondedAt:
      row.responded_at || undefined,

    createdAt: row.created_at,

    updatedAt: row.updated_at,
  };
}

// =====================================================
// NAME AND PRIVACY HELPERS
// =====================================================

function getStudentName(
  profile: ProfileRow,
): string {
  return [
    profile.first_name,
    profile.middle_name,
    profile.last_name,
  ]
    .filter((part) => Boolean(part?.trim()))
    .join(" ")
    .trim();
}

function maskConfidentialIdentity(
  issue: CampusIssue,
): CampusIssue {
  if (!issue.isConfidential) {
    return issue;
  }

  return {
    ...issue,
    studentId: "REDACTED",
    studentName: "Anonymous Student",
    identityRevealHistory: [],
  };
}

// =====================================================
// INPUT VALIDATION
// =====================================================

function validateInput(
  data: CreateIssueInput,
) {
  const title = data.title.trim();

  const description = data.description.trim();

  const location = data.location.trim();

  if (title.length < 5 || title.length > 120) {
    fail(
      "Issue title must contain between 5 and 120 characters.",
    );
  }

  if (
    description.length < 15 ||
    description.length > 3000
  ) {
    fail(
      "Please provide a description between 15 and 3000 characters.",
    );
  }

  if (!location || location.length > 150) {
    fail(
      "Please enter a campus location (maximum 150 characters).",
    );
  }

  return {
    title,
    description,
    location,
  };
}

// =====================================================
// CREATE ISSUE
// =====================================================

export async function createIssue(
  data: CreateIssueInput,
): Promise<CampusIssue> {
  const { user, profile } =
    await getSignedInProfile("student");

  const {
    title,
    description,
    location,
  } = validateInput(data);

  const isConfidential =
    data.isConfidential === true;

  // The database function creates both the issue
  // and private ownership row in one transaction.

  const callIssueRpc = supabase.rpc.bind(
    supabase,
  ) as unknown as (
    functionName: string,
    args: Record<string, unknown>,
  ) => Promise<{
    data: unknown;
    error: { message?: string } | null;
  }>;

  const {
    data: createdId,
    error: createError,
  } = await callIssueRpc(
    "submit_campus_issue",
    {
      p_type: data.type,
      p_category: data.category,
      p_title: title,
      p_description: description,
      p_location: location,
      p_is_confidential: isConfidential,
      p_attachment_path:
        data.attachmentPath || null,
    },
  );

  if (createError) {
    fail(
      `Unable to submit your issue: ${readError(
        createError,
      )}`,
    );
  }

  if (
    !createdId ||
    typeof createdId !== "string"
  ) {
    fail(
      "The issue was not created. The database returned no issue ID.",
    );
  }

  // Build the returned issue model.

  const now = new Date().toISOString();

  const studentName =
    getStudentName(profile) ||
    user.email ||
    "Student";

  const inserted: IssueRow = {
    id: createdId,

    type: data.type,

    category: data.category,

    title,

    description,

    location,

    is_confidential: isConfidential,

    attachment_path:
      data.attachmentPath || null,

    status: "submitted",

    admin_response: null,

    responded_by: null,

    responded_at: null,

    created_at: now,

    updated_at: now,
  };

  return mapIssue(inserted, {
    issue_id: createdId,
    student_id: user.id,
    student_name_snapshot: studentName,
    created_at: now,
  });
}

// =====================================================
// GET STUDENT ISSUES
// =====================================================

export async function getStudentIssues(): Promise<
  CampusIssue[]
> {
  const { user } =
    await getSignedInProfile("student");

  const {
    data: privateRows,
    error: privateError,
  } = await supabase
    .from("issue_private_details")
    .select(
      "issue_id, student_id, student_name_snapshot, created_at",
    )
    .eq("student_id", user.id);

  if (privateError) {
    fail(
      `Unable to load your issue records: ${readError(
        privateError,
      )}`,
    );
  }

  const details =
    (privateRows || []) as PrivateDetailsRow[];

  if (details.length === 0) {
    return [];
  }

  const ids = details.map(
    (item) => item.issue_id,
  );

  const {
    data: rows,
    error,
  } = await supabase
    .from("campus_issues")
    .select("*")
    .in("id", ids)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    fail(
      `Unable to load your submissions: ${readError(
        error,
      )}`,
    );
  }

  const detailById = new Map(
    details.map((item) => [
      item.issue_id,
      item,
    ]),
  );

  return ((rows || []) as IssueRow[]).map(
    (row) =>
      mapIssue(
        row,
        detailById.get(row.id),
      ),
  );
}

// =====================================================
// GET ONE STUDENT ISSUE
// =====================================================

export async function getStudentIssueById(
  issueId: string,
): Promise<CampusIssue | undefined> {
  const { user } =
    await getSignedInProfile("student");

  const {
    data: privateDetails,
    error: privateError,
  } = await supabase
    .from("issue_private_details")
    .select(
      "issue_id, student_id, student_name_snapshot, created_at",
    )
    .eq("issue_id", issueId)
    .eq("student_id", user.id)
    .maybeSingle();

  if (privateError) {
    fail(readError(privateError));
  }

  if (!privateDetails) {
    return undefined;
  }

  const privateRow =
    privateDetails as PrivateDetailsRow;

  const {
    data: row,
    error,
  } = await supabase
    .from("campus_issues")
    .select("*")
    .eq("id", issueId)
    .maybeSingle();

  if (error) {
    fail(readError(error));
  }

  return row
    ? mapIssue(
        row as IssueRow,
        privateRow,
      )
    : undefined;
}

// =====================================================
// ADMIN ISSUE QUEUE
// =====================================================

export async function getAllIssues(): Promise<
  CampusIssue[]
> {
  await getSignedInProfile("admin");

  const {
    data: rows,
    error,
  } = await supabase
    .from("campus_issues")
    .select("*")
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    fail(
      `Unable to load campus issues: ${readError(
        error,
      )}`,
    );
  }

  const issueRows =
    (rows || []) as IssueRow[];

  // Do not load confidential identities
  // into the normal admin issue queue.

  const publicIds = issueRows
    .filter((row) => !row.is_confidential)
    .map((row) => row.id);

  let details: PrivateDetailsRow[] = [];

  if (publicIds.length > 0) {
    const {
      data: detailRows,
      error: detailError,
    } = await supabase
      .from("issue_private_details")
      .select(
        "issue_id, student_id, student_name_snapshot, created_at",
      )
      .in("issue_id", publicIds);

    // If the active admin role cannot read private
    // details, keep names hidden.

    if (!detailError) {
      details =
        (detailRows || []) as PrivateDetailsRow[];
    }
  }

  const detailById = new Map(
    details.map((item) => [
      item.issue_id,
      item,
    ]),
  );

  return issueRows.map(
    (row) =>
      maskConfidentialIdentity(
        mapIssue(
          row,
          detailById.get(row.id),
        ),
      ),
  );
}

// =====================================================
// GET ONE ADMIN ISSUE
// =====================================================

export async function getIssueById(
  issueId: string,
): Promise<CampusIssue | undefined> {
  await getSignedInProfile("admin");

  const {
    data: row,
    error,
  } = await supabase
    .from("campus_issues")
    .select("*")
    .eq("id", issueId)
    .maybeSingle();

  if (error) {
    fail(readError(error));
  }

  if (!row) {
    return undefined;
  }

  const issueRow = row as IssueRow;

  let details:
    | PrivateDetailsRow
    | undefined;

  if (!row.is_confidential) {
    const {
      data,
      error: detailError,
    } = await supabase
      .from("issue_private_details")
      .select(
        "issue_id, student_id, student_name_snapshot, created_at",
      )
      .eq("issue_id", issueId)
      .maybeSingle();

    if (!detailError) {
      details =
        (data as PrivateDetailsRow | null) ||
        undefined;
    }
  }

  return maskConfidentialIdentity(
    mapIssue(issueRow, details),
  );
}

// =====================================================
// REVEAL CONFIDENTIAL IDENTITY
// PRIMARY CENTRAL ADMIN ONLY
// =====================================================

export async function revealIssueIdentity(
  issueId: string,
  reason: string,
): Promise<CampusIssue> {
  const { user, profile } =
    await getSignedInProfile("admin");

  if (!profile.is_primary_admin) {
    fail(
      "Only the Primary Central Admin can access confidential student identities.",
    );
  }

  const trimmedReason = reason.trim();

  if (
    trimmedReason.length < 10 ||
    trimmedReason.length > 500
  ) {
    fail(
      "Please provide a reason between 10 and 500 characters.",
    );
  }

  const {
    data: row,
    error: issueError,
  } = await supabase
    .from("campus_issues")
    .select("*")
    .eq("id", issueId)
    .maybeSingle();

  if (issueError) {
    fail(readError(issueError));
  }

  if (!row) {
    fail("Campus issue was not found.");
  }

  const issueRow = row as IssueRow;

  if (!issueRow.is_confidential) {
    fail(
      "This issue was not submitted confidentially.",
    );
  }

  const {
    data: privateDetails,
    error: privateError,
  } = await supabase
    .from("issue_private_details")
    .select(
      "issue_id, student_id, student_name_snapshot, created_at",
    )
    .eq("issue_id", issueId)
    .single();

  if (privateError || !privateDetails) {
    fail(
      `Unable to retrieve the confidential identity: ${readError(
        privateError,
      )}`,
    );
  }

  const privateRow =
    privateDetails as PrivateDetailsRow;

  const adminName =
    getStudentName(profile) ||
    user.email ||
    "Central Admin";

  const {
    data: reveal,
    error: revealError,
  } = await supabase
    .from("issue_identity_reveals")
    .insert({
      issue_id: issueId,
      admin_id: user.id,
      admin_name_snapshot: adminName,
      reason: trimmedReason,
    })
    .select(
      "id, admin_id, admin_name_snapshot, reason, revealed_at",
    )
    .single();

  if (revealError || !reveal) {
    fail(
      `Identity was not revealed because the audit record could not be saved: ${readError(
        revealError,
      )}`,
    );
  }

  const issue = mapIssue(
    issueRow,
    privateRow,
  );

  return {
    ...issue,

    studentId: privateRow.student_id,

    studentName:
      privateRow.student_name_snapshot,

    identityRevealHistory: [
      {
        id: reveal.id,
        adminId: reveal.admin_id,
        adminName: reveal.admin_name_snapshot,
        reason: reveal.reason,
        revealedAt: reveal.revealed_at,
      },
    ],
  };
}

// =====================================================
// ADMIN STATUS UPDATE AND RESPONSE
// =====================================================

// Admin status and response update through the secure database function.
export async function updateIssueStatus(
  issueId: string,
  status: IssueStatus,
  adminResponse?: string,
): Promise<CampusIssue> {
  await getSignedInProfile("admin");

  if (!validStatuses.includes(status)) {
    fail("Invalid issue status.");
  }

  const response = adminResponse?.trim() || "";

  if (response.length > 2000) {
    fail("Administration response cannot exceed 2000 characters.");
  }

  // The database function resolves the student privately,
  // updates the issue, and creates the notification transactionally.
  const callIssueRpc = supabase.rpc.bind(supabase) as unknown as (
    functionName: string,
    args: Record<string, unknown>,
  ) => Promise<{
    data: unknown;
    error: { message?: string } | null;
  }>;

  const { data, error } = await callIssueRpc(
    "admin_update_campus_issue",
    {
      p_issue_id: issueId,
      p_status: status,
      p_admin_response: response || null,
    },
  );

  if (error) {
    fail(`Unable to update this issue: ${readError(error)}`);
  }

  // Supabase may return a composite row as an object or an array.
  const updatedRow = Array.isArray(data) ? data[0] : data;

  if (
    !updatedRow ||
    typeof updatedRow !== "object" ||
    !("id" in updatedRow)
  ) {
    fail("The database updated no issue or returned an invalid response.");
  }

  return mapIssue(updatedRow as IssueRow);
}

// =====================================================
// ISSUE STATISTICS
// =====================================================

export async function getIssueStatistics() {
  const issues = await getAllIssues();

  return {
    total: issues.length,

    submitted: issues.filter(
      (issue) => issue.status === "submitted",
    ).length,

    underReview: issues.filter(
      (issue) => issue.status === "under-review",
    ).length,

    inProgress: issues.filter(
      (issue) => issue.status === "in-progress",
    ).length,

    resolved: issues.filter(
      (issue) => issue.status === "resolved",
    ).length,

    rejected: issues.filter(
      (issue) => issue.status === "rejected",
    ).length,
  };
}