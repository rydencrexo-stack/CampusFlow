
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  Users,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

const modules = [
  {
    title: "Notes & PDF Library",
    description: "Upload, manage and publish academic notes.",
    icon: FileText,
    path: "/faculty/notes",
  },
  {
    title: "Assignments",
    description: "Create assignments, set deadlines and review submissions.",
    icon: ClipboardList,
    path: "/faculty/assignments",
  },
  {
    title: "Attendance",
    description: "Record and manage student attendance.",
    icon: Users,
    path: "/faculty/attendance",
  },
  {
    title: "Timetable",
    description: "Manage your assigned cohort timetable.",
    icon: CalendarDays,
    path: "/faculty/timetable",
  },
  {
    title: "Question Bank",
    description: "Create and manage academic questions.",
    icon: BookOpen,
    path: "/faculty/question-bank",
  },
  {
    title: "Exam Resources",
    description: "Upload previous papers and study materials.",
    icon: GraduationCap,
    path: "/faculty/exam-resources",
  },
];

export default function FacultyWorkspace() {
  const { profile } = useAuth();

  const name = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .join(" ") || "Faculty";

  return (
    <main className="min-h-screen bg-[#F5EFE7] px-4 py-8 text-[#35251E] dark:bg-[#151311] dark:text-[#F5EDE4] sm:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
            CAMPUSFLOW · FACULTY PORTAL
          </p>
          <h1 className="mt-3 text-3xl font-bold">
            Welcome, {name}
          </h1>
          <p className="mt-2 text-sm text-[#927E6D] dark:text-[#B2A092]">
            Your academic teaching and management workspace.
          </p>
        </header>

        <section className="rounded-3xl bg-[#422C24] p-7 text-[#F9EDE0] sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E0B895]">
            FACULTY WORKSPACE
          </p>
          <h2 className="mt-3 text-2xl font-bold">
            Teach. Manage. Inspire.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#E0CBB7]">
            Manage learning materials, assignments, student submissions
            and academic activities for your assigned subjects.
          </p>
        </section>

        <section>
          <h2 className="mb-4 text-lg font-bold">Academic modules</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {modules.map((module) => {
              const Icon = module.icon;

              return (
                <Link
                  key={module.path}
                  to={module.path}
                  className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 transition hover:-translate-y-1 hover:border-[#B68B6D] hover:shadow-lg dark:border-[#3B3029] dark:bg-[#211D19]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0E2D3] text-[#8F5738] dark:bg-[#3B2D23] dark:text-[#E5B28E]">
                    <Icon size={21} />
                  </div>
                  <h3 className="mt-5 font-bold">{module.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#927E6D] dark:text-[#B2A092]">
                    {module.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
