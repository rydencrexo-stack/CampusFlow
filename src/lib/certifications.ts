
import { supabase } from "./supabase";

// =====================================================
// TYPES
// =====================================================

export type CertificationLearningStatus =
  | "In progress"
  | "Completed";

export type CertificateReviewStatus =
  | "Pending"
  | "Verified"
  | "Rejected";

export interface CertificationProgressRecord {
  id: string;
  student_id: string;
  course_id: string;
  course_title: string;
  provider: string;
  status: CertificationLearningStatus;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CertificationBookmarkRecord {
  id: string;
  student_id: string;
  course_id: string;
  saved_at: string;
}

export interface CertificateSubmissionRecord {
  id: string;
  student_id: string;
  course_id: string;
  course_title: string;
  provider: string;
  certificate_name: string;
  certificate_number: string | null;
  issue_date: string | null;
  file_path: string;
  status: CertificateReviewStatus;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  review_reason: string | null;
}

export interface StudentProfileSummary {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string | null;
  roll_number: string | null;
  course: string | null;
  custom_course: string | null;
  academic_year: string | null;
}

export interface AdminCertificationData {
  progress: CertificationProgressRecord[];
  submissions: CertificateSubmissionRecord[];
  students: StudentProfileSummary[];
}

export interface CertificationStudentData {
  progress: CertificationProgressRecord[];
  bookmarks: CertificationBookmarkRecord[];
  submissions: CertificateSubmissionRecord[];
}

export interface CertificationCourseDetails {
  courseId: string;
  courseTitle: string;
  provider: string;
}

export interface CertificateSubmissionInput
  extends CertificationCourseDetails {
  certificateName: string;
  certificateNumber?: string;
  issueDate?: string;
  file: File;
}

// =====================================================
// CONSTANTS
// =====================================================

const CERTIFICATE_BUCKET = "certificate-evidence";

const MAX_CERTIFICATE_SIZE = 10 * 1024 * 1024;

const ALLOWED_CERTIFICATE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

// =====================================================
// ERROR HANDLING
// =====================================================

export class CertificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CertificationError";
  }
}

function throwDatabaseError(
  error: { message: string } | null,
  fallback: string,
): void {
  if (error) {
    throw new CertificationError(
      error.message || fallback,
    );
  }
}

// =====================================================
// AUTHENTICATION
// =====================================================

async function requireAuthenticatedUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new CertificationError(
      "Please sign in with your CampusFlow account.",
    );
  }

  return data.user;
}

// =====================================================
// STUDENT DATA
// =====================================================

export async function getStudentCertificationProgress(): Promise<
  CertificationProgressRecord[]
> {
  const user = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("certification_progress")
    .select("*")
    .eq("student_id", user.id)
    .order("updated_at", { ascending: false });

  throwDatabaseError(
    error,
    "Unable to load your certification progress.",
  );

  return (data ?? []) as CertificationProgressRecord[];
}

export async function getStudentCertificationBookmarks(): Promise<
  CertificationBookmarkRecord[]
> {
  const user = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("certification_bookmarks")
    .select("*")
    .eq("student_id", user.id)
    .order("saved_at", { ascending: false });

  throwDatabaseError(
    error,
    "Unable to load your saved courses.",
  );

  return (data ?? []) as CertificationBookmarkRecord[];
}

export async function getStudentCertificateSubmissions(): Promise<
  CertificateSubmissionRecord[]
> {
  const user = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("certificate_submissions")
    .select("*")
    .eq("student_id", user.id)
    .order("submitted_at", { ascending: false });

  throwDatabaseError(
    error,
    "Unable to load your certificate submissions.",
  );

  return (data ?? []) as CertificateSubmissionRecord[];
}

export async function getStudentCertificationData(): Promise<
  CertificationStudentData
> {
  const [progress, bookmarks, submissions] =
    await Promise.all([
      getStudentCertificationProgress(),
      getStudentCertificationBookmarks(),
      getStudentCertificateSubmissions(),
    ]);

  return {
    progress,
    bookmarks,
    submissions,
  };
}

// =====================================================
// LEARNING PROGRESS
// =====================================================

export async function updateCertificationProgress(
  course: CertificationCourseDetails,
  status: CertificationLearningStatus,
): Promise<CertificationProgressRecord> {
  const user = await requireAuthenticatedUser();

  if (
    !course.courseId.trim() ||
    !course.courseTitle.trim() ||
    !course.provider.trim()
  ) {
    throw new CertificationError(
      "Course information is incomplete.",
    );
  }

  // Check whether the student already has a record.
  const { data: existing, error: lookupError } =
    await supabase
      .from("certification_progress")
      .select("id")
      .eq("student_id", user.id)
      .eq("course_id", course.courseId)
      .maybeSingle();

  throwDatabaseError(
    lookupError,
    "Unable to check your learning progress.",
  );

  if (existing) {
    // Only the status column is updated.
    // The database trigger manages timestamps.
    const { data, error } = await supabase
      .from("certification_progress")
      .update({ status })
      .eq("id", existing.id)
      .select("*")
      .single();

    throwDatabaseError(
      error,
      "Unable to update your learning progress.",
    );

    return data as CertificationProgressRecord;
  }

  // Create a new progress record.
  const { data, error } = await supabase
    .from("certification_progress")
    .insert({
      student_id: user.id,
      course_id: course.courseId,
      course_title: course.courseTitle.trim(),
      provider: course.provider.trim(),
      status,
    })
    .select("*")
    .single();

  if (error?.code === "23505") {
    // Handle concurrent duplicate creation.
    const {
      data: duplicate,
      error: duplicateError,
    } = await supabase
      .from("certification_progress")
      .select("id")
      .eq("student_id", user.id)
      .eq("course_id", course.courseId)
      .maybeSingle();

    throwDatabaseError(
      duplicateError,
      "Unable to retrieve your learning record.",
    );

    // Explicit null check for TypeScript safety.
    if (!duplicate) {
      throw new CertificationError(
        "Unable to retrieve your existing learning record.",
      );
    }

    const {
      data: updated,
      error: updateError,
    } = await supabase
      .from("certification_progress")
      .update({ status })
      .eq("id", duplicate.id)
      .select("*")
      .single();

    throwDatabaseError(
      updateError,
      "Unable to update your learning record.",
    );

    return updated as CertificationProgressRecord;
  }

  throwDatabaseError(
    error,
    "Unable to create your learning record.",
  );

  return data as CertificationProgressRecord;
}

// =====================================================
// BOOKMARK MANAGEMENT
// =====================================================

export async function addCertificationBookmark(
  courseId: string,
): Promise<CertificationBookmarkRecord> {
  const user = await requireAuthenticatedUser();

  if (!courseId.trim()) {
    throw new CertificationError("Invalid course.");
  }

  const { data: existing, error: lookupError } =
    await supabase
      .from("certification_bookmarks")
      .select("*")
      .eq("student_id", user.id)
      .eq("course_id", courseId)
      .maybeSingle();

  throwDatabaseError(
    lookupError,
    "Unable to check your saved courses.",
  );

  if (existing) {
    return existing as CertificationBookmarkRecord;
  }

  const { data, error } = await supabase
    .from("certification_bookmarks")
    .insert({
      student_id: user.id,
      course_id: courseId,
    })
    .select("*")
    .single();

  if (error?.code === "23505") {
    const {
      data: duplicate,
      error: duplicateError,
    } = await supabase
      .from("certification_bookmarks")
      .select("*")
      .eq("student_id", user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    throwDatabaseError(
      duplicateError,
      "Unable to retrieve your saved course.",
    );

    if (!duplicate) {
      throw new CertificationError(
        "Unable to retrieve your saved course.",
      );
    }

    return duplicate as CertificationBookmarkRecord;
  }

  throwDatabaseError(
    error,
    "Unable to save this course.",
  );

  return data as CertificationBookmarkRecord;
}

export async function removeCertificationBookmark(
  courseId: string,
): Promise<void> {
  const user = await requireAuthenticatedUser();

  const { error } = await supabase
    .from("certification_bookmarks")
    .delete()
    .eq("student_id", user.id)
    .eq("course_id", courseId);

  throwDatabaseError(
    error,
    "Unable to remove this saved course.",
  );
}

// =====================================================
// CERTIFICATE FILE VALIDATION
// =====================================================

function getFileExtension(file: File): string {
  switch (file.type) {
    case "application/pdf":
      return "pdf";

    case "image/jpeg":
      return "jpg";

    case "image/png":
      return "png";

    case "image/webp":
      return "webp";

    default:
      throw new CertificationError(
        "Only PDF, JPEG, PNG and WebP files are supported.",
      );
  }
}

// =====================================================
// CERTIFICATE SUBMISSION
// =====================================================

export async function submitCertificateEvidence(
  input: CertificateSubmissionInput,
): Promise<CertificateSubmissionRecord> {
  const user = await requireAuthenticatedUser();

  if (
    !input.courseId.trim() ||
    !input.courseTitle.trim() ||
    !input.provider.trim()
  ) {
    throw new CertificationError(
      "Course information is incomplete.",
    );
  }

  if (!input.certificateName.trim()) {
    throw new CertificationError(
      "Please enter the certificate name.",
    );
  }

  if (
    input.file.size <= 0 ||
    input.file.size > MAX_CERTIFICATE_SIZE
  ) {
    throw new CertificationError(
      "Certificate file must be between 1 byte and 10 MB.",
    );
  }

  if (
    !ALLOWED_CERTIFICATE_TYPES.includes(input.file.type)
  ) {
    throw new CertificationError(
      "Upload a PDF, JPEG, PNG or WebP certificate file.",
    );
  }

  if (
    input.issueDate &&
    !/^\d{4}-\d{2}-\d{2}$/.test(input.issueDate)
  ) {
    throw new CertificationError(
      "Please enter a valid certificate issue date.",
    );
  }

  // A certificate can only be submitted for a course
  // that has a student-reported Completed record.
  const progress = await getStudentCertificationProgress();

  const completedCourse = progress.some(
    (item) =>
      item.course_id === input.courseId &&
      item.status === "Completed",
  );

  if (!completedCourse) {
    throw new CertificationError(
      "Mark this course as completed before submitting certificate evidence.",
    );
  }

  const extension = getFileExtension(input.file);

  // Required Storage path:
  // <student UUID>/<unique file name>
  const filePath =
    `${user.id}/${crypto.randomUUID()}.${extension}`;

  // Upload to the private certificate evidence bucket.
  const { error: uploadError } = await supabase.storage
    .from(CERTIFICATE_BUCKET)
    .upload(filePath, input.file, {
      contentType: input.file.type,
      upsert: false,
    });

  throwDatabaseError(
    uploadError,
    "Unable to upload your certificate evidence.",
  );

  // Create the submission after successful file upload.
  const { data, error } = await supabase
    .from("certificate_submissions")
    .insert({
      student_id: user.id,
      course_id: input.courseId,
      course_title: input.courseTitle.trim(),
      provider: input.provider.trim(),
      certificate_name: input.certificateName.trim(),
      certificate_number:
        input.certificateNumber?.trim() || null,
      issue_date: input.issueDate || null,
      file_path: filePath,
      status: "Pending",
      reviewed_at: null,
      reviewed_by: null,
      review_reason: null,
    })
    .select("*")
    .single();

  throwDatabaseError(
    error,
    "Your file uploaded, but the certificate submission could not be saved. Contact CampusFlow administration.",
  );

  return data as CertificateSubmissionRecord;
}

// =====================================================
// PRIVATE CERTIFICATE FILE ACCESS
// =====================================================

export async function getCertificateEvidenceUrl(
  filePath: string,
): Promise<string> {
  await requireAuthenticatedUser();

  const { data, error } = await supabase.storage
    .from(CERTIFICATE_BUCKET)
    .createSignedUrl(filePath, 60);

  throwDatabaseError(
    error,
    "Unable to open this certificate file.",
  );

  if (!data?.signedUrl) {
    throw new CertificationError(
      "A certificate preview link could not be created.",
    );
  }

  return data.signedUrl;
}

// =====================================================
// ADMIN CERTIFICATION MANAGEMENT
// =====================================================

export async function getAdminCertificationData(): Promise<
  AdminCertificationData
> {
  await requireAuthenticatedUser();

  // Central Admin access is enforced by database RLS.
  const [progressResult, submissionsResult] =
    await Promise.all([
      supabase
        .from("certification_progress")
        .select("*")
        .order("updated_at", { ascending: false }),

      supabase
        .from("certificate_submissions")
        .select("*")
        .order("submitted_at", { ascending: false }),
    ]);

  throwDatabaseError(
    progressResult.error,
    "Unable to load student certification progress.",
  );

  throwDatabaseError(
    submissionsResult.error,
    "Unable to load certificate submissions.",
  );

  const progress =
    (progressResult.data ??
      []) as CertificationProgressRecord[];

  const submissions =
    (submissionsResult.data ??
      []) as CertificateSubmissionRecord[];

  const studentIds = [
    ...new Set([
      ...progress.map((record) => record.student_id),
      ...submissions.map((record) => record.student_id),
    ]),
  ];

  let students: StudentProfileSummary[] = [];

  if (studentIds.length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select(
        [
          "id",
          "first_name",
          "middle_name",
          "last_name",
          "email",
          "roll_number",
          "course",
          "custom_course",
          "academic_year",
        ].join(","),
      )
      .in("id", studentIds);

    throwDatabaseError(
      error,
      "Unable to load student profile details.",
    );

    // Explicit unknown conversion handles the Supabase
    // generated-type mismatch for the selected profile fields.
    students = (data ?? []) as unknown as StudentProfileSummary[];
  }

  return {
    progress,
    submissions,
    students,
  };
}

// =====================================================
// ADMIN CERTIFICATE REVIEW
// =====================================================

export async function reviewCertificateSubmission(
  submissionId: string,
  status: "Verified" | "Rejected",
  reason?: string,
): Promise<CertificateSubmissionRecord> {
  await requireAuthenticatedUser();

  if (!submissionId.trim()) {
    throw new CertificationError(
      "Invalid certificate submission.",
    );
  }

  if (
    status === "Rejected" &&
    !reason?.trim()
  ) {
    throw new CertificationError(
      "A rejection reason is required.",
    );
  }

  const { data, error } = await supabase
    .from("certificate_submissions")
    .update({
      status,
      review_reason:
        status === "Rejected"
          ? reason!.trim()
          : null,
    })
    .eq("id", submissionId)
    .select("*")
    .single();

  throwDatabaseError(
    error,
    "Unable to review this certificate. Check your Central Admin permissions.",
  );

  return data as CertificateSubmissionRecord;
}
