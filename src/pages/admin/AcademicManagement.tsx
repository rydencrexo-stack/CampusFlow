import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  Users,
  UserPlus,
  ShieldCheck,
  Plus,
  RefreshCw,
  Search,
  Loader2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";

type Tab =
  | "programs"
  | "sessions"
  | "semesters"
  | "cohorts"
  | "subjects"
  | "faculty"
  | "enrolments";

type Program = {
  id: string;
  course_code: string;
  display_name: string;
  description: string | null;
  is_active: boolean;
};

type Session = {
  id: string;
  session_name: string;
  starts_on: string;
  ends_on: string;
  is_active: boolean;
};

type Semester = {
  id: string;
  program_id: string;
  semester_number: number;
  semester_name: string;
  is_active: boolean;
};

type Cohort = {
  id: string;
  program_id: string;
  semester_id: string;
  session_id: string;
  division: string;
  cohort_code: string;
  is_active: boolean;
};

type Subject = {
  id: string;
  program_id: string;
  semester_id: string;
  subject_code: string;
  subject_name: string;
  description: string | null;
  is_active: boolean;
};

type Faculty = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  account_status: string;
};

type Student = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  course: string | null;
  academic_year: string | null;
  verification_status: string;
  account_status: string;
};

type Assignment = {
  id: string;
  faculty_id: string;
  subject_id: string;
  cohort_id: string;
  can_manage_notes: boolean;
  can_manage_assignments: boolean;
  can_manage_attendance: boolean;
  can_manage_timetable: boolean;
  can_manage_question_bank: boolean;
  can_manage_exam_material: boolean;
  is_active: boolean;
};

type Enrolment = {
  id: string;
  student_id: string;
  cohort_id: string;
  enrolment_status: string;
  enrolled_at: string;
};

const tabs: { id: Tab; label: string; icon: typeof BookOpen }[] = [
  { id: "programs", label: "Programmes", icon: GraduationCap },
  { id: "sessions", label: "Sessions", icon: CalendarDays },
  { id: "semesters", label: "Semesters", icon: BookOpen },
  { id: "cohorts", label: "Cohorts", icon: Users },
  { id: "subjects", label: "Subjects", icon: BookOpen },
  { id: "faculty", label: "Faculty", icon: ShieldCheck },
  { id: "enrolments", label: "Enrolments", icon: UserPlus },
];

const permissionFields = [
  ["can_manage_notes", "Manage notes"],
  ["can_manage_assignments", "Manage assignments"],
  ["can_manage_attendance", "Manage attendance"],
  ["can_manage_timetable", "Manage timetable"],
  ["can_manage_question_bank", "Manage question bank"],
  ["can_manage_exam_material", "Manage exam material"],
] as const;

const inputClass =
  "w-full rounded-xl border border-[#E8DFD2] bg-white px-3 py-2.5 text-sm text-[#392D29] outline-none transition focus:border-[#956C5C] focus:ring-2 focus:ring-[#956C5C]/10";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#70483E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#58372F] disabled:cursor-not-allowed disabled:opacity-50";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-[#74645A]">{label}</span>
      {children}
    </label>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#DCCFC0] bg-[#FBF8F3] px-5 py-12 text-center text-sm text-[#88796F]">
      {message}
    </div>
  );
}

export default function AcademicManagement() {
  const { user, profile } = useAuth();

  const [tab, setTab] = useState<Tab>("programs");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [programs, setPrograms] = useState<Program[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [enrolments, setEnrolments] = useState<Enrolment[]>([]);

  const [form, setForm] = useState<Record<string, string>>({});
  const [permissions, setPermissions] = useState<Record<string, boolean>>({
    can_manage_notes: true,
    can_manage_assignments: false,
    can_manage_attendance: false,
    can_manage_timetable: false,
    can_manage_question_bank: false,
    can_manage_exam_material: false,
  });

  const isCentralAdmin =
    profile?.role === "admin" &&
    profile?.is_primary_admin === true &&
    profile?.account_status === "active";

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        supabase.from("academic_programs").select("*").order("course_code"),
        supabase.from("academic_sessions").select("*").order("starts_on", { ascending: false }),
        supabase.from("academic_semesters").select("*").order("semester_number"),
        supabase.from("academic_cohorts").select("*").order("cohort_code"),
        supabase.from("academic_subjects").select("*").order("subject_code"),
        supabase
          .from("profiles")
          .select("id, first_name, last_name, email, account_status")
          .eq("role", "faculty")
          .order("first_name"),
        supabase
          .from("profiles")
          .select("id, first_name, last_name, email, course, academic_year, verification_status, account_status")
          .eq("role", "student")
          .order("first_name"),
        supabase.from("academic_faculty_assignments").select("*").order("assigned_at", { ascending: false }),
        supabase.from("academic_enrolments").select("*").order("enrolled_at", { ascending: false }),
      ]);

      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;

      setPrograms((results[0].data ?? []) as Program[]);
      setSessions((results[1].data ?? []) as Session[]);
      setSemesters((results[2].data ?? []) as Semester[]);
      setCohorts((results[3].data ?? []) as Cohort[]);
      setSubjects((results[4].data ?? []) as Subject[]);
      setFaculty((results[5].data ?? []) as Faculty[]);
      setStudents((results[6].data ?? []) as Student[]);
      setAssignments((results[7].data ?? []) as Assignment[]);
      setEnrolments((results[8].data ?? []) as Enrolment[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load academic data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isCentralAdmin) void loadData();
    else setLoading(false);
  }, [isCentralAdmin, loadData]);

  const filteredPrograms = useMemo(
    () => programs.filter((item) =>
      `${item.course_code} ${item.display_name}`.toLowerCase().includes(search.toLowerCase())
    ),
    [programs, search]
  );

  const filteredSubjects = useMemo(
    () => subjects.filter((item) =>
      `${item.subject_code} ${item.subject_name}`.toLowerCase().includes(search.toLowerCase())
    ),
    [subjects, search]
  );

  function notify(message: string) {
    setSuccess(message);
    setError("");
    window.setTimeout(() => setSuccess(""), 3500);
  }

  function updateForm(key: string, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveAction(action: () => Promise<void>, message: string) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await action();
      setForm({});
      await loadData();
      notify(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The operation failed.");
    } finally {
      setSaving(false);
    }
  }

  async function addProgram() {
    if (!form.course_code || !form.display_name) {
      setError("Enter a programme code and display name.");
      return;
    }

    await saveAction(async () => {
      const { error } = await supabase.from("academic_programs").insert({
        course_code: form.course_code,
        display_name: form.display_name,
        description: form.description || null,
        created_by: user?.id,
      });
      if (error) throw error;
    }, "Programme created.");
  }

  async function addSession() {
    if (!form.session_name || !form.starts_on || !form.ends_on) {
      setError("Complete all session fields.");
      return;
    }

    if (form.ends_on < form.starts_on) {
      setError("The session end date must be after its start date.");
      return;
    }

    await saveAction(async () => {
      const { error } = await supabase.from("academic_sessions").insert({
        session_name: form.session_name,
        starts_on: form.starts_on,
        ends_on: form.ends_on,
        is_active: false,
        created_by: user?.id,
      });
      if (error) throw error;
    }, "Academic session created.");
  }

  async function addSemester() {
    if (!form.program_id || !form.semester_number) {
      setError("Select a programme and semester number.");
      return;
    }

    const number = Number(form.semester_number);

    await saveAction(async () => {
      const { error } = await supabase.from("academic_semesters").insert({
        program_id: form.program_id,
        semester_number: number,
        semester_name: `Semester ${number}`,
      });
      if (error) throw error;
    }, "Semester created.");
  }

  async function addCohort() {
    if (!form.program_id || !form.semester_id || !form.session_id || !form.division) {
      setError("Complete all cohort fields.");
      return;
    }

    const program = programs.find((item) => item.id === form.program_id);
    const semester = semesters.find((item) => item.id === form.semester_id);
    const session = sessions.find((item) => item.id === form.session_id);

    if (!program || !semester || !session) {
      setError("Invalid programme, semester or session.");
      return;
    }

    if (semester.program_id !== program.id) {
      setError("The semester does not belong to the selected programme.");
      return;
    }

    await saveAction(async () => {
      const { error } = await supabase.from("academic_cohorts").insert({
        program_id: program.id,
        semester_id: semester.id,
        session_id: session.id,
        division: form.division.trim().toUpperCase(),
        cohort_code: `${program.course_code}-SEM${semester.semester_number}-${form.division.trim().toUpperCase()}-${session.session_name}`,
        created_by: user?.id,
      });
      if (error) throw error;
    }, "Cohort created.");
  }

  async function addSubject() {
    if (!form.program_id || !form.semester_id || !form.subject_code || !form.subject_name) {
      setError("Complete all subject fields.");
      return;
    }

    const semester = semesters.find((item) => item.id === form.semester_id);
    if (!semester || semester.program_id !== form.program_id) {
      setError("Choose a semester belonging to the selected programme.");
      return;
    }

    await saveAction(async () => {
      const { error } = await supabase.from("academic_subjects").insert({
        program_id: form.program_id,
        semester_id: form.semester_id,
        subject_code: form.subject_code.trim().toUpperCase(),
        subject_name: form.subject_name.trim(),
        description: form.description || null,
        created_by: user?.id,
      });
      if (error) throw error;
    }, "Subject created.");
  }

  async function toggleRecord(
    table: "academic_programs" | "academic_sessions" | "academic_semesters" | "academic_cohorts" | "academic_subjects",
    id: string,
    active: boolean
  ) {
    await saveAction(async () => {
      const { error } = await supabase.from(table).update({ is_active: !active }).eq("id", id);
      if (error) throw error;
    }, active ? "Record deactivated." : "Record activated.");
  }

  async function assignFaculty() {
    if (!form.faculty_id || !form.subject_id || !form.cohort_id || !user?.id) {
      setError("Select a faculty member, subject and cohort.");
      return;
    }

    const subject = subjects.find((item) => item.id === form.subject_id);
    const cohort = cohorts.find((item) => item.id === form.cohort_id);

    if (!subject || !cohort || subject.program_id !== cohort.program_id || subject.semester_id !== cohort.semester_id) {
      setError("The selected subject and cohort must belong to the same programme and semester.");
      return;
    }

    await saveAction(async () => {
      const payload = Object.fromEntries(permissionFields.map(([key]) => [key, permissions[key]]));
      const { error } = await supabase.from("academic_faculty_assignments").upsert(
        {
          faculty_id: form.faculty_id,
          subject_id: form.subject_id,
          cohort_id: form.cohort_id,
          assigned_by: user.id,
          is_active: true,
          ...payload,
        },
        { onConflict: "faculty_id,subject_id,cohort_id" }
      );
      if (error) throw error;
    }, "Faculty assignment saved.");
  }

  async function toggleAssignment(item: Assignment) {
    await saveAction(async () => {
      const { error } = await supabase
        .from("academic_faculty_assignments")
        .update({ is_active: !item.is_active })
        .eq("id", item.id);
      if (error) throw error;
    }, item.is_active ? "Faculty assignment deactivated." : "Faculty assignment activated.");
  }

  async function enrolStudent() {
    if (!form.student_id || !form.enrolment_cohort_id || !user?.id) {
      setError("Select a student and cohort.");
      return;
    }

    const student = students.find((item) => item.id === form.student_id);
    const cohort = cohorts.find((item) => item.id === form.enrolment_cohort_id);
    const program = cohort && programs.find((item) => item.id === cohort.program_id);

    if (!student || !cohort || !program) {
      setError("Invalid student or cohort selection.");
      return;
    }

    if (
      student.verification_status !== "verified" ||
      student.account_status !== "active"
    ) {
      setError("Only verified students with active accounts can be enrolled.");
      return;
    }

    if (
      student.course !== program.course_code &&
      !(student.course === "Other" && program.course_code === "Other")
    ) {
      setError("The student's registered course does not match this cohort.");
      return;
    }

    await saveAction(async () => {
      const { error } = await supabase.from("academic_enrolments").insert({
        student_id: form.student_id,
        cohort_id: form.enrolment_cohort_id,
        enrolment_status: "active",
        assigned_by: user.id,
      });
      if (error) throw error;
    }, "Student enrolled successfully.");
  }

  function programName(id: string) {
    return programs.find((item) => item.id === id)?.display_name ?? "Unknown programme";
  }

  function semesterName(id: string) {
    return semesters.find((item) => item.id === id)?.semester_name ?? "Unknown semester";
  }

  function cohortName(id: string) {
    return cohorts.find((item) => item.id === id)?.cohort_code ?? "Unknown cohort";
  }

  function subjectName(id: string) {
    const item = subjects.find((subject) => subject.id === id);
    return item ? `${item.subject_code} — ${item.subject_name}` : "Unknown subject";
  }

  function facultyName(id: string) {
    const item = faculty.find((member) => member.id === id);
    return item ? `${item.first_name} ${item.last_name}` : "Unknown faculty";
  }

  function studentName(id: string) {
    const item = students.find((student) => student.id === id);
    return item ? `${item.first_name} ${item.last_name}` : "Unknown student";
  }

  if (!isCentralAdmin) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        Access denied. Academic Management is restricted to the active Central Administrator.
      </div>
    );
  }

  const activeCounts = [
    programs.filter((item) => item.is_active).length,
    subjects.filter((item) => item.is_active).length,
    faculty.filter((item) => item.account_status === "active").length,
    enrolments.filter((item) => item.enrolment_status === "active").length,
  ];

  return (
    <div className="min-h-full space-y-6 bg-[#F8F5EF] p-3 text-[#392D29] sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#987A68]">
            Central Administration
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Academic Management
          </h1>
          <p className="mt-1 text-sm text-[#82736A]">
            Manage programmes, academic structure, student enrolments and faculty access.
          </p>
        </div>

        <button onClick={() => void loadData()} className={buttonClass} disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh data
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {success}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Active programmes", activeCounts[0], GraduationCap],
          ["Active subjects", activeCounts[1], BookOpen],
          ["Active faculty accounts", activeCounts[2], Users],
          ["Active enrolments", activeCounts[3], UserPlus],
        ].map(([label, value, Icon]) => {
          const Symbol = Icon as typeof BookOpen;
          return (
            <div key={String(label)} className="rounded-2xl border border-[#EAE1D6] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#8B7B70]">{String(label)}</span>
                <Symbol size={18} className="text-[#9A7565]" />
              </div>
              <p className="mt-3 text-2xl font-bold">{String(value)}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#EAE1D6] bg-white p-2 shadow-sm">
        <div className="flex gap-1 overflow-x-auto pb-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setSearch("");
                  setError("");
                }}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  tab === item.id
                    ? "bg-[#70483E] text-white"
                    : "text-[#7C6D63] hover:bg-[#F6F0E8]"
                }`}
              >
                <Icon size={15} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-white py-16 text-sm text-[#88796F]">
          <Loader2 size={18} className="animate-spin" />
          Loading academic records...
        </div>
      ) : (
        <>
          {(tab === "programs" || tab === "subjects") && (
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9A8A7F]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${tab}...`}
                className={`${inputClass} pl-9`}
              />
            </div>
          )}

          {tab === "programs" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#EAE1D6] bg-white p-4">
                <h2 className="font-bold">Add programme</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Course code">
                    <select className={inputClass} value={form.course_code ?? ""} onChange={(e) => updateForm("course_code", e.target.value)}>
                      <option value="">Select course</option>
                      {["BMS", "BBA", "BCom", "BSc CS", "BSc IT", "Other"].map((code) => (
                        <option key={code}>{code}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Display name">
                    <input className={inputClass} value={form.display_name ?? ""} onChange={(e) => updateForm("display_name", e.target.value)} placeholder="e.g. Bachelor of Science in Computer Science" />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Description">
                      <input className={inputClass} value={form.description ?? ""} onChange={(e) => updateForm("description", e.target.value)} placeholder="Optional description" />
                    </Field>
                  </div>
                </div>
                <button disabled={saving} onClick={() => void addProgram()} className={`${buttonClass} mt-4`}>
                  <Plus size={16} /> Add programme
                </button>
              </div>

              <div className="space-y-2">
                {filteredPrograms.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE1D6] bg-white p-4">
                    <div>
                      <p className="font-semibold">{item.display_name}</p>
                      <p className="text-xs text-[#8B7B70]">{item.course_code}</p>
                    </div>
                    <button onClick={() => void toggleRecord("academic_programs", item.id, item.is_active)} className="rounded-lg border border-[#EAE1D6] px-3 py-2 text-xs font-semibold">
                      {item.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                ))}
                {filteredPrograms.length === 0 && <EmptyState message="No programmes found." />}
              </div>
            </section>
          )}

          {tab === "sessions" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#EAE1D6] bg-white p-4">
                <h2 className="font-bold">Create academic session</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <Field label="Session name">
                    <input className={inputClass} value={form.session_name ?? ""} onChange={(e) => updateForm("session_name", e.target.value)} placeholder="2027-2028" />
                  </Field>
                  <Field label="Start date">
                    <input type="date" className={inputClass} value={form.starts_on ?? ""} onChange={(e) => updateForm("starts_on", e.target.value)} />
                  </Field>
                  <Field label="End date">
                    <input type="date" className={inputClass} value={form.ends_on ?? ""} onChange={(e) => updateForm("ends_on", e.target.value)} />
                  </Field>
                </div>
                <button disabled={saving} onClick={() => void addSession()} className={`${buttonClass} mt-4`}>
                  <Plus size={16} /> Create session
                </button>
              </div>
              {sessions.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE1D6] bg-white p-4">
                  <div>
                    <p className="font-semibold">{item.session_name}</p>
                    <p className="text-xs text-[#8B7B70]">{item.starts_on} to {item.ends_on}</p>
                  </div>
                  <button onClick={() => void saveAction(async () => {
                    if (!item.is_active) {
                      const { error: deactivateError } = await supabase.from("academic_sessions").update({ is_active: false }).neq("id", item.id);
                      if (deactivateError) throw deactivateError;
                    }
                    const { error: updateError } = await supabase.from("academic_sessions").update({ is_active: !item.is_active }).eq("id", item.id);
                    if (updateError) throw updateError;
                  }, item.is_active ? "Session deactivated." : "Session activated.")} className="rounded-lg border border-[#EAE1D6] px-3 py-2 text-xs font-semibold">
                    {item.is_active ? "Deactivate" : "Make active"}
                  </button>
                </div>
              ))}
              {sessions.length === 0 && <EmptyState message="No academic sessions created." />}
            </section>
          )}

          {tab === "semesters" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#EAE1D6] bg-white p-4">
                <h2 className="font-bold">Add semester</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Programme">
                    <select className={inputClass} value={form.program_id ?? ""} onChange={(e) => updateForm("program_id", e.target.value)}>
                      <option value="">Select programme</option>
                      {programs.map((item) => <option key={item.id} value={item.id}>{item.display_name}</option>)}
                    </select>
                  </Field>
                  <Field label="Semester number">
                    <select className={inputClass} value={form.semester_number ?? ""} onChange={(e) => updateForm("semester_number", e.target.value)}>
                      <option value="">Select semester</option>
                      {[1, 2, 3, 4, 5, 6].map((number) => <option key={number} value={number}>Semester {number}</option>)}
                    </select>
                  </Field>
                </div>
                <button disabled={saving} onClick={() => void addSemester()} className={`${buttonClass} mt-4`}>
                  <Plus size={16} /> Add semester
                </button>
              </div>
              {semesters.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-xl border border-[#EAE1D6] bg-white p-4">
                  <div>
                    <p className="font-semibold">{programName(item.program_id)}</p>
                    <p className="text-xs text-[#8B7B70]">{item.semester_name}</p>
                  </div>
                  <button onClick={() => void toggleRecord("academic_semesters", item.id, item.is_active)} className="rounded-lg border border-[#EAE1D6] px-3 py-2 text-xs font-semibold">
                    {item.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              ))}
              {semesters.length === 0 && <EmptyState message="No semesters found." />}
            </section>
          )}

          {tab === "cohorts" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#EAE1D6] bg-white p-4">
                <h2 className="font-bold">Create cohort / division</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Programme">
                    <select className={inputClass} value={form.program_id ?? ""} onChange={(e) => updateForm("program_id", e.target.value)}>
                      <option value="">Select programme</option>
                      {programs.map((item) => <option key={item.id} value={item.id}>{item.display_name}</option>)}
                    </select>
                  </Field>
                  <Field label="Semester">
                    <select className={inputClass} value={form.semester_id ?? ""} onChange={(e) => updateForm("semester_id", e.target.value)}>
                      <option value="">Select semester</option>
                      {semesters.filter((item) => item.program_id === form.program_id).map((item) => <option key={item.id} value={item.id}>{item.semester_name}</option>)}
                    </select>
                  </Field>
                  <Field label="Academic session">
                    <select className={inputClass} value={form.session_id ?? ""} onChange={(e) => updateForm("session_id", e.target.value)}>
                      <option value="">Select session</option>
                      {sessions.map((item) => <option key={item.id} value={item.id}>{item.session_name}</option>)}
                    </select>
                  </Field>
                  <Field label="Division">
                    <input className={inputClass} value={form.division ?? ""} onChange={(e) => updateForm("division", e.target.value)} placeholder="A" maxLength={10} />
                  </Field>
                </div>
                <button disabled={saving} onClick={() => void addCohort()} className={`${buttonClass} mt-4`}>
                  <Plus size={16} /> Create cohort
                </button>
              </div>
              {cohorts.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE1D6] bg-white p-4">
                  <div>
                    <p className="font-semibold">{item.cohort_code}</p>
                    <p className="text-xs text-[#8B7B70]">{programName(item.program_id)} · {semesterName(item.semester_id)}</p>
                  </div>
                  <button onClick={() => void toggleRecord("academic_cohorts", item.id, item.is_active)} className="rounded-lg border border-[#EAE1D6] px-3 py-2 text-xs font-semibold">
                    {item.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              ))}
              {cohorts.length === 0 && <EmptyState message="No cohorts found." />}
            </section>
          )}

          {tab === "subjects" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#EAE1D6] bg-white p-4">
                <h2 className="font-bold">Add subject</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Programme">
                    <select className={inputClass} value={form.program_id ?? ""} onChange={(e) => updateForm("program_id", e.target.value)}>
                      <option value="">Select programme</option>
                      {programs.map((item) => <option key={item.id} value={item.id}>{item.display_name}</option>)}
                    </select>
                  </Field>
                  <Field label="Semester">
                    <select className={inputClass} value={form.semester_id ?? ""} onChange={(e) => updateForm("semester_id", e.target.value)}>
                      <option value="">Select semester</option>
                      {semesters.filter((item) => item.program_id === form.program_id).map((item) => <option key={item.id} value={item.id}>{item.semester_name}</option>)}
                    </select>
                  </Field>
                  <Field label="Subject code">
                    <input className={inputClass} value={form.subject_code ?? ""} onChange={(e) => updateForm("subject_code", e.target.value)} placeholder="CS-S2-DAA" />
                  </Field>
                  <Field label="Subject name">
                    <input className={inputClass} value={form.subject_name ?? ""} onChange={(e) => updateForm("subject_name", e.target.value)} placeholder="Design and Analysis of Algorithms" />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Description">
                      <input className={inputClass} value={form.description ?? ""} onChange={(e) => updateForm("description", e.target.value)} placeholder="Optional subject description" />
                    </Field>
                  </div>
                </div>
                <button disabled={saving} onClick={() => void addSubject()} className={`${buttonClass} mt-4`}>
                  <Plus size={16} /> Add subject
                </button>
              </div>
              {filteredSubjects.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE1D6] bg-white p-4">
                  <div>
                    <p className="font-semibold">{item.subject_name}</p>
                    <p className="text-xs text-[#8B7B70]">{item.subject_code} · {programName(item.program_id)} · {semesterName(item.semester_id)}</p>
                  </div>
                  <button onClick={() => void toggleRecord("academic_subjects", item.id, item.is_active)} className="rounded-lg border border-[#EAE1D6] px-3 py-2 text-xs font-semibold">
                    {item.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              ))}
              {filteredSubjects.length === 0 && <EmptyState message="No subjects found." />}
            </section>
          )}

          {tab === "faculty" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#EAE1D6] bg-white p-4">
                <h2 className="font-bold">Assign faculty to a subject</h2>
                <p className="mt-1 text-xs text-[#8B7B70]">Only active faculty accounts can receive active assignments.</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Faculty member">
                    <select className={inputClass} value={form.faculty_id ?? ""} onChange={(e) => updateForm("faculty_id", e.target.value)}>
                      <option value="">Select faculty</option>
                      {faculty.filter((item) => item.account_status === "active").map((item) => <option key={item.id} value={item.id}>{item.first_name} {item.last_name} · {item.email}</option>)}
                    </select>
                  </Field>
                  <Field label="Subject">
                    <select className={inputClass} value={form.subject_id ?? ""} onChange={(e) => updateForm("subject_id", e.target.value)}>
                      <option value="">Select subject</option>
                      {subjects.filter((item) => item.is_active).map((item) => <option key={item.id} value={item.id}>{item.subject_code} — {item.subject_name}</option>)}
                    </select>
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Cohort / division">
                      <select className={inputClass} value={form.cohort_id ?? ""} onChange={(e) => updateForm("cohort_id", e.target.value)}>
                        <option value="">Select cohort</option>
                        {cohorts.filter((item) => item.is_active).map((item) => <option key={item.id} value={item.id}>{item.cohort_code}</option>)}
                      </select>
                    </Field>
                  </div>
                </div>

                <div className="mt-5 rounded-xl bg-[#FAF6F0] p-4">
                  <h3 className="text-sm font-bold">Faculty permissions</h3>
                  <p className="mt-1 text-xs text-[#8B7B70]">Enable only the actions this faculty member is responsible for.</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {permissionFields.map(([key, label]) => (
                      <label key={key} className="flex items-center gap-3 rounded-lg border border-[#E9DED2] bg-white p-3 text-sm">
                        <input
                          type="checkbox"
                          checked={permissions[key]}
                          onChange={(e) => setPermissions((current) => ({ ...current, [key]: e.target.checked }))}
                          className="h-4 w-4 accent-[#70483E]"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>

                <button disabled={saving} onClick={() => void assignFaculty()} className={`${buttonClass} mt-4`}>
                  <ShieldCheck size={16} /> Save faculty assignment
                </button>
              </div>

              <h2 className="font-bold">Existing assignments</h2>
              {assignments.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#EAE1D6] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{facultyName(item.faculty_id)}</p>
                      <p className="mt-1 text-xs text-[#8B7B70]">{subjectName(item.subject_id)}</p>
                      <p className="text-xs text-[#8B7B70]">{cohortName(item.cohort_id)}</p>
                    </div>
                    <button onClick={() => void toggleAssignment(item)} className="rounded-lg border border-[#EAE1D6] px-3 py-2 text-xs font-semibold">
                      {item.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {permissionFields.map(([key, label]) => (
                      <span key={key} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${item[key] ? "bg-[#E8F1E8] text-[#426747]" : "bg-[#F2EFEB] text-[#93867C]"}`}>
                        {label}: {item[key] ? "Yes" : "No"}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {assignments.length === 0 && <EmptyState message="No faculty assignments found." />}
            </section>
          )}

          {tab === "enrolments" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-[#EAE1D6] bg-white p-4">
                <h2 className="font-bold">Enrol student into a cohort</h2>
                <p className="mt-1 text-xs text-[#8B7B70]">Only verified students with active accounts can be enrolled.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Student">
                    <select className={inputClass} value={form.student_id ?? ""} onChange={(e) => updateForm("student_id", e.target.value)}>
                      <option value="">Select student</option>
                      {students.filter((item) => item.account_status === "active" && item.verification_status === "verified").map((item) => <option key={item.id} value={item.id}>{item.first_name} {item.last_name} · {item.course} · {item.academic_year}</option>)}
                    </select>
                  </Field>
                  <Field label="Cohort">
                    <select className={inputClass} value={form.enrolment_cohort_id ?? ""} onChange={(e) => updateForm("enrolment_cohort_id", e.target.value)}>
                      <option value="">Select cohort</option>
                      {cohorts.filter((item) => item.is_active).map((item) => <option key={item.id} value={item.id}>{item.cohort_code}</option>)}
                    </select>
                  </Field>
                </div>
                <button disabled={saving} onClick={() => void enrolStudent()} className={`${buttonClass} mt-4`}>
                  <UserPlus size={16} /> Enrol student
                </button>
              </div>

              <h2 className="font-bold">Student enrolments</h2>
              {enrolments.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE1D6] bg-white p-4">
                  <div>
                    <p className="font-semibold">{studentName(item.student_id)}</p>
                    <p className="text-xs text-[#8B7B70]">{cohortName(item.cohort_id)}</p>
                    <p className="text-xs text-[#8B7B70]">Enrolled {new Date(item.enrolled_at).toLocaleDateString("en-IN")}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.enrolment_status === "active" ? "bg-[#E8F1E8] text-[#426747]" : "bg-[#F2EFEB] text-[#93867C]"}`}>
                    {item.enrolment_status}
                  </span>
                </div>
              ))}
              {enrolments.length === 0 && <EmptyState message="No student enrolments found." />}
            </section>
          )}
        </>
      )}

      <p className="pb-4 text-center text-[11px] text-[#A09186]">
        Academic access is enforced by Supabase Row Level Security and database validation.
      </p>
    </div>
  );
}