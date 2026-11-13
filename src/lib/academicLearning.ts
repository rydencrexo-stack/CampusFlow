
import { supabase } from "./supabase";

const ASSIGNMENT_BUCKET = "academic-assignment-files";
const MAX_SUBMISSION_SIZE = 20 * 1024 * 1024;

const ALLOWED_SUBMISSION_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
];

export type AcademicAssignmentSubmission = {
  id: string;
  submitted_at: string;
  status: string;
  marks_obtained: number | null;
  feedback: string | null;
  faculty_feedback: string | null;
  submission_text: string | null;
  file_path: string | null;
  graded_at: string | null;
};

export type AcademicAssignment = {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  due_at: string | null;
  total_marks: number | null;
  max_marks: number | null;
  attachment_path: string | null;
  status: string;
  subject_id: string;
  academic_subjects?: {
    subject_name: string;
    subject_code: string;
  } | null;
  academic_assignment_submissions?: AcademicAssignmentSubmission[];
};

export type TimetableEntry = {
  id: string;
  weekday: number;
  starts_at: string;
  ends_at: string;
  room: string | null;
  session_type: string;
  academic_subjects?: {
    subject_name: string;
    subject_code: string;
  } | null;
};

export type ExamResource = {
  id: string;
  title: string;
  resource_type: string;
  exam_year: number | null;
  source_name: string;
  source_reference: string | null;
  file_path: string | null;
  description: string | null;
  academic_subjects?: {
    subject_name: string;
    subject_code: string;
  } | null;
};

export type AcademicQuestion = {
  id: string;
  question_text: string;
  question_type: "mcq" | "short" | "long";
  options: string[] | null;
  correct_answer: string | null;
  explanation: string | null;
  topic: string | null;
  difficulty: "easy" | "medium" | "hard";
  source_name: string;
  source_reference: string | null;
  marks: number | null;
  academic_subjects?: {
    subject_name: string;
    subject_code: string;
  } | null;
};

export type AttendanceRecord = {
  id: string;
  class_date: string;
  attendance_status: "present" | "absent" | "late" | "excused";
  remarks: string | null;
  subject_id: string;
  academic_subjects?: {
    subject_name: string;
    subject_code: string;
  } | null;
};

export type StudyTask = {
  id: string;
  title: string;
  description: string | null;
  planned_for: string | null;
  estimated_minutes: number | null;
  completed: boolean;
  subject_id: string | null;
};

function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function safeFileName(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
}

export async function getAssignments(): Promise<AcademicAssignment[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser();

  throwIfError(authError);

  if (!authData.user) {
    throw new Error("Please sign in again.");
  }

  const { data: assignmentRows, error: assignmentError } = await supabase
    .from("academic_assignments")
    .select(`
      id,
      title,
      description,
      instructions,
      due_at,
      total_marks,
      max_marks,
      attachment_path,
      status,
      subject_id,
      academic_subjects(subject_name,subject_code)
    `)
    .eq("status", "published")
    .order("due_at", { ascending: true });

  throwIfError(assignmentError);

  const assignments = (assignmentRows ?? []) as unknown as AcademicAssignment[];
  const assignmentIds = assignments.map((item) => item.id);

  if (!assignmentIds.length) return assignments;

  const { data: submissionRows, error: submissionError } = await supabase
    .from("academic_assignment_submissions")
    .select(`
      id,
      assignment_id,
      submitted_at,
      status,
      marks_obtained,
      feedback,
      faculty_feedback,
      submission_text,
      file_path,
      graded_at
    `)
    .eq("student_id", authData.user.id)
    .in("assignment_id", assignmentIds);

  throwIfError(submissionError);

  const submissions = submissionRows ?? [];

  return assignments.map((assignment) => ({
    ...assignment,
    academic_assignment_submissions: submissions
      .filter((submission) => submission.assignment_id === assignment.id)
      .map((submission) => ({
        id: submission.id,
        submitted_at: submission.submitted_at,
        status: submission.status,
        marks_obtained: submission.marks_obtained,
        feedback: submission.feedback,
        faculty_feedback: submission.faculty_feedback,
        submission_text: submission.submission_text,
        file_path: submission.file_path,
        graded_at: submission.graded_at,
      })),
  }));
}

export async function submitAssignment(
  assignmentId: string,
  answerText: string,
  file?: File | null,
): Promise<void> {
  const { data: authData, error: authError } = await supabase.auth.getUser();

  throwIfError(authError);

  if (!authData.user) {
    throw new Error("Please sign in again.");
  }

  if (!answerText.trim() && !file) {
    throw new Error("Write an answer or attach a file before submitting.");
  }

  if (file) {
    if (!ALLOWED_SUBMISSION_TYPES.includes(file.type)) {
      throw new Error("Upload a PDF, Word, PowerPoint or text file.");
    }

    if (file.size > MAX_SUBMISSION_SIZE) {
      throw new Error("The submission file must be 20 MB or smaller.");
    }
  }

  const studentId = authData.user.id;

  const { data: assignment, error: assignmentError } = await supabase
    .from("academic_assignments")
    .select("id,status,due_at")
    .eq("id", assignmentId)
    .eq("status", "published")
    .single();

  throwIfError(assignmentError);

  if (!assignment) {
    throw new Error("This assignment is no longer available.");
  }

  const { data: existing, error: existingError } = await supabase
    .from("academic_assignment_submissions")
    .select("id,file_path,marks_obtained,graded_at")
    .eq("assignment_id", assignmentId)
    .eq("student_id", studentId)
    .maybeSingle();

  throwIfError(existingError);

  if (existing && (existing.marks_obtained !== null || existing.graded_at)) {
    throw new Error("This submission has already been graded and can no longer be changed.");
  }

  const now = new Date();
  const isLate = assignment.due_at
    ? now.getTime() > new Date(assignment.due_at).getTime()
    : false;

  let uploadedPath: string | null = null;

  try {
    if (file) {
      const fileName = safeFileName(file.name);
      const uniqueName = `${Date.now()}-${fileName}`;

      uploadedPath =
        `submission/${assignmentId}/${studentId}/${uniqueName}`;

      const { error: uploadError } = await supabase.storage
        .from(ASSIGNMENT_BUCKET)
        .upload(uploadedPath, file, {
          contentType: file.type,
          upsert: false,
        });

      throwIfError(uploadError);
    }

    const submissionPayload = {
      assignment_id: assignmentId,
      student_id: studentId,
      submission_text: answerText.trim() || null,
      file_path: uploadedPath ?? existing?.file_path ?? null,
      submitted_at: now.toISOString(),
      status: isLate ? "late" : "submitted",
    };

    if (existing) {
      const { error: updateError } = await supabase
        .from("academic_assignment_submissions")
        .update(submissionPayload)
        .eq("id", existing.id)
        .eq("student_id", studentId);

      throwIfError(updateError);
    } else {
      const { error: insertError } = await supabase
        .from("academic_assignment_submissions")
        .insert(submissionPayload);

      throwIfError(insertError);
    }

    if (uploadedPath && existing?.file_path && existing.file_path !== uploadedPath) {
      await supabase.storage
        .from(ASSIGNMENT_BUCKET)
        .remove([existing.file_path]);
    }
  } catch (error) {
    if (uploadedPath) {
      await supabase.storage
        .from(ASSIGNMENT_BUCKET)
        .remove([uploadedPath]);
    }

    throw error;
  }
}

export async function downloadAssignmentFile(
  path: string,
  fallbackName?: string,
): Promise<void> {
  const { data, error } = await supabase.storage
    .from(ASSIGNMENT_BUCKET)
    .download(path);

  if (error || !data) {
    throw new Error(error?.message || "Unable to download this assignment file.");
  }

  const url = URL.createObjectURL(data);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fallbackName || path.split("/").pop() || "assignment-file";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function getTimetable(): Promise<TimetableEntry[]> {
  const { data, error } = await supabase
    .from("academic_timetable_entries")
    .select(`
      id,weekday,starts_at,ends_at,room,session_type,
      academic_subjects(subject_name,subject_code)
    `)
    .eq("status", "published")
    .order("weekday")
    .order("starts_at");

  throwIfError(error);
  return (data ?? []) as unknown as TimetableEntry[];
}

export async function getExamResources(): Promise<ExamResource[]> {
  const { data, error } = await supabase
    .from("academic_exam_resources")
    .select(`
      id,title,resource_type,exam_year,source_name,source_reference,
      file_path,description,
      academic_subjects(subject_name,subject_code)
    `)
    .eq("status", "published")
    .order("exam_year", { ascending: false });

  throwIfError(error);
  return (data ?? []) as unknown as ExamResource[];
}

export async function getQuestions(): Promise<AcademicQuestion[]> {
  const { data, error } = await supabase
    .from("academic_questions")
    .select(`
      id,question_text,question_type,options,correct_answer,explanation,
      topic,difficulty,source_name,source_reference,marks,
      academic_subjects(subject_name,subject_code)
    `)
    .eq("status", "published")
    .order("created_at", { ascending: false });

  throwIfError(error);
  return (data ?? []) as unknown as AcademicQuestion[];
}

export async function getAttendance(): Promise<AttendanceRecord[]> {
  const { data, error } = await supabase
    .from("academic_attendance")
    .select(`
      id,class_date,attendance_status,remarks,subject_id,
      academic_subjects(subject_name,subject_code)
    `)
    .order("class_date", { ascending: false });

  throwIfError(error);
  return (data ?? []) as unknown as AttendanceRecord[];
}

export async function getStudyTasks(): Promise<StudyTask[]> {
  const { data, error } = await supabase
    .from("academic_study_tasks")
    .select("id,title,description,planned_for,estimated_minutes,completed,subject_id")
    .order("planned_for", { ascending: true });

  throwIfError(error);
  return (data ?? []) as StudyTask[];
}

export async function createStudyTask(input: {
  title: string;
  description?: string;
  planned_for?: string;
  estimated_minutes?: number;
}): Promise<void> {
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error("Please sign in again.");
  }

  const { error } = await supabase
    .from("academic_study_tasks")
    .insert({
      student_id: data.user.id,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      planned_for: input.planned_for || null,
      estimated_minutes: input.estimated_minutes || null,
    });

  throwIfError(error);
}

export async function updateStudyTask(
  id: string,
  completed: boolean,
): Promise<void> {
  const { error } = await supabase
    .from("academic_study_tasks")
    .update({
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq("id", id);

  throwIfError(error);
}

export async function deleteStudyTask(id: string): Promise<void> {
  const { error } = await supabase
    .from("academic_study_tasks")
    .delete()
    .eq("id", id);

  throwIfError(error);
}

export async function downloadAcademicResource(path: string): Promise<void> {
  const { data, error } = await supabase.storage
    .from("academic-notes")
    .download(path);

  if (error || !data) {
    throw new Error(error?.message || "Unable to download this resource.");
  }

  const url = URL.createObjectURL(data);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = path.split("/").pop() || "academic-resource";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
