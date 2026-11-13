
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  FileText,
  Loader2,
  Upload,
  Archive,
  Send,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
];

type FacultyAssignment = {
  id: string;
  subject_id: string;
  cohort_id: string;
};

type Subject = {
  id: string;
  subject_code: string;
  subject_name: string;
};

type Cohort = {
  id: string;
  cohort_code: string;
  division: string | null;
  program_id: string;
  semester_id: string;
};

type FacultyNote = {
  id: string;
  title: string;
  description: string | null;
  file_path: string;
  original_file_name: string;
  mime_type: string;
  file_size_bytes: number;
  status: "draft" | "published" | "archived";
  created_at: string;
  subject_id: string;
  cohort_id: string;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function friendlyError(message: string) {
  if (message.toLowerCase().includes("row-level security")) {
    return "You do not have permission for this action. Check your faculty assignment and notes permission.";
  }
  return message;
}

export default function FacultyNotes() {
  const [userId, setUserId] = useState("");
  const [assignments, setAssignments] = useState<FacultyAssignment[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [notes, setNotes] = useState<FacultyNote[]>([]);

  const [subjectId, setSubjectId] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const permittedAssignments = useMemo(
    () =>
      assignments.filter((assignment) =>
        subjects.some((subject) => subject.id === assignment.subject_id) &&
        cohorts.some((cohort) => cohort.id === assignment.cohort_id),
      ),
    [assignments, subjects, cohorts],
  );

  const availableSubjects = useMemo(() => {
    const ids = new Set(
      permittedAssignments
        .filter((assignment) => assignment.cohort_id === cohortId)
        .map((assignment) => assignment.subject_id),
    );
    return subjects.filter((subject) => ids.has(subject.id));
  }, [permittedAssignments, subjects, cohortId]);

  const availableCohorts = useMemo(() => {
    const ids = new Set(
      permittedAssignments
        .filter((assignment) => assignment.subject_id === subjectId)
        .map((assignment) => assignment.cohort_id),
    );
    return cohorts.filter((cohort) => ids.has(cohort.id));
  }, [permittedAssignments, cohorts, subjectId]);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please sign in again to access the faculty workspace.");
      }

      const currentUserId = authData.user.id;
      setUserId(currentUserId);

      const { data: assignmentData, error: assignmentError } = await supabase
        .from("academic_faculty_assignments")
        .select("id, subject_id, cohort_id")
        .eq("faculty_id", currentUserId)
        .eq("is_active", true)
        .eq("can_manage_notes", true);

      if (assignmentError) throw assignmentError;

      const activeAssignments = (assignmentData || []) as FacultyAssignment[];
      setAssignments(activeAssignments);

      const subjectIds = [...new Set(activeAssignments.map((item) => item.subject_id))];
      const cohortIds = [...new Set(activeAssignments.map((item) => item.cohort_id))];

      if (subjectIds.length === 0 || cohortIds.length === 0) {
        setSubjects([]);
        setCohorts([]);
        setNotes([]);
        return;
      }

      const [subjectResult, cohortResult, noteResult] = await Promise.all([
        supabase
          .from("academic_subjects")
          .select("id, subject_code, subject_name")
          .in("id", subjectIds),
        supabase
          .from("academic_cohorts")
          .select("id, cohort_code, division, program_id, semester_id")
          .in("id", cohortIds),
        supabase
          .from("academic_notes")
          .select(
            "id, title, description, file_path, original_file_name, mime_type, file_size_bytes, status, created_at, subject_id, cohort_id",
          )
          .eq("uploaded_by", currentUserId)
          .order("created_at", { ascending: false }),
      ]);

      if (subjectResult.error) throw subjectResult.error;
      if (cohortResult.error) throw cohortResult.error;
      if (noteResult.error) throw noteResult.error;

      setSubjects((subjectResult.data || []) as Subject[]);
      setCohorts((cohortResult.data || []) as Cohort[]);
      setNotes((noteResult.data || []) as FacultyNote[]);
    } catch (err) {
      setError(
        err instanceof Error ? friendlyError(err.message) : "Unable to load notes.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!availableSubjects.some((subject) => subject.id === subjectId)) {
      setSubjectId(availableSubjects[0]?.id || "");
    }
  }, [availableSubjects, subjectId]);

  useEffect(() => {
    if (!availableCohorts.some((cohort) => cohort.id === cohortId)) {
      setCohortId(availableCohorts[0]?.id || "");
    }
  }, [availableCohorts, cohortId]);

  function handleFileChange(selectedFile: File | null) {
    setError("");
    setSuccess("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setError("Unsupported file. Upload a PDF, Word, PowerPoint or TXT file.");
      setFile(null);
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("The maximum file size is 20 MB.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
  }

  async function uploadNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!userId) {
      setError("Your session could not be verified. Please sign in again.");
      return;
    }

    if (!title.trim() || !subjectId || !cohortId || !file) {
      setError("Complete the title, subject, cohort and file fields.");
      return;
    }

    const assignment = permittedAssignments.find(
      (item) =>
        item.subject_id === subjectId && item.cohort_id === cohortId,
    );

    const cohort = cohorts.find((item) => item.id === cohortId);

    if (!assignment || !cohort) {
      setError("That subject and cohort are not in your permitted assignments.");
      return;
    }

    setUploading(true);

    const noteId = crypto.randomUUID();
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${cohortId}/${subjectId}/${noteId}/${safeFileName}`;

    try {
      // Create the metadata first because the private bucket's
      // upload policy checks that this draft record already exists.
      const { error: insertError } = await supabase
        .from("academic_notes")
        .insert({
          id: noteId,
          program_id: cohort.program_id,
          semester_id: cohort.semester_id,
          cohort_id: cohortId,
          subject_id: subjectId,
          title: title.trim(),
          description: description.trim() || null,
          file_path: filePath,
          original_file_name: file.name,
          mime_type: file.type,
          file_size_bytes: file.size,
          uploaded_by: userId,
          status: "draft",
        });

      if (insertError) throw insertError;

      const { error: storageError } = await supabase.storage
        .from("academic-notes")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (storageError) {
        throw new Error(
          `The draft record was created, but the file upload failed: ${storageError.message}. Contact an administrator if the draft remains.`,
        );
      }

      setTitle("");
      setDescription("");
      setFile(null);
      setSuccess("File uploaded successfully and saved as a draft.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? friendlyError(err.message) : "Upload failed.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function changeStatus(
    note: FacultyNote,
    status: "published" | "archived",
  ) {
    setError("");
    setSuccess("");
    setActionId(note.id);

    try {
      const { error: updateError } = await supabase
        .from("academic_notes")
        .update({ status })
        .eq("id", note.id)
        .eq("uploaded_by", userId);

      if (updateError) throw updateError;

      setSuccess(
        status === "published"
          ? "Note published. Students in the assigned cohort can now access it."
          : "Note archived.",
      );

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? friendlyError(err.message) : "Update failed.",
      );
    } finally {
      setActionId("");
    }
  }

  async function downloadNote(note: FacultyNote) {
    setError("");

    const { data, error: downloadError } = await supabase.storage
      .from("academic-notes")
      .download(note.file_path);

    if (downloadError || !data) {
      setError(downloadError?.message || "Unable to download this file.");
      return;
    }

    const url = URL.createObjectURL(data);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = note.original_file_name;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function getSubjectLabel(id: string) {
    const subject = subjects.find((item) => item.id === id);
    return subject
      ? `${subject.subject_code} · ${subject.subject_name}`
      : "Unknown subject";
  }

  function getCohortLabel(id: string) {
    const cohort = cohorts.find((item) => item.id === id);
    return cohort
      ? `${cohort.cohort_code}${cohort.division ? ` · ${cohort.division}` : ""}`
      : "Unknown cohort";
  }

  return (
    <main className="min-h-screen bg-[#F5EFE7] px-4 py-7 text-[#35251E] dark:bg-[#151311] dark:text-[#F5EDE4] sm:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/faculty"
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#94684C] hover:text-[#68442F]"
            >
              <ArrowLeft size={16} />
              Faculty workspace
            </Link>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
              CAMPUSFLOW · ACADEMIC MATERIALS
            </p>
            <h1 className="mt-2 text-3xl font-bold">Notes & PDF Library</h1>
            <p className="mt-2 text-sm text-[#927E6D] dark:text-[#B2A092]">
              Upload, organize and publish learning materials for your assigned cohorts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DDCBBB] bg-[#FCF8F2] px-4 py-2.5 text-sm font-semibold hover:bg-[#F0E5D9] disabled:opacity-50 dark:border-[#3B3029] dark:bg-[#211D19]"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-xl border border-[#CDB69F] bg-[#EFE3D5] px-4 py-3 text-sm text-[#68442F] dark:border-[#594331] dark:bg-[#30251D] dark:text-[#E8C4A4]"
          >
            {success}
          </div>
        )}

        <section className="rounded-3xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 shadow-sm dark:border-[#3B3029] dark:bg-[#211D19] sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0E2D3] text-[#8F5738] dark:bg-[#3B2D23] dark:text-[#E5B28E]">
              <Upload size={21} />
            </div>
            <div>
              <h2 className="font-bold">Upload learning material</h2>
              <p className="text-xs text-[#927E6D] dark:text-[#B2A092]">
                New uploads are saved as drafts until you publish them.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 py-6 text-sm text-[#927E6D]">
              <Loader2 className="animate-spin" size={18} />
              Loading your faculty assignments...
            </div>
          ) : permittedAssignments.length === 0 ? (
            <div className="rounded-xl bg-[#F3EAE1] p-5 text-sm text-[#765A48] dark:bg-[#30251D] dark:text-[#D5B99F]">
              You do not currently have an active subject and cohort assignment
              with the Notes permission. Ask Central Admin to assign it.
            </div>
          ) : (
            <form onSubmit={uploadNote} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-semibold">
                  Cohort
                  <select
                    value={cohortId}
                    onChange={(event) => {
                      setCohortId(event.target.value);
                      setSubjectId("");
                    }}
                    required
                    className="w-full rounded-xl border border-[#DDCBBB] bg-white px-3 py-3 text-sm outline-none focus:border-[#A47758] dark:border-[#493A30] dark:bg-[#171411]"
                  >
                    <option value="">Select cohort</option>
                    {cohorts
                      .filter((cohort) =>
                        permittedAssignments.some(
                          (item) => item.cohort_id === cohort.id,
                        ),
                      )
                      .map((cohort) => (
                        <option key={cohort.id} value={cohort.id}>
                          {getCohortLabel(cohort.id)}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="space-y-2 text-sm font-semibold">
                  Subject
                  <select
                    value={subjectId}
                    onChange={(event) => setSubjectId(event.target.value)}
                    required
                    className="w-full rounded-xl border border-[#DDCBBB] bg-white px-3 py-3 text-sm outline-none focus:border-[#A47758] dark:border-[#493A30] dark:bg-[#171411]"
                  >
                    <option value="">Select subject</option>
                    {availableSubjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.subject_code} · {subject.subject_name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-2 text-sm font-semibold">
                Material title
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  minLength={2}
                  maxLength={180}
                  required
                  placeholder="e.g. Unit 1 — Introduction to Networking"
                  className="w-full rounded-xl border border-[#DDCBBB] bg-white px-3 py-3 text-sm outline-none focus:border-[#A47758] dark:border-[#493A30] dark:bg-[#171411]"
                />
              </label>

              <label className="block space-y-2 text-sm font-semibold">
                Description
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  placeholder="Briefly describe what students will learn from this material."
                  className="w-full resize-y rounded-xl border border-[#DDCBBB] bg-white px-3 py-3 text-sm outline-none focus:border-[#A47758] dark:border-[#493A30] dark:bg-[#171411]"
                />
              </label>

              <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-[#D8C4B1] bg-[#F8F1E9] p-6 text-center transition hover:border-[#A47758] dark:border-[#594331] dark:bg-[#1B1815]">
                <FileText className="mx-auto mb-3 text-[#A47758]" size={28} />
                <span className="block text-sm font-bold">
                  {file ? file.name : "Choose a learning material"}
                </span>
                <span className="mt-1 block text-xs text-[#927E6D] dark:text-[#B2A092]">
                  PDF, DOC, DOCX, PPT, PPTX or TXT · Maximum 20 MB
                </span>
                {file && (
                  <span className="mt-2 block text-xs font-semibold text-[#8F5738]">
                    {formatSize(file.size)}
                  </span>
                )}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                  className="sr-only"
                  onChange={(event) =>
                    handleFileChange(event.target.files?.[0] || null)
                  }
                />
              </label>

              <button
                type="submit"
                disabled={uploading || !file || !title.trim() || !subjectId || !cohortId}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#704832] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#593823] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="animate-spin" size={17} />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload size={17} />
                    Upload as draft
                  </>
                )}
              </button>
            </form>
          )}
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">Your uploaded materials</h2>
            <p className="mt-1 text-sm text-[#927E6D] dark:text-[#B2A092]">
              Manage the notes you uploaded for your assigned subjects.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-[#927E6D]">
              <Loader2 className="animate-spin" size={18} />
              Loading materials...
            </div>
          ) : notes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8C4B1] p-8 text-center dark:border-[#594331]">
              <FileText className="mx-auto mb-3 text-[#A47758]" size={30} />
              <h3 className="font-bold">No materials uploaded yet</h3>
              <p className="mt-1 text-sm text-[#927E6D] dark:text-[#B2A092]">
                Your uploaded notes will appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {notes.map((note) => {
                const belongsToAssignment = permittedAssignments.some(
                  (item) =>
                    item.subject_id === note.subject_id &&
                    item.cohort_id === note.cohort_id,
                );

                return (
                  <article
                    key={note.id}
                    className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 dark:border-[#3B3029] dark:bg-[#211D19]"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0E2D3] text-[#8F5738] dark:bg-[#3B2D23] dark:text-[#E5B28E]">
                          <FileText size={21} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="break-words font-bold">{note.title}</h3>
                          <p className="mt-1 text-xs text-[#927E6D] dark:text-[#B2A092]">
                            {getSubjectLabel(note.subject_id)} · {getCohortLabel(note.cohort_id)}
                          </p>
                          <p className="mt-1 break-all text-xs text-[#927E6D] dark:text-[#B2A092]">
                            {note.original_file_name} · {formatSize(note.file_size_bytes)}
                          </p>
                          {note.description && (
                            <p className="mt-2 text-sm text-[#765A48] dark:text-[#C8B6A5]">
                              {note.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${
                          note.status === "published"
                            ? "bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300"
                            : note.status === "archived"
                              ? "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                              : "bg-[#EFE3D5] text-[#805334] dark:bg-[#3A2B20] dark:text-[#E8C4A4]"
                        }`}
                      >
                        {note.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E6D9CC] pt-4 dark:border-[#3B3029]">
                      <button
                        type="button"
                        onClick={() => void downloadNote(note)}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#DDCBBB] px-3 py-2 text-xs font-bold hover:bg-[#F0E5D9] dark:border-[#493A30] dark:hover:bg-[#30251D]"
                      >
                        <Download size={15} />
                        Download
                      </button>

                      {belongsToAssignment && note.status === "draft" && (
                        <button
                          type="button"
                          disabled={actionId === note.id}
                          onClick={() => void changeStatus(note, "published")}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#704832] px-3 py-2 text-xs font-bold text-white hover:bg-[#593823] disabled:opacity-50"
                        >
                          {actionId === note.id ? (
                            <Loader2 className="animate-spin" size={15} />
                          ) : (
                            <Send size={15} />
                          )}
                          Publish
                        </button>
                      )}

                      {belongsToAssignment && note.status === "published" && (
                        <button
                          type="button"
                          disabled={actionId === note.id}
                          onClick={() => void changeStatus(note, "archived")}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#DDCBBB] px-3 py-2 text-xs font-bold hover:bg-[#F0E5D9] disabled:opacity-50 dark:border-[#493A30] dark:hover:bg-[#30251D]"
                        >
                          <Archive size={15} />
                          Archive
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
