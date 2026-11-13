
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Upload,
  Users,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type FacultyScope = {
  id: string;
  subject_id: string;
  cohort_id: string;
  subject_name: string;
  subject_code: string;
  cohort_code: string;
  division: string | null;
};

type Assignment = {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  due_at: string | null;
  total_marks: number | null;
  max_marks: number | null;
  status: "draft" | "published" | "archived";
  subject_id: string;
  cohort_id: string;
  attachment_path: string | null;
  created_at: string;
  subject_name: string;
  subject_code: string;
  cohort_code: string;
  submission_count: number;
};

type Submission = {
  id: string;
  assignment_id: string;
  student_id: string;
  submission_text: string | null;
  file_path: string | null;
  submitted_at: string;
  status: string;
  marks_obtained: number | null;
  feedback: string | null;
  faculty_feedback: string | null;
  graded_by: string | null;
  graded_at: string | null;
};

const BUCKET = "academic-assignment-files";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
];

const inputClass =
  "w-full rounded-xl border border-[#E6D9CC] bg-white px-3 py-3 text-sm text-[#35251E] outline-none transition focus:border-[#A47758] focus:ring-2 focus:ring-[#A47758]/15 dark:border-[#493A30] dark:bg-[#191613] dark:text-[#F5EDE4]";

const panelClass =
  "rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] dark:border-[#3B3029] dark:bg-[#211D19]";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatDate(value: string | null): string {
  if (!value) return "No deadline";
  return new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function safeFileName(name: string): string {
  return name
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(-120);
}

export default function FacultyAssignments() {
  const [scopes, setScopes] = useState<FacultyScope[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedAssignment, setSelectedAssignment] =
    useState<Assignment | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const [filter, setFilter] = useState("all");
  const [selectedScope, setSelectedScope] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [totalMarks, setTotalMarks] = useState("100");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [publishNow, setPublishNow] = useState(false);

  const [gradingId, setGradingId] = useState("");
  const [gradeMarks, setGradeMarks] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState("");

  const activeScope = useMemo(
    () => scopes.find((scope) => scope.id === selectedScope) ?? null,
    [scopes, selectedScope],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please sign in again.");

      const facultyId = authData.user.id;

      const { data: facultyRows, error: facultyError } = await supabase
        .from("academic_faculty_assignments")
        .select(
          "id,subject_id,cohort_id,can_manage_assignments,is_active",
        )
        .eq("faculty_id", facultyId)
        .eq("is_active", true)
        .eq("can_manage_assignments", true);

      if (facultyError) throw facultyError;

      const validRows = facultyRows ?? [];
      const subjectIds = [...new Set(validRows.map((row) => row.subject_id))];
      const cohortIds = [...new Set(validRows.map((row) => row.cohort_id))];

      let subjectRows: any[] = [];
      let cohortRows: any[] = [];

      if (subjectIds.length) {
        const { data, error: subjectError } = await supabase
          .from("academic_subjects")
          .select("id,subject_name,subject_code")
          .in("id", subjectIds);

        if (subjectError) throw subjectError;
        subjectRows = data ?? [];
      }

      if (cohortIds.length) {
        const { data, error: cohortError } = await supabase
          .from("academic_cohorts")
          .select("id,cohort_code,division")
          .in("id", cohortIds);

        if (cohortError) throw cohortError;
        cohortRows = data ?? [];
      }

      const subjectMap = new Map(subjectRows.map((item) => [item.id, item]));
      const cohortMap = new Map(cohortRows.map((item) => [item.id, item]));

      const mappedScopes: FacultyScope[] = validRows.flatMap((row) => {
        const subject = subjectMap.get(row.subject_id);
        const cohort = cohortMap.get(row.cohort_id);

        if (!subject || !cohort) return [];

        return [{
          id: row.id,
          subject_id: row.subject_id,
          cohort_id: row.cohort_id,
          subject_name: subject.subject_name,
          subject_code: subject.subject_code,
          cohort_code: cohort.cohort_code,
          division: cohort.division ?? null,
        }];
      });

      setScopes(mappedScopes);

      if (!selectedScope && mappedScopes.length) {
        setSelectedScope(mappedScopes[0].id);
      }

      const { data: assignmentRows, error: assignmentError } =
        await supabase
          .from("academic_assignments")
          .select(
            "id,title,description,instructions,due_at,total_marks,max_marks,status,subject_id,cohort_id,attachment_path,created_at",
          )
          .order("created_at", { ascending: false });

      if (assignmentError) throw assignmentError;

      const subjectById = new Map(subjectRows.map((item) => [item.id, item]));
      const cohortById = new Map(cohortRows.map((item) => [item.id, item]));

      const mappedAssignments: Assignment[] = (assignmentRows ?? []).map(
        (item: any) => ({
          ...item,
          subject_name:
            subjectById.get(item.subject_id)?.subject_name ?? "Subject",
          subject_code:
            subjectById.get(item.subject_id)?.subject_code ?? "",
          cohort_code:
            cohortById.get(item.cohort_id)?.cohort_code ?? "Cohort",
          submission_count: 0,
        }),
      );

      const assignmentIds = mappedAssignments.map((item) => item.id);
      let submissionRows: Submission[] = [];

      if (assignmentIds.length) {
        const { data, error: submissionError } = await supabase
          .from("academic_assignment_submissions")
          .select(
            "id,assignment_id,student_id,submission_text,file_path,submitted_at,status,marks_obtained,feedback,faculty_feedback,graded_by,graded_at",
          )
          .in("assignment_id", assignmentIds)
          .order("submitted_at", { ascending: false });

        if (submissionError) throw submissionError;
        submissionRows = (data ?? []) as Submission[];
      }

      const counts = new Map<string, number>();
      for (const submission of submissionRows) {
        counts.set(
          submission.assignment_id,
          (counts.get(submission.assignment_id) ?? 0) + 1,
        );
      }

      setAssignments(
        mappedAssignments.map((item) => ({
          ...item,
          submission_count: counts.get(item.id) ?? 0,
        })),
      );
      setSubmissions(submissionRows);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, [selectedScope]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const visibleAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      if (activeScope) {
        if (
          assignment.subject_id !== activeScope.subject_id ||
          assignment.cohort_id !== activeScope.cohort_id
        ) return false;
      }

      if (filter !== "all" && assignment.status !== filter) return false;
      return true;
    });
  }, [assignments, activeScope, filter]);

  const selectedSubmissions = useMemo(() => {
    if (!selectedAssignment) return [];
    return submissions.filter(
      (submission) => submission.assignment_id === selectedAssignment.id,
    );
  }, [submissions, selectedAssignment]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setInstructions("");
    setDueAt("");
    setTotalMarks("100");
    setAttachment(null);
    setPublishNow(false);
  }

  async function createAssignment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!activeScope) {
      setError("You do not have an active assignment-management scope.");
      return;
    }

    const marks = Number(totalMarks);
    if (!Number.isFinite(marks) || marks <= 0) {
      setError("Enter a valid maximum marks value.");
      return;
    }

    if (attachment) {
      if (!ALLOWED_TYPES.includes(attachment.type)) {
        setError("Upload a PDF, Word, PowerPoint or text file.");
        return;
      }
      if (attachment.size > MAX_FILE_SIZE) {
        setError("The attachment must be 20 MB or smaller.");
        return;
      }
    }

    setSaving(true);

    let createdId = "";
    let uploadedPath = "";

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please sign in again.");

      const scope = activeScope;

      const { data: cohort, error: cohortError } = await supabase
        .from("academic_cohorts")
        .select("program_id,semester_id")
        .eq("id", scope.cohort_id)
        .single();

      if (cohortError) throw cohortError;

      const insertPayload = {
        program_id: cohort.program_id,
        semester_id: cohort.semester_id,
        cohort_id: scope.cohort_id,
        subject_id: scope.subject_id,
        title: title.trim(),
        description: description.trim() || null,
        instructions: instructions.trim() || null,
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
        total_marks: marks,
        max_marks: marks,
        status: "draft",
        created_by: authData.user.id,
      };

      const { data: created, error: createError } = await supabase
        .from("academic_assignments")
        .insert(insertPayload)
        .select("id")
        .single();

      if (createError) throw createError;
      createdId = created.id;

      if (attachment) {
        const fileName = safeFileName(attachment.name);
        uploadedPath = `assignment/${createdId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(uploadedPath, attachment, {
            contentType: attachment.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { error: pathError } = await supabase
          .from("academic_assignments")
          .update({ attachment_path: uploadedPath })
          .eq("id", createdId);

        if (pathError) throw pathError;
      }

      if (publishNow) {
        const { error: publishError } = await supabase
          .from("academic_assignments")
          .update({
            status: "published",
            published_at: new Date().toISOString(),
          })
          .eq("id", createdId);

        if (publishError) throw publishError;
      }

      setNotice(
        publishNow
          ? "Assignment created and published."
          : "Assignment saved as a draft.",
      );
      setShowCreate(false);
      resetForm();
      await loadData();
    } catch (err) {
      if (uploadedPath) {
        await supabase.storage.from(BUCKET).remove([uploadedPath]);
      }

      setError(
        createdId
          ? `${messageOf(err)} The assignment draft may have been created; check the list before trying again.`
          : messageOf(err),
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateAssignmentStatus(
    assignment: Assignment,
    status: "published" | "archived",
  ) {
    setError("");
    setNotice("");
    setSaving(true);

    try {
      const update: Record<string, unknown> = { status };

      if (status === "published") {
        update.published_at = new Date().toISOString();
      }

      const { error: updateError } = await supabase
        .from("academic_assignments")
        .update(update)
        .eq("id", assignment.id);

      if (updateError) throw updateError;

      setNotice(
        status === "published"
          ? "Assignment published."
          : "Assignment archived.",
      );
      await loadData();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteDraft(assignment: Assignment) {
    if (!window.confirm("Delete this draft assignment?")) return;

    setError("");
    setNotice("");
    setSaving(true);

    try {
      const { error: deleteError } = await supabase
        .from("academic_assignments")
        .delete()
        .eq("id", assignment.id)
        .eq("status", "draft");

      if (deleteError) throw deleteError;

      setNotice("Draft assignment deleted.");
      await loadData();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  async function downloadFile(path: string, fallbackName: string) {
    setError("");

    try {
      const { data, error: downloadError } = await supabase.storage
        .from(BUCKET)
        .download(path);

      if (downloadError || !data) {
        throw downloadError ?? new Error("Unable to download file.");
      }

      const url = URL.createObjectURL(data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fallbackName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(messageOf(err));
    }
  }

  async function saveGrade(submission: Submission) {
    setError("");
    setNotice("");

    const marks = Number(gradeMarks);
    const maxMarks =
      selectedAssignment?.total_marks ??
      selectedAssignment?.max_marks ??
      null;

    if (!Number.isFinite(marks) || marks < 0) {
      setError("Enter a valid marks value.");
      return;
    }

    if (maxMarks !== null && marks > maxMarks) {
      setError(`Marks cannot exceed ${maxMarks}.`);
      return;
    }

    setSaving(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please sign in again.");

      const { error: gradeError } = await supabase
        .from("academic_assignment_submissions")
        .update({
          marks_obtained: marks,
          feedback: gradeFeedback.trim() || null,
          faculty_feedback: gradeFeedback.trim() || null,
          graded_by: authData.user.id,
          graded_at: new Date().toISOString(),
          status: "reviewed",
        })
        .eq("id", submission.id);

      if (gradeError) throw gradeError;

      setNotice("Submission graded successfully.");
      setGradingId("");
      setGradeMarks("");
      setGradeFeedback("");
      await loadData();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  function openGrading(submission: Submission) {
    setGradingId(submission.id);
    setGradeMarks(
      submission.marks_obtained === null
        ? ""
        : String(submission.marks_obtained),
    );
    setGradeFeedback(
      submission.faculty_feedback ?? submission.feedback ?? "",
    );
  }

  const stats = useMemo(() => ({
    total: visibleAssignments.length,
    published: visibleAssignments.filter((a) => a.status === "published").length,
    drafts: visibleAssignments.filter((a) => a.status === "draft").length,
    submissions: visibleAssignments.reduce(
      (sum, item) => sum + item.submission_count,
      0,
    ),
  }), [visibleAssignments]);

  return (
    <main className="min-h-screen bg-[#F5EFE7] px-4 py-7 text-[#35251E] dark:bg-[#151311] dark:text-[#F5EDE4] sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <Link
          to="/faculty"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#94684C] hover:text-[#68442F]"
        >
          <ArrowLeft size={16} />
          Faculty workspace
        </Link>

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
              CAMPUSFLOW · FACULTY PORTAL
            </p>
            <h1 className="mt-2 text-3xl font-bold">Assignments</h1>
            <p className="mt-2 text-sm text-[#927E6D] dark:text-[#B2A092]">
              Create coursework, publish deadlines and review student work.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void loadData()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DCCBBB] px-4 py-2.5 text-sm font-semibold hover:bg-[#F0E5D9] dark:border-[#493A30] dark:hover:bg-[#30251D]"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
            <button
              onClick={() => {
                setError("");
                setShowCreate(true);
              }}
              disabled={!scopes.length}
              className="inline-flex items-center gap-2 rounded-xl bg-[#754B35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5D3928] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Create assignment
            </button>
          </div>
        </header>

        {error && (
          <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-xl border border-[#C8D8C2] bg-[#F0F6ED] p-4 text-sm text-[#385B32] dark:border-[#40543A] dark:bg-[#202B1D] dark:text-[#C7E1BD]">
            {notice}
          </div>
        )}

        {loading ? (
          <div className={`${panelClass} flex items-center justify-center gap-3 p-12 text-sm`}>
            <Loader2 className="animate-spin" size={20} />
            Loading faculty assignments...
          </div>
        ) : scopes.length === 0 ? (
          <section className={`${panelClass} p-8`}>
            <Users size={28} className="text-[#A47758]" />
            <h2 className="mt-4 text-lg font-bold">No assignment scope found</h2>
            <p className="mt-2 max-w-xl text-sm text-[#927E6D] dark:text-[#B2A092]">
              Your account does not currently have an active subject and cohort
              assignment with assignment-management permission. Ask Central
              Admin to review your faculty assignment.
            </p>
          </section>
        ) : (
          <>
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Assignments", stats.total],
                ["Published", stats.published],
                ["Drafts", stats.drafts],
                ["Submissions", stats.submissions],
              ].map(([label, value]) => (
                <div key={label} className={`${panelClass} p-5`}>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#927E6D] dark:text-[#B2A092]">
                    {label}
                  </p>
                  <p className="mt-2 text-3xl font-bold">{value}</p>
                </div>
              ))}
            </section>

            <section className={`${panelClass} p-5`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-bold">Teaching scope</h2>
                  <p className="mt-1 text-xs text-[#927E6D] dark:text-[#B2A092]">
                    Only your assigned subjects and cohorts are available.
                  </p>
                </div>
                <select
                  value={selectedScope}
                  onChange={(event) => setSelectedScope(event.target.value)}
                  className={`${inputClass} sm:max-w-sm`}
                >
                  {scopes.map((scope) => (
                    <option key={scope.id} value={scope.id}>
                      {scope.subject_code} · {scope.subject_name} — {scope.cohort_code}
                      {scope.division ? ` (${scope.division})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Assignment library</h2>
                <div className="flex flex-wrap gap-2">
                  {["all", "published", "draft", "archived"].map((value) => (
                    <button
                      key={value}
                      onClick={() => setFilter(value)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold capitalize ${
                        filter === value
                          ? "bg-[#754B35] text-white"
                          : "border border-[#DCCBBB] text-[#765A48] hover:bg-[#F0E5D9] dark:border-[#493A30] dark:text-[#D5B99F] dark:hover:bg-[#30251D]"
                      }`}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>

              {visibleAssignments.length === 0 ? (
                <div className={`${panelClass} p-8 text-center`}>
                  <ClipboardListIcon />
                  <h3 className="mt-3 font-bold">No assignments here yet</h3>
                  <p className="mt-1 text-sm text-[#927E6D] dark:text-[#B2A092]">
                    Create an assignment for this subject and cohort to get started.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {visibleAssignments.map((assignment) => (
                    <article key={assignment.id} className={`${panelClass} p-5`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-[#F0E2D3] px-3 py-1 text-xs font-bold capitalize text-[#80563D] dark:bg-[#3B2D23] dark:text-[#E5B28E]">
                          {assignment.status}
                        </span>
                        <span className="text-xs text-[#927E6D] dark:text-[#B2A092]">
                          {assignment.subject_code} · {assignment.cohort_code}
                        </span>
                      </div>

                      <h3 className="mt-4 text-lg font-bold">{assignment.title}</h3>
                      {assignment.description && (
                        <p className="mt-2 line-clamp-3 text-sm text-[#927E6D] dark:text-[#B2A092]">
                          {assignment.description}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#765A48] dark:text-[#D5B99F]">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={14} />
                          {formatDate(assignment.due_at)}
                        </span>
                        <span>
                          Maximum: {assignment.total_marks ?? assignment.max_marks ?? "—"} marks
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users size={14} />
                          {assignment.submission_count} submissions
                        </span>
                      </div>

                      {assignment.attachment_path && (
                        <button
                          onClick={() =>
                            void downloadFile(
                              assignment.attachment_path!,
                              assignment.attachment_path!.split("/").pop() || "assignment-file",
                            )
                          }
                          className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#94684C] hover:underline"
                        >
                          <Download size={14} />
                          Download attachment
                        </button>
                      )}

                      <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E6D9CC] pt-4 dark:border-[#3B3029]">
                        <button
                          onClick={() => setSelectedAssignment(assignment)}
                          className="rounded-lg bg-[#754B35] px-3 py-2 text-xs font-semibold text-white hover:bg-[#5D3928]"
                        >
                          View submissions
                        </button>

                        {assignment.status === "draft" && (
                          <>
                            <button
                              disabled={saving}
                              onClick={() => void updateAssignmentStatus(assignment, "published")}
                              className="rounded-lg border border-[#B9C9B0] px-3 py-2 text-xs font-semibold text-[#47643E] hover:bg-[#EEF5EA] disabled:opacity-50 dark:border-[#40543A] dark:text-[#C7E1BD]"
                            >
                              Publish
                            </button>
                            <button
                              disabled={saving}
                              onClick={() => void deleteDraft(assignment)}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
                            >
                              Delete draft
                            </button>
                          </>
                        )}

                        {assignment.status === "published" && (
                          <button
                            disabled={saving}
                            onClick={() => void updateAssignmentStatus(assignment, "archived")}
                            className="rounded-lg border border-[#DCCBBB] px-3 py-2 text-xs font-semibold text-[#765A48] hover:bg-[#F0E5D9] disabled:opacity-50 dark:border-[#493A30] dark:text-[#D5B99F]"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center">
          <section className="my-6 w-full max-w-2xl rounded-3xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 shadow-2xl dark:border-[#3B3029] dark:bg-[#211D19] sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#A47758]">
                  NEW COURSEWORK
                </p>
                <h2 className="mt-1 text-xl font-bold">Create assignment</h2>
                <p className="mt-1 text-xs text-[#927E6D] dark:text-[#B2A092]">
                  {activeScope?.subject_name} · {activeScope?.cohort_code}
                </p>
              </div>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-2 hover:bg-[#F0E5D9] dark:hover:bg-[#30251D]"
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={createAssignment} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Assignment title *</label>
                <input
                  required
                  maxLength={180}
                  minLength={3}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className={inputClass}
                  placeholder="e.g. Database Management — Unit 2"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className={inputClass}
                  placeholder="Briefly describe the assignment."
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">Instructions</label>
                <textarea
                  rows={4}
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  className={inputClass}
                  placeholder="Explain the tasks, submission requirements and guidelines."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Deadline</label>
                  <input
                    type="datetime-local"
                    value={dueAt}
                    onChange={(event) => setDueAt(event.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Maximum marks *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.5"
                    value={totalMarks}
                    onChange={(event) => setTotalMarks(event.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">Attachment (optional)</label>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#CDB9A7] p-4 text-sm hover:bg-[#F5EFE7] dark:border-[#493A30] dark:hover:bg-[#30251D]">
                  <Upload size={19} className="text-[#94684C]" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {attachment?.name ?? "Choose PDF or document"}
                    </span>
                    <span className="mt-1 block text-xs text-[#927E6D] dark:text-[#B2A092]">
                      Maximum file size: 20 MB
                    </span>
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                    className="hidden"
                    onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <label className="flex items-start gap-3 rounded-xl bg-[#F3EAE1] p-3 text-sm dark:bg-[#30251D]">
                <input
                  type="checkbox"
                  checked={publishNow}
                  onChange={(event) => setPublishNow(event.target.checked)}
                  className="mt-0.5 accent-[#754B35]"
                />
                <span>
                  <span className="block font-semibold">Publish immediately</span>
                  <span className="mt-1 block text-xs text-[#927E6D] dark:text-[#B2A092]">
                    Otherwise, the assignment will be saved as a draft.
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap justify-end gap-2 border-t border-[#E6D9CC] pt-4 dark:border-[#3B3029]">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-[#DCCBBB] px-4 py-2.5 text-sm font-semibold dark:border-[#493A30]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#754B35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5D3928] disabled:opacity-50"
                >
                  {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                  {saving ? "Saving..." : publishNow ? "Create & publish" : "Save draft"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedAssignment && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center">
          <section className="my-6 w-full max-w-3xl rounded-3xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 shadow-2xl dark:border-[#3B3029] dark:bg-[#211D19] sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#A47758]">
                  STUDENT SUBMISSIONS
                </p>
                <h2 className="mt-1 text-xl font-bold">{selectedAssignment.title}</h2>
                <p className="mt-1 text-xs text-[#927E6D] dark:text-[#B2A092]">
                  {selectedSubmissions.length} submission(s)
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedAssignment(null);
                  setGradingId("");
                }}
                className="rounded-lg p-2 hover:bg-[#F0E5D9] dark:hover:bg-[#30251D]"
                aria-label="Close submissions"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 max-h-[65vh] space-y-4 overflow-y-auto pr-1">
              {selectedSubmissions.length === 0 ? (
                <div className="rounded-xl bg-[#F3EAE1] p-6 text-center text-sm text-[#765A48] dark:bg-[#30251D] dark:text-[#D5B99F]">
                  No students have submitted this assignment yet.
                </div>
              ) : selectedSubmissions.map((submission) => (
                <article
                  key={submission.id}
                  className="rounded-2xl border border-[#E6D9CC] p-4 dark:border-[#3B3029]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">
                        Student · {submission.student_id.slice(0, 8)}
                      </p>
                      <p className="mt-1 text-xs text-[#927E6D] dark:text-[#B2A092]">
                        Submitted {formatDate(submission.submitted_at)}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#F0E2D3] px-3 py-1 text-xs font-semibold capitalize text-[#80563D] dark:bg-[#3B2D23] dark:text-[#E5B28E]">
                      {submission.status}
                    </span>
                  </div>

                  {submission.submission_text && (
                    <div className="mt-4 whitespace-pre-wrap rounded-xl bg-[#F5EFE7] p-3 text-sm dark:bg-[#191613]">
                      {submission.submission_text}
                    </div>
                  )}

                  {submission.file_path && (
                    <button
                      onClick={() =>
                        void downloadFile(
                          submission.file_path!,
                          submission.file_path!.split("/").pop() || "student-submission",
                        )
                      }
                      className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#94684C] hover:underline"
                    >
                      <Download size={15} />
                      Download student file
                    </button>
                  )}

                  {submission.marks_obtained !== null && (
                    <div className="mt-3 rounded-xl bg-[#EEF5EA] p-3 text-sm text-[#47643E] dark:bg-[#202B1D] dark:text-[#C7E1BD]">
                      <p className="font-bold">
                        Grade: {submission.marks_obtained} / {selectedAssignment.total_marks ?? selectedAssignment.max_marks ?? "—"}
                      </p>
                      {(submission.faculty_feedback || submission.feedback) && (
                        <p className="mt-1">
                          {submission.faculty_feedback ?? submission.feedback}
                        </p>
                      )}
                    </div>
                  )}

                  {gradingId === submission.id ? (
                    <div className="mt-4 space-y-3 border-t border-[#E6D9CC] pt-4 dark:border-[#3B3029]">
                      <div>
                        <label className="mb-1 block text-xs font-semibold">Marks obtained</label>
                        <input
                          type="number"
                          min="0"
                          max={selectedAssignment.total_marks ?? selectedAssignment.max_marks ?? undefined}
                          step="0.5"
                          value={gradeMarks}
                          onChange={(event) => setGradeMarks(event.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold">Feedback</label>
                        <textarea
                          rows={3}
                          value={gradeFeedback}
                          onChange={(event) => setGradeFeedback(event.target.value)}
                          className={inputClass}
                          placeholder="Provide feedback to the student."
                        />
                      </div>
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() => setGradingId("")}
                          className="rounded-lg border border-[#DCCBBB] px-3 py-2 text-xs font-semibold dark:border-[#493A30]"
                        >
                          Cancel
                        </button>
                        <button
                          disabled={saving}
                          onClick={() => void saveGrade(submission)}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#754B35] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          <Save size={14} />
                          Save grade
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => openGrading(submission)}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#DCCBBB] px-3 py-2 text-xs font-semibold text-[#765A48] hover:bg-[#F0E5D9] dark:border-[#493A30] dark:text-[#D5B99F]"
                    >
                      <CheckCircle2 size={14} />
                      {submission.marks_obtained === null ? "Grade submission" : "Update grade"}
                    </button>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function ClipboardListIcon() {
  return <FileText size={28} className="mx-auto text-[#A47758]" />;
}
