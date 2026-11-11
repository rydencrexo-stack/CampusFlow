
import { supabase } from "./supabase";

export interface AcademicNote {
  id: string;
  title: string;
  description: string | null;
  file_path: string;
  original_file_name: string;
  mime_type: string;
  file_size_bytes: number;
  published_at: string | null;
  created_at: string;
  subject_id: string;
  academic_subjects: {
    subject_code: string;
    subject_name: string;
  } | null;
}

export class AcademicNotesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AcademicNotesError";
  }
}

async function requireUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new AcademicNotesError(
      "Please sign in to access your academic notes.",
    );
  }

  return data.user;
}

export async function getStudentAcademicNotes(): Promise<AcademicNote[]> {
  const user = await requireUser();

  // The active enrolment determines the student's cohort.
  const { data: enrolment, error: enrolmentError } = await supabase
    .from("academic_enrolments")
    .select("cohort_id")
    .eq("student_id", user.id)
    .eq("enrolment_status", "active")
    .maybeSingle();

  if (enrolmentError) {
    throw new AcademicNotesError(enrolmentError.message);
  }

  if (!enrolment) {
    return [];
  }

  // RLS independently enforces the student's cohort access.
  const { data, error } = await supabase
    .from("academic_notes")
    .select(`
      id,
      title,
      description,
      file_path,
      original_file_name,
      mime_type,
      file_size_bytes,
      published_at,
      created_at,
      subject_id,
      academic_subjects (
        subject_code,
        subject_name
      )
    `)
    .eq("cohort_id", enrolment.cohort_id)
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (error) {
    throw new AcademicNotesError(error.message);
  }

  return (data ?? []) as unknown as AcademicNote[];
}

export async function downloadAcademicNote(note: AcademicNote) {
  await requireUser();

  const { data, error } = await supabase.storage
    .from("academic-notes")
    .download(note.file_path);

  if (error || !data) {
    throw new AcademicNotesError(
      error?.message || "Unable to download this note.",
    );
  }

  const objectUrl = URL.createObjectURL(data);
  const anchor = document.createElement("a");

  anchor.href = objectUrl;
  anchor.download = note.original_file_name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(objectUrl);
}

export function formatNoteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
