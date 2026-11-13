import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  createStudyTask,
  deleteStudyTask,
  downloadAcademicResource,
  getAssignments,
  getAttendance,
  getExamResources,
  getQuestions,
  getStudyTasks,
  getTimetable,
  submitAssignment,
  updateStudyTask,
  downloadAssignmentFile,
  type AcademicAssignment,
  type AcademicQuestion,
  type AttendanceRecord,
  type ExamResource,
  type StudyTask,
  type TimetableEntry,
} from "../../lib/academicLearning";

type Props = {
  module:
    | "assignments"
    | "timetable"
    | "exams"
    | "question-bank"
    | "attendance"
    | "study-planner";
};

const shell =
  "rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] dark:border-[#3B3029] dark:bg-[#211D19]";
const muted = "text-[#927E6D] dark:text-[#B2A092]";
const button =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#492E25] px-4 py-2 text-xs font-semibold text-[#F7E9D8] transition hover:bg-[#654331] disabled:opacity-50";
const field =
  "min-h-11 w-full rounded-xl border border-[#E4D5C7] bg-white px-3 text-sm outline-none focus:border-[#A47758] dark:border-[#49382C] dark:bg-[#29231E] dark:text-white";

const headings: Record<Props["module"], { title: string; description: string }> = {
  assignments: {
    title: "Assignments",
    description: "Track coursework, deadlines and your submitted work.",
  },
  timetable: {
    title: "Timetable",
    description: "Your published lectures and practical sessions.",
  },
  exams: {
    title: "Exam Preparation",
    description: "Previous-year papers, model papers and approved resources.",
  },
  "question-bank": {
    title: "Question Bank",
    description: "Practise with curated, source-attributed academic questions.",
  },
  attendance: {
    title: "Attendance Tracker",
    description: "Review attendance recorded by your college.",
  },
  "study-planner": {
    title: "Personal Study Planner",
    description: "Plan your own study tasks and track your progress.",
  },
};

function PageHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
        ACADEMIC WORKSPACE
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{title}</h1>
      <p className={`mt-2 text-sm ${muted}`}>{description}</p>
    </header>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className={`${shell} border-dashed px-6 py-14 text-center`}>
      <BookOpen className="mx-auto text-[#A47758]" size={30} />
      <h3 className="mt-4 font-bold">{title}</h3>
      <p className={`mx-auto mt-2 max-w-md text-sm ${muted}`}>{text}</p>
    </div>
  );
}


function Assignments() {
  const [items, setItems] = useState<AcademicAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [active, setActive] = useState("all");
  const [selected, setSelected] = useState<AcademicAssignment | null>(null);
  const [answer, setAnswer] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setError("");
    try {
      setItems(await getAssignments());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load assignments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = items.filter((item) => {
    const submission = item.academic_assignment_submissions?.[0];
    if (active === "pending") return !submission;
    if (active === "submitted") return Boolean(submission);
    return true;
  });


  async function download(path: string, key: string) {
    setDownloading(key);
    setError("");
    try {
      await downloadAssignmentFile(path);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed.");
    } finally {
      setDownloading("");
    }
  }

  async function submit() {
    if (!selected || (!answer.trim() && !file)) {
      setError("Write an answer or attach a file.");
      return;
    }

    if (file) {
      const allowed = /\.(pdf|doc|docx|ppt|pptx|txt)$/i;
      if (!allowed.test(file.name)) {
        setError("Choose a PDF, Word, PowerPoint or TXT file.");
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        setError("File must be 20 MB or smaller.");
        return;
      }
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await submitAssignment(selected.id, answer, file);
      await load();
      setSelected(null);
      setAnswer("");
      setFile(null);
      setSuccess("Assignment submitted successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["all", "pending", "submitted"].map((filter) => (
            <button
              key={filter}
              onClick={() => setActive(filter)}
              className={`rounded-full px-4 py-2 text-xs font-semibold capitalize ${
                active === filter
                  ? "bg-[#492E25] text-white"
                  : "border border-[#E6D9CC] bg-[#FCF8F2] text-[#927E6D]"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
        <button className={button} onClick={() => void load()} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && <ErrorMessage message={error} />}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {loading ? (
        <div className={`${shell} flex justify-center py-14`}>
          <LoaderCircle className="animate-spin text-[#A47758]" />
        </div>
      ) : filtered.length === 0 ? (
        <Empty
          title="No assignments available"
          text="Published assignments for your cohort will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const sub = item.academic_assignment_submissions?.[0];
            const isGraded = Boolean(
              sub && (sub.marks_obtained !== null || sub.graded_at),
            );

            return (
              <article key={item.id} className={`${shell} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{item.title}</h3>
                    <p className="mt-1 text-xs text-[#A16E4D]">
                      {item.academic_subjects?.subject_name || "Academic subject"}
                    </p>
                    <p className={`mt-2 text-sm ${muted}`}>
                      {item.description || "No additional description."}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#F0E2D3] px-3 py-1 text-xs font-semibold text-[#79543D]">
                    {isGraded ? "Graded" : sub ? "Submitted" : "Pending"}
                  </span>
                </div>

                <div className={`mt-4 flex flex-wrap gap-4 text-xs ${muted}`}>
                  <span>
                    Due: {item.due_at ? new Date(item.due_at).toLocaleString() : "Not specified"}
                  </span>
                  <span>
                    Maximum marks: {item.max_marks ?? item.total_marks ?? "Not specified"}
                  </span>
                </div>

                {item.attachment_path && (
                  <button
                    className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#E6D9CC] px-3 py-2 text-xs font-semibold"
                    disabled={downloading === item.id}
                    onClick={() => void download(item.attachment_path!, item.id)}
                  >
                    <Download size={14} />
                    {downloading === item.id ? "Downloading..." : "Download faculty attachment"}
                  </button>
                )}

                {sub && (
                  <div className="mt-4 rounded-xl bg-[#F3EAE1] p-3 dark:bg-[#302820]">
                    <p className="text-xs font-semibold">
                      Submitted: {new Date(sub.submitted_at).toLocaleString()}
                    </p>
                    {sub.file_path && (
                      <button
                        className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-[#985D3D]"
                        disabled={downloading === sub.id}
                        onClick={() => void download(sub.file_path!, sub.id)}
                      >
                        <Download size={14} />
                        Download my submission
                      </button>
                    )}
                    {sub.marks_obtained !== null && (
                      <p className="mt-3 text-sm font-bold text-emerald-700">
                        Marks: {sub.marks_obtained} / {item.max_marks ?? item.total_marks ?? "—"}
                      </p>
                    )}
                    {(sub.feedback || sub.faculty_feedback) && (
                      <p className="mt-2 whitespace-pre-wrap text-xs">
                        Faculty feedback: {sub.feedback || sub.faculty_feedback}
                      </p>
                    )}
                  </div>
                )}

                {!isGraded && (
                  <button
                    className={`${button} mt-4`}
                    onClick={() => {
                      setSelected(item);
                      setAnswer(sub?.submission_text ?? "");
                      setFile(null);
                      setError("");
                    }}
                  >
                    {sub ? "Update submission" : "Submit work"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className={`${shell} my-auto w-full max-w-xl p-5`}>
            <h2 className="text-lg font-bold">{selected.title}</h2>
            {selected.instructions && (
              <div className="mt-3 rounded-xl bg-[#F3EAE1] p-3 text-sm dark:bg-[#302820]">
                <p className="font-semibold">Faculty instructions</p>
                <p className="mt-2 whitespace-pre-wrap">{selected.instructions}</p>
              </div>
            )}

            <label className="mt-4 block text-sm font-semibold">
              Written answer
            </label>
            <textarea
              className={`${field} mt-2 min-h-32 py-3`}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your answer..."
            />

            <label className="mt-4 block text-sm font-semibold">
              Attach PDF / Word / PowerPoint / TXT
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
              className={`${field} mt-2 py-2`}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {file && (
              <p className={`mt-2 text-xs ${muted}`}>
                Selected: {file.name}
              </p>
            )}
            <p className={`mt-1 text-xs ${muted}`}>
              Maximum file size: 20 MB.
            </p>

            {error && <div className="mt-3"><ErrorMessage message={error} /></div>}

            <div className="mt-5 flex justify-end gap-2">
              <button
                className="rounded-xl border px-4 py-2 text-xs"
                disabled={saving}
                onClick={() => setSelected(null)}
              >
                Cancel
              </button>
              <button
                className={button}
                onClick={() => void submit()}
                disabled={saving || (!answer.trim() && !file)}
              >
                {saving ? "Submitting..." : "Submit assignment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


function Timetable() {
  const [items, setItems] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getTimetable()
      .then(setItems)
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Unable to load timetable.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  return (
    <div className="space-y-4">
      {error && <ErrorMessage message={error} />}

      {loading ? (
        <div className={`${shell} flex justify-center py-14`}>
          <LoaderCircle className="animate-spin text-[#A47758]" />
        </div>
      ) : items.length === 0 ? (
        <Empty
          title="Timetable not published"
          text="Your college timetable will appear here when it is published."
        />
      ) : (
        days.map((day, index) => {
          const entries = items.filter(
            (item) => item.weekday === index + 1,
          );

          if (!entries.length) return null;

          return (
            <section key={day} className={`${shell} p-5`}>
              <h2 className="mb-4 font-bold">{day}</h2>

              <div className="space-y-3">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F3EAE1] p-4 dark:bg-[#302820]"
                  >
                    <div>
                      <p className="text-sm font-bold">
                        {entry.academic_subjects?.subject_name ||
                          "Subject"}
                      </p>
                      <p className={`mt-1 text-xs ${muted}`}>
                        {entry.session_type || "Class"} ·{" "}
                        {entry.room || "Room not specified"}
                      </p>
                    </div>

                    <p className="text-xs font-semibold">
                      {entry.starts_at.slice(0, 5)} –{" "}
                      {entry.ends_at.slice(0, 5)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}

function ExamPreparation() {
  const [items, setItems] = useState<ExamResource[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getExamResources()
      .then(setItems)
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Unable to load resources.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((item) =>
    `${item.title} ${item.source_name} ${item.resource_type} ${
      item.academic_subjects?.subject_name || ""
    }`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <div className="relative">
        <Search
          className="absolute left-3 top-3 text-[#A18B78]"
          size={17}
        />
        <input
          className={`${field} pl-10`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search papers, subjects or years..."
        />
      </div>

      {error && <ErrorMessage message={error} />}

      {loading ? (
        <div className={`${shell} flex justify-center py-14`}>
          <LoaderCircle className="animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <Empty
          title="No exam resources published"
          text="Approved previous-year papers, model papers and study guides will appear here with their source details."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((item) => (
            <article key={item.id} className={`${shell} p-5`}>
              <FileText className="text-[#A47758]" size={22} />

              <h3 className="mt-3 font-bold">{item.title}</h3>

              <p className={`mt-1 text-xs ${muted}`}>
                {item.academic_subjects?.subject_name || "Subject"} ·{" "}
                {item.exam_year || "Year not specified"}
              </p>

              <p className={`mt-3 text-xs ${muted}`}>
                {item.resource_type.replaceAll("_", " ")} · Source:{" "}
                {item.source_name}
              </p>

              {item.description && (
                <p className={`mt-2 text-sm ${muted}`}>
                  {item.description}
                </p>
              )}

              {item.file_path && (
                <button
                  className={`${button} mt-4`}
                  onClick={() =>
                    void downloadAcademicResource(item.file_path!)
                  }
                >
                  <Download size={14} />
                  Download resource
                </button>
              )}

              {item.source_reference && (
                <p className="mt-3 break-all text-[10px] text-[#A47758]">
                  Reference: {item.source_reference}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function QuestionBank() {
  const [items, setItems] = useState<AcademicQuestion[]>([]);
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getQuestions()
      .then(setItems)
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Unable to load questions.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((item) =>
    `${item.question_text} ${item.topic || ""} ${
      item.academic_subjects?.subject_name || ""
    }`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  function toggle(id: string) {
    setRevealed((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );
  }

  return (
    <div className="space-y-5">
      <div className="relative">
        <Search
          className="absolute left-3 top-3 text-[#A18B78]"
          size={17}
        />
        <input
          className={`${field} pl-10`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions or topics..."
        />
      </div>

      {error && <ErrorMessage message={error} />}

      {loading ? (
        <div className={`${shell} flex justify-center py-14`}>
          <LoaderCircle className="animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <Empty
          title="Question bank is empty"
          text="Questions approved for your course will appear here with their source attribution."
        />
      ) : (
        filtered.map((item, index) => (
          <article key={item.id} className={`${shell} p-5`}>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#A47758]">
                {item.topic || "General"} · {item.difficulty}
              </span>

              <span className={`text-[10px] ${muted}`}>
                {item.source_name}
              </span>
            </div>

            <h3 className="mt-3 text-sm font-semibold">
              {index + 1}. {item.question_text}
            </h3>

            {item.options && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {item.options.map((option, i) => (
                  <div
                    key={`${item.id}-${i}`}
                    className="rounded-lg bg-[#F3EAE1] p-3 text-xs dark:bg-[#302820]"
                  >
                    {String.fromCharCode(65 + i)}. {option}
                  </div>
                ))}
              </div>
            )}

            <button
              className="mt-4 text-xs font-bold text-[#985D3D]"
              onClick={() => toggle(item.id)}
            >
              {revealed.includes(item.id)
                ? "Hide answer"
                : "Reveal answer"}
            </button>

            {revealed.includes(item.id) && (
              <div className="mt-3 rounded-xl bg-[#F0E4D7] p-4 text-sm dark:bg-[#302820]">
                <p>
                  <strong>Answer:</strong>{" "}
                  {item.correct_answer ||
                    "No answer key has been published."}
                </p>

                {item.explanation && (
                  <p className="mt-2">
                    <strong>Explanation:</strong> {item.explanation}
                  </p>
                )}
              </div>
            )}

            <p className={`mt-3 text-[10px] ${muted}`}>
              {item.academic_subjects?.subject_name || "Subject"} ·{" "}
              {item.marks ?? "Marks not specified"} marks
              {item.source_reference ? ` · ${item.source_reference}` : ""}
            </p>
          </article>
        ))
      )}
    </div>
  );
}

function Attendance() {
  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getAttendance()
      .then(setItems)
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Unable to load attendance.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const present = items.filter(
    (x) => x.attendance_status === "present",
  ).length;

  const absent = items.filter(
    (x) => x.attendance_status === "absent",
  ).length;

  const percentage = items.length
    ? Math.round((present / items.length) * 100)
    : null;

  return (
    <div className="space-y-5">
      {error && <ErrorMessage message={error} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          ["Recorded classes", items.length],
          ["Present", present],
          ["Absent", absent],
        ].map(([label, value]) => (
          <div key={label} className={`${shell} p-4`}>
            <p className={`text-xs ${muted}`}>{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <div className={`${shell} p-5`}>
        <p className={`text-xs ${muted}`}>
          Attendance percentage from recorded classes
        </p>

        <p className="mt-2 text-3xl font-bold">
          {percentage === null ? "—" : `${percentage}%`}
        </p>

        <p className={`mt-1 text-xs ${muted}`}>
          Only official records are counted. No attendance is estimated.
        </p>
      </div>

      {loading ? (
        <div className={`${shell} flex justify-center py-14`}>
          <LoaderCircle className="animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <Empty
          title="No attendance records"
          text="Attendance will appear after it has been recorded and published by the college."
        />
      ) : (
        <div
          className={`${shell} divide-y divide-[#E6D9CC] dark:divide-[#3B3029]`}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="text-sm font-semibold">
                  {item.academic_subjects?.subject_name || "Subject"}
                </p>

                <p className={`mt-1 text-xs ${muted}`}>
                  {new Date(item.class_date).toLocaleDateString()}
                  {item.remarks ? ` · ${item.remarks}` : ""}
                </p>
              </div>

              <span className="rounded-full bg-[#F0E4D7] px-3 py-1 text-xs font-semibold capitalize text-[#79543D] dark:bg-[#302820]">
                {item.attendance_status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StudyPlanner() {
  type TaskFilter = "all" | "today" | "upcoming" | "overdue" | "completed";

  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [minutes, setMinutes] = useState("45");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [search, setSearch] = useState("");
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSessions, setTimerSessions] = useState(0);

  function localDateString(value: Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const today = localDateString(new Date());

  async function load() {
    try {
      setTasks(await getStudyTasks());
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load study tasks.",
      );
    }
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (!timerRunning) return;

    const interval = window.setInterval(() => {
      setTimerSeconds((current) => {
        if (current <= 1) {
          window.clearInterval(interval);
          setTimerRunning(false);
          setTimerSessions((count) => count + 1);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerRunning]);

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    setSaving(true);
    setError("");

    try {
      await createStudyTask({
        title: title.trim(),
        description,
        planned_for: date || undefined,
        estimated_minutes: Number(minutes) || undefined,
      });

      setTitle("");
      setDescription("");
      setDate("");
      setMinutes("45");
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to create task.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggle(task: StudyTask) {
    setError("");
    try {
      await updateStudyTask(task.id, !task.completed);
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to update task.",
      );
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this study task?")) return;

    setError("");
    try {
      await deleteStudyTask(id);
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to delete task.",
      );
    }
  }

  const completed = tasks.filter((task) => task.completed).length;
  const pending = tasks.length - completed;
  const overdue = tasks.filter(
    (task) => !task.completed && task.planned_for && task.planned_for < today,
  ).length;
  const todayTasks = tasks.filter(
    (task) => !task.completed && task.planned_for === today,
  );
  const plannedMinutes = tasks
    .filter((task) => !task.completed)
    .reduce((total, task) => total + (task.estimated_minutes || 0), 0);
  const progress = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));

  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const weekTasks = tasks.filter((task) => {
    if (!task.planned_for) return false;
    const taskDate = new Date(`${task.planned_for}T00:00:00`);
    return taskDate >= weekStart && taskDate < weekEnd;
  });

  const filteredTasks = tasks
    .filter((task) => {
      if (filter === "completed") return task.completed;
      if (filter === "today") return !task.completed && task.planned_for === today;
      if (filter === "upcoming") {
        return !task.completed && !!task.planned_for && task.planned_for > today;
      }
      if (filter === "overdue") {
        return !task.completed && !!task.planned_for && task.planned_for < today;
      }
      return true;
    })
    .filter((task) => {
      const query = search.trim().toLowerCase();
      return (
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description || "").toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (!a.planned_for) return 1;
      if (!b.planned_for) return -1;
      return a.planned_for.localeCompare(b.planned_for);
    });

  const filters: { key: TaskFilter; label: string; count: number }[] = [
    { key: "all", label: "All tasks", count: tasks.length },
    { key: "today", label: "Today", count: todayTasks.length },
    {
      key: "upcoming",
      label: "Upcoming",
      count: tasks.filter(
        (task) => !task.completed && !!task.planned_for && task.planned_for > today,
      ).length,
    },
    { key: "overdue", label: "Overdue", count: overdue },
    { key: "completed", label: "Completed", count: completed },
  ];

  function formatDate(value: string | null) {
    if (!value) return "No date set";
    return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function formatTimer(value: number) {
    const mins = Math.floor(value / 60).toString().padStart(2, "0");
    const secs = (value % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  }

  return (
    <div className="space-y-5">
      <section className={`${shell} space-y-4 p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={`text-xs font-medium ${muted}`}>YOUR STUDY OVERVIEW</p>
            <h2 className="mt-1 text-xl font-bold">Make every session count</h2>
            <p className={`mt-1 text-xs ${muted}`}>
              A clear view of your workload and progress.
            </p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-[#9C6848]">{progress}%</p>
            <p className={`text-xs ${muted}`}>Overall completion</p>
          </div>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-[#E9DCCE] dark:bg-[#40352C]">
          <div
            className="h-full rounded-full bg-[#9C6848] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total tasks", value: tasks.length },
            { label: "Pending", value: pending },
            { label: "Overdue", value: overdue },
            {
              label: "Study time left",
              value: `${Math.floor(plannedMinutes / 60)}h ${plannedMinutes % 60}m`,
            },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-[#F3EADF] p-3 dark:bg-[#302820]">
              <p className={`text-[11px] ${muted}`}>{item.label}</p>
              <p className="mt-1 text-lg font-bold">{item.value}</p>
            </div>
          ))}
        </div>
        <p className={`text-xs ${muted}`}>
          {completed} of {tasks.length} tasks completed
        </p>
      </section>

      <section className={`${shell} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={`text-xs font-medium ${muted}`}>FOCUS MODE</p>
            <h2 className="mt-1 font-bold">25-minute study session</h2>
            <p className={`mt-1 text-xs ${muted}`}>
              Stay focused, then take a short break.
            </p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold tabular-nums text-[#9C6848]">
              {formatTimer(timerSeconds)}
            </p>
            <p className={`text-[11px] ${muted}`}>
              {timerSessions} sessions completed this visit
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className={button}
            onClick={() => {
              if (timerSeconds === 0) setTimerSeconds(25 * 60);
              setTimerRunning((running) => !running);
            }}
          >
            {timerRunning ? "Pause timer" : timerSeconds === 0 ? "Start again" : "Start focus"}
          </button>
          <button
            type="button"
            className="min-h-10 rounded-xl border border-[#DCCBBC] px-4 py-2 text-xs font-semibold dark:border-[#49382C]"
            onClick={() => {
              setTimerRunning(false);
              setTimerSeconds(25 * 60);
            }}
          >
            Reset
          </button>
        </div>
        {timerSeconds === 0 && (
          <p className="mt-3 text-xs font-medium text-[#9C6848]">
            Focus session complete. Take a short break before your next session.
          </p>
        )}
      </section>

      <section className={`${shell} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className={`text-xs font-medium ${muted}`}>THIS WEEK</p>
            <h2 className="mt-1 font-bold">Your weekly schedule</h2>
          </div>
          <span className={`text-xs ${muted}`}>
            {weekTasks.length} scheduled task{weekTasks.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }, (_, index) => {
            const day = new Date(weekStart);
            day.setDate(weekStart.getDate() + index);
            const key = localDateString(day);
            const dayTasks = weekTasks.filter((task) => task.planned_for === key);
            const isToday = key === today;

            return (
              <div
                key={key}
                className={`min-w-0 rounded-xl p-2 text-center ${
                  isToday
                    ? "bg-[#492E25] text-[#F7E9D8]"
                    : "bg-[#F3EADF] dark:bg-[#302820]"
                }`}
              >
                <p className="text-[10px] opacity-75">
                  {day.toLocaleDateString(undefined, { weekday: "short" })}
                </p>
                <p className="mt-1 text-sm font-bold">{day.getDate()}</p>
                <p className="mt-1 text-[10px]">
                  {dayTasks.length} task{dayTasks.length === 1 ? "" : "s"}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <form onSubmit={addTask} className={`${shell} space-y-3 p-5`}>
        <div>
          <p className={`text-xs font-medium ${muted}`}>BUILD YOUR PLAN</p>
          <h2 className="mt-1 font-bold">Add a study task</h2>
        </div>

        <input
          className={field}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What do you need to study?"
          required
          maxLength={180}
        />

        <textarea
          className={`${field} min-h-20 py-3`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add chapters, topics or notes (optional)"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <label className={`space-y-1 text-xs ${muted}`}>
            <span>Target date</span>
            <input
              className={field}
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className={`space-y-1 text-xs ${muted}`}>
            <span>Estimated study time (minutes)</span>
            <input
              className={field}
              type="number"
              min="1"
              max="1440"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              required
            />
          </label>
        </div>

        <button className={button} disabled={saving}>
          <Plus size={15} />
          {saving ? "Adding..." : "Add task"}
        </button>
      </form>

      {error && <ErrorMessage message={error} />}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">Your study tasks</h2>
            <p className={`text-xs ${muted}`}>
              Filter, search and track your learning goals.
            </p>
          </div>
          <span className={`text-xs ${muted}`}>{filteredTasks.length} shown</span>
        </div>

        <input
          className={field}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks..."
          aria-label="Search study tasks"
        />

        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                filter === item.key
                  ? "bg-[#492E25] text-[#F7E9D8]"
                  : "border border-[#E6D9CC] bg-[#FCF8F2] dark:border-[#3B3029] dark:bg-[#211D19]"
              }`}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        {filteredTasks.length === 0 ? (
          <Empty
            title={search ? "No matching tasks" : "Nothing in this view"}
            text={
              search
                ? "Try another search term."
                : "Add a task or choose another filter to see your study plan."
            }
          />
        ) : (
          <div className="space-y-2">
            {filteredTasks.map((task) => {
              const isOverdue =
                !task.completed && !!task.planned_for && task.planned_for < today;
              const isDueToday = !task.completed && task.planned_for === today;

              return (
                <article
                  key={task.id}
                  className={`${shell} flex items-start gap-3 p-4`}
                >
                  <button
                    type="button"
                    aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
                    onClick={() => void toggle(task)}
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                      task.completed
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-[#CDBAA8]"
                    }`}
                  >
                    {task.completed && <CheckCircle2 size={17} />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`break-words text-sm font-semibold ${
                        task.completed ? "line-through opacity-60" : ""
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className={`mt-1 whitespace-pre-wrap break-words text-xs ${muted}`}>
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
                          isOverdue
                            ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                            : isDueToday
                              ? "bg-[#EFE0D1] text-[#754B32] dark:bg-[#443226] dark:text-[#E7C4A5]"
                              : "bg-[#F3EADF] text-[#806C5A] dark:bg-[#302820] dark:text-[#C5B09C]"
                        }`}
                      >
                        {task.completed
                          ? "Completed"
                          : isOverdue
                            ? "Overdue"
                            : isDueToday
                              ? "Due today"
                              : formatDate(task.planned_for)}
                      </span>
                      <span className={`text-[10px] ${muted}`}>
                        {task.estimated_minutes || "Not set"} min planned
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Delete task"
                    onClick={() => void remove(task.id)}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 size={16} />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function AcademicsLearning({ module }: Props) {
  const heading = headings[module];

  return (
    <div className="space-y-6">
      <PageHeader
        title={heading.title}
        description={heading.description}
      />

      {module === "assignments" && <Assignments />}
      {module === "timetable" && <Timetable />}
      {module === "exams" && <ExamPreparation />}
      {module === "question-bank" && <QuestionBank />}
      {module === "attendance" && <Attendance />}
      {module === "study-planner" && <StudyPlanner />}
    </div>
  );
}