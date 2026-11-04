import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const TEMPLATE_DOCUMENT_BUCKET = "student-documents";
const SIGNED_URL_TTL_SECONDS = 120;
const MAX_PAGE_SIZE = 100;
const LONG_BAN_DURATION = "876000h";
const PASSWORD_RESET_REDIRECT = "https://campusflow.vercet.in/reset-password";

const ALLOWED_ORIGINS = new Set([
  "http://localhost:5173",
  "https://campusflow.vercet.in",
  "https://campusflow-rouge-xi.vercel.app",
]);

const STUDENT_SELECT = [
  "id",
  "email",
  "username",
  "role",
  "first_name",
  "middle_name",
  "last_name",
  "phone",
  "academic_year",
  "course",
  "custom_course",
  "profile_photo_path",
  "college_id_file_path",
  "verification_status",
  "verification_reason",
  "account_status",
  "created_at",
  "updated_at",
  "last_seen",
  "revoked_at",
  "roll_number",
  "date_of_birth",
].join(", ");

type Profile = {
  id: string;
  role: string;
  is_primary_admin: boolean;
  account_status: string;
  verification_status: string;
  verification_reason: string | null;
  email: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string | null;
  academic_year: string | null;
  course: string | null;
  custom_course: string | null;
  profile_photo_path: string | null;
  college_id_file_path: string | null;
  created_at: string;
  revoked_at: string | null;
  [key: string]: unknown;
};

type Action =
  | "list"
  | "detail"
  | "approve"
  | "reject"
  | "send_password_reset"
  | "deactivate";

function readNamedKey(variableName: string): string {
  const raw = Deno.env.get(variableName);
  if (!raw) return "";

  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (typeof parsed.default === "string") return parsed.default;
  } catch {
    // Legacy key variables are plain strings.
  }

  return raw;
}

function getSecretKey(): string {
  return readNamedKey("SUPABASE_SECRET_KEYS") ||
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
    Deno.env.get("SUPABASE_SECRET_KEY") || "";
}

function getPublishableKey(): string {
  return readNamedKey("SUPABASE_PUBLISHABLE_KEYS") ||
    Deno.env.get("SUPABASE_ANON_KEY") ||
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
}

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  headers: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
      Pragma: "no-cache",
    },
  });
}

function errorResponse(
  status: number,
  message: string,
  headers: Record<string, string>,
): Response {
  return jsonResponse(status, { error: message }, headers);
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function getFullName(profile: Profile): string {
  return [profile.first_name, profile.middle_name, profile.last_name]
    .map((part) => typeof part === "string" ? part.trim() : "")
    .filter(Boolean)
    .join(" ");
}

function isCentralAdmin(profile: Profile): boolean {
  return profile.role === "admin" &&
    profile.is_primary_admin === true &&
    profile.account_status === "active";
}

function isVerificationAdmin(profile: Profile): boolean {
  return profile.role === "verification-admin" &&
    profile.account_status === "active";
}

function canReviewStudents(profile: Profile): boolean {
  return isCentralAdmin(profile) || isVerificationAdmin(profile);
}

function canManageAccounts(profile: Profile): boolean {
  return isCentralAdmin(profile);
}

async function signDocumentUrls(
  admin: SupabaseClient,
  student: Profile,
  includeCollegeId = true,
): Promise<Profile & {
  full_name: string;
  profile_photo_signed_url: string | null;
  college_id_signed_url: string | null;
}> {
  const makeUrl = async (path: string | null): Promise<string | null> => {
    if (!path || !path.startsWith(`${student.id}/`)) return null;

    const { data, error } = await admin.storage
      .from(TEMPLATE_DOCUMENT_BUCKET)
      .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

    if (error) {
      console.error("Student document signed URL failed:", {
        studentId: student.id,
        message: error.message,
      });
      return null;
    }

    return data.signedUrl;
  };

  const [profilePhotoUrl, collegeIdUrl] = await Promise.all([
    makeUrl(student.profile_photo_path),
    includeCollegeId ? makeUrl(student.college_id_file_path) : Promise.resolve(null),
  ]);

  return {
    ...student,
    full_name: getFullName(student),
    profile_photo_signed_url: profilePhotoUrl,
    college_id_signed_url: collegeIdUrl,
  };
}

async function writeAudit(
  admin: SupabaseClient,
  actorId: string,
  action: string,
  targetId: string,
  reason: string | null,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  const { error } = await admin.from("admin_audit_logs").insert({
    actor_id: actorId,
    action,
    target_type: "student",
    target_id: targetId,
    reason,
    metadata,
  });

  if (error) throw new Error(`Audit log insert failed: ${error.message}`);
}

async function setStudentAuthBan(
  admin: SupabaseClient,
  studentId: string,
  duration: string,
): Promise<void> {
  const { error } = await admin.auth.admin.updateUserById(studentId, {
    ban_duration: duration,
  });

  if (error) throw new Error(`Unable to update student sign-in access: ${error.message}`);
}

async function revokeStudentSessions(
  admin: SupabaseClient,
  studentId: string,
): Promise<void> {
  const { error } = await admin.rpc("admin_revoke_user_sessions", {
    p_user_id: studentId,
  });

  if (error) {
    throw new Error(`Unable to revoke existing student sessions: ${error.message}`);
  }
}

async function rollbackProfile(
  admin: SupabaseClient,
  studentId: string,
  previous: Pick<Profile, "verification_status" | "verification_reason" | "account_status" | "revoked_at">,
): Promise<void> {
  const { error } = await admin.from("profiles").update({
    verification_status: previous.verification_status,
    verification_reason: previous.verification_reason,
    account_status: previous.account_status,
    revoked_at: previous.revoked_at,
    updated_at: new Date().toISOString(),
  }).eq("id", studentId);

  if (error) {
    console.error("Student profile rollback failed:", {
      studentId,
      message: error.message,
    });
  }
}

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);

  if (request.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return errorResponse(403, "This origin is not allowed.", headers);
    }
    return new Response("ok", { headers });
  }

  if (request.method !== "POST") {
    return errorResponse(405, "Use POST for student management actions.", headers);
  }

  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return errorResponse(403, "This origin is not allowed.", headers);
  }

  const secretKey = getSecretKey();
  const publishableKey = getPublishableKey();
  if (!SUPABASE_URL || !secretKey) {
    return errorResponse(500, "Student management service is not configured.", headers);
  }

  const authorization = request.headers.get("Authorization") ?? "";
  const bearer = authorization.match(/^Bearer\s+(.+)$/i);
  if (!bearer) {
    return errorResponse(401, "Sign in with an authorized administrator account.", headers);
  }

  const admin = createClient(SUPABASE_URL, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  try {
    const { data: authData, error: authError } = await admin.auth.getUser(bearer[1]);
    if (authError || !authData.user) {
      return errorResponse(401, "Your administrator session is invalid or expired.", headers);
    }

    const { data: actor, error: actorError } = await admin
      .from("profiles")
      .select("id, role, is_primary_admin, account_status")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (actorError || !actor) {
      console.error("Student management actor lookup failed:", actorError?.message);
      return errorResponse(403, "Your CampusFlow administrator profile could not be verified.", headers);
    }

    const actorProfile = actor as Profile;
    if (!canReviewStudents(actorProfile)) {
      return errorResponse(403, "You do not have permission to review student records.", headers);
    }

    let body: Record<string, unknown>;
    try {
      const parsedBody: unknown = await request.json();
      if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
        return errorResponse(400, "The request body must be a JSON object.", headers);
      }
      body = parsedBody as Record<string, unknown>;
    } catch {
      return errorResponse(400, "The request body must be valid JSON.", headers);
    }

    const action = body.action as Action;
    const studentId = body.studentId;

    if (![
      "list",
      "detail",
      "approve",
      "reject",
      "send_password_reset",
      "deactivate",
    ].includes(action)) {
      return errorResponse(400, "Unknown student management action.", headers);
    }

    if (action === "list") {
      const requestedOffset = Number(body.offset ?? 0);
      const offset = Number.isInteger(requestedOffset) && requestedOffset >= 0
        ? requestedOffset
        : 0;

      const { data, error, count } = await admin
        .from("profiles")
        .select(STUDENT_SELECT, { count: "exact" })
        .eq("role", "student")
        .order("created_at", { ascending: false })
        .range(offset, offset + MAX_PAGE_SIZE - 1);

      if (error) {
        console.error("Student directory query failed:", error.message);
        return errorResponse(500, "Unable to load the student directory.", headers);
      }

      const students = await Promise.all(
        // Directory cards need only the profile photograph. College ID
        // signed URLs are created only after an authorized admin opens a record.
        (data ?? []).map((row) => signDocumentUrls(admin, row as Profile, false)),
      );

      return jsonResponse(200, {
        students,
        total: count ?? 0,
        offset,
        pageSize: MAX_PAGE_SIZE,
      }, headers);
    }

    if (!isUuid(studentId)) {
      return errorResponse(400, "A valid student ID is required.", headers);
    }

    const { data: studentData, error: studentError } = await admin
      .from("profiles")
      .select(STUDENT_SELECT)
      .eq("id", studentId)
      .eq("role", "student")
      .maybeSingle();

    if (studentError || !studentData) {
      return errorResponse(404, "The requested student account was not found.", headers);
    }

    const student = studentData as Profile;

    if (action === "detail") {
      const detailed = await signDocumentUrls(admin, student);
      return jsonResponse(200, { student: detailed }, headers);
    }

    if (action === "approve") {
      const wasRejectedAndRestricted = student.verification_status === "rejected" &&
        student.account_status === "restricted";

      try {
        if (wasRejectedAndRestricted) {
          await setStudentAuthBan(admin, student.id, "none");
        }

        const nextAccountStatus = wasRejectedAndRestricted
          ? "active"
          : student.account_status;
        const nextRevokedAt = wasRejectedAndRestricted ? null : student.revoked_at;

        const { error: updateError } = await admin.from("profiles").update({
          verification_status: "verified",
          verification_reason: null,
          account_status: nextAccountStatus,
          revoked_at: nextRevokedAt,
          updated_at: new Date().toISOString(),
        }).eq("id", student.id);

        if (updateError) {
          if (wasRejectedAndRestricted) {
            await setStudentAuthBan(admin, student.id, LONG_BAN_DURATION);
          }
          throw new Error(`Student approval failed: ${updateError.message}`);
        }

        try {
          await writeAudit(admin, authData.user.id, "student.approved", student.id, null, {
            previousVerificationStatus: student.verification_status,
            previousAccountStatus: student.account_status,
          });
        } catch (auditError) {
          await rollbackProfile(admin, student.id, student);
          if (wasRejectedAndRestricted) {
            await setStudentAuthBan(admin, student.id, LONG_BAN_DURATION);
          }
          throw auditError;
        }
      } catch (error) {
        console.error("Student approval action failed:", error);
        return errorResponse(500, "Unable to approve this student. No successful approval was recorded.", headers);
      }

      return jsonResponse(200, { success: true, message: "Student verification approved." }, headers);
    }

    if (action === "reject") {
      if (!canManageAccounts(actorProfile) && !isVerificationAdmin(actorProfile)) {
        return errorResponse(403, "You cannot reject student verification.", headers);
      }

      const reason = typeof body.reason === "string" ? body.reason.trim() : "";
      if (reason.length < 5 || reason.length > 1000) {
        return errorResponse(400, "Enter a rejection reason between 5 and 1000 characters.", headers);
      }

      try {
        await setStudentAuthBan(admin, student.id, LONG_BAN_DURATION);
        await revokeStudentSessions(admin, student.id);

        const { error: updateError } = await admin.from("profiles").update({
          verification_status: "rejected",
          verification_reason: reason,
          account_status: "restricted",
          revoked_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }).eq("id", student.id);

        if (updateError) {
          await setStudentAuthBan(admin, student.id, student.account_status === "active" ? "none" : LONG_BAN_DURATION);
          throw new Error(`Student rejection failed: ${updateError.message}`);
        }

        try {
          await writeAudit(admin, authData.user.id, "student.rejected", student.id, reason, {
            previousVerificationStatus: student.verification_status,
            previousAccountStatus: student.account_status,
          });
        } catch (auditError) {
          await rollbackProfile(admin, student.id, student);
          await setStudentAuthBan(admin, student.id, student.account_status === "active" ? "none" : LONG_BAN_DURATION);
          throw auditError;
        }
      } catch (error) {
        console.error("Student rejection action failed:", error);
        return errorResponse(500, "Unable to reject this student. Please retry or review the audit logs.", headers);
      }

      return jsonResponse(200, {
        success: true,
        message: "Student verification rejected and account access restricted.",
      }, headers);
    }

    if (action === "send_password_reset") {
      if (!canManageAccounts(actorProfile)) {
        return errorResponse(403, "Only the Central Admin can initiate student password resets.", headers);
      }

      if (!student.email) {
        return errorResponse(422, "This student profile does not contain an email address.", headers);
      }

      if (!publishableKey) {
        return errorResponse(500, "Password reset email service is not configured.", headers);
      }

      const mailer = createClient(SUPABASE_URL, publishableKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      });

      // Record the authorized request before dispatching the recovery email.
      // If auditing is unavailable, do not perform the account action.
      try {
        await writeAudit(admin, authData.user.id, "student.password_reset_requested", student.id, null, {
          email: student.email,
          delivery: "pending",
        });
      } catch (auditError) {
        console.error("Password reset audit log failed:", auditError);
        return errorResponse(500, "The password reset request could not be audited, so no email was sent.", headers);
      }

      const { error: resetError } = await mailer.auth.resetPasswordForEmail(student.email, {
        redirectTo: PASSWORD_RESET_REDIRECT,
      });

      if (resetError) {
        console.error("Student password reset email failed:", resetError.message);
        try {
          await writeAudit(admin, authData.user.id, "student.password_reset_delivery_failed", student.id, null, {
            email: student.email,
            error: resetError.message,
          });
        } catch (auditError) {
          console.error("Password reset failure audit log failed:", auditError);
        }
        return errorResponse(502, "Unable to send the student's password reset email.", headers);
      }

      return jsonResponse(200, {
        success: true,
        message: "A password reset email has been sent to the student's registered email address.",
      }, headers);
    }

    if (action === "deactivate") {
      if (!canManageAccounts(actorProfile)) {
        return errorResponse(403, "Only the Central Admin can deactivate student accounts.", headers);
      }

      const reason = typeof body.reason === "string" ? body.reason.trim() : "";
      if (reason.length < 5 || reason.length > 1000) {
        return errorResponse(400, "Enter a deactivation reason between 5 and 1000 characters.", headers);
      }

      try {
        await setStudentAuthBan(admin, student.id, LONG_BAN_DURATION);
        await revokeStudentSessions(admin, student.id);

        const { error: updateError } = await admin.from("profiles").update({
          account_status: "inactive",
          revoked_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }).eq("id", student.id);

        if (updateError) {
          await setStudentAuthBan(admin, student.id, student.account_status === "active" ? "none" : LONG_BAN_DURATION);
          throw new Error(`Student deactivation failed: ${updateError.message}`);
        }

        try {
          await writeAudit(admin, authData.user.id, "student.deactivated", student.id, reason, {
            previousAccountStatus: student.account_status,
            verificationStatus: student.verification_status,
          });
        } catch (auditError) {
          await rollbackProfile(admin, student.id, student);
          await setStudentAuthBan(admin, student.id, student.account_status === "active" ? "none" : LONG_BAN_DURATION);
          throw auditError;
        }
      } catch (error) {
        console.error("Student deactivation action failed:", error);
        return errorResponse(500, "Unable to deactivate this student. Please retry or review the audit logs.", headers);
      }

      return jsonResponse(200, {
        success: true,
        message: "Student account deactivated. Historical records have been retained.",
      }, headers);
    }

    return errorResponse(400, "Unsupported student management action.", headers);
  } catch (error) {
    console.error("Student management function failed:", error);
    return errorResponse(500, "An unexpected student management error occurred.", headers);
  }
});
