import { supabase } from "./supabase";

export type AcademicAssignment = {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  due_at: string | null;
  total_marks: number | null;
  status: string;
  subject_id: string;
  academic_subjects?: {
    subject_name: string;
    subject_code: string;
  } | null;
  academic_assignment_submissions?: {
    id: string;
    submitted_at: string;
    status: string;
    marks_obtained: number | null;
    faculty_feedback: string | null;
  }[];
};

export type TimetableEntry = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
  faculty_name: string | null;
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
  file_path: string | null;
  description: string | null;
  source_name: string;
  source_reference: string | null;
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

export async function getAssignments(): Promise<AcademicAssignment[]> {
  const { data, error } = await supabase
    .from("academic_assignments")
    .select(`
      id,title,description,instructions,due_at,total_marks,status,subject_id,
      academic_subjects(subject_name,subject_code),
      academic_assignment_submissions(
        id,submitted_at,status,marks_obtained,faculty_feedback
      )
    `)
    .eq("status", "published")
    .order("due_at", { ascending: true });

  throwIfError(error);
  return (data ?? []) as unknown as AcademicAssignment[];
}

export async function submitAssignment(
  assignmentId: string,
  answerText: string,
): Promise<void> {
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error("Please sign in again.");
  }

  const { error } = await supabase
    .from("academic_assignment_submissions")
    .upsert(
      {
        assignment_id: assignmentId,
        student_id: data.user.id,
        answer_text: answerText.trim(),
        submitted_at: new Date().toISOString(),
        status: "submitted",
      },
      { onConflict: "assignment_id,student_id" },
    );

  throwIfError(error);
}

export async function getTimetable(): Promise<TimetableEntry[]> {
  const { data, error } = await supabase
    .from("academic_timetable_entries")
    .select(`
      id,day_of_week,start_time,end_time,room,faculty_name,
      academic_subjects(subject_name,subject_code)
    `)
    .eq("status", "published")
    .order("day_of_week")
    .order("start_time");

  throwIfError(error);
  return (data ?? []) as unknown as TimetableEntry[];
}

export async function getExamResources(): Promise<ExamResource[]> {
  const { data, error } = await supabase
    .from("academic_exam_resources")
    .select(`
      id,title,resource_type,exam_year,file_path,description,
      academic_subjects(subject_name,subject_code)
    `)
    .eq("status", "published")
    .order("exam_year", { ascending: false });

  throwIfError(error);

  return (data ?? []).map((item) => ({
    ...item,
    source_name: "Source details not provided",
    source_reference: null,
  })) as unknown as ExamResource[];
}

export async function getQuestions(): Promise<AcademicQuestion[]> {
  const { data, error } = await supabase
    .from("academic_questions")
    .select(`
      id,question_text,question_type,options,correct_answer,explanation,
      difficulty,source_type,source_reference,
      academic_subjects(subject_name,subject_code)
    `)
    .eq("status", "published")
    .order("created_at", { ascending: false });

  throwIfError(error);

  return (data ?? []).map((item) => ({
    ...item,
    options: Array.isArray(item.options)
      ? item.options as string[]
      : null,
    topic: null,
    marks: null,
    source_name: item.source_type,
  })) as unknown as AcademicQuestion[];
}

export async function getAttendance(): Promise<AttendanceRecord[]> {
  const { data, error } = await supabase
    .from("academic_attendance")
    .select(`
      id,session_date,status,remarks,subject_id,
      academic_subjects(subject_name,subject_code)
    `)
    .order("session_date", { ascending: false });

  throwIfError(error);

  return (data ?? []).map((item) => ({
    ...item,
    class_date: item.session_date,
    attendance_status: item.status,
  })) as unknown as AttendanceRecord[];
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