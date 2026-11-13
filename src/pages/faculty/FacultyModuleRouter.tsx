
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  Users,
} from "lucide-react";
import FacultyAssignments from "./FacultyAssignments";

const facultyModules = {
  notes: {
    title: "Notes & PDF Library",
    description: "Upload and publish learning materials for assigned cohorts.",
    icon: FileText,
  },
  assignments: {
    title: "Assignments",
    description: "Create assignments, set deadlines and review student submissions.",
    icon: ClipboardList,
  },
  attendance: {
    title: "Attendance",
    description: "Record and manage attendance for assigned cohorts.",
    icon: Users,
  },
  timetable: {
    title: "Timetable",
    description: "Manage the timetable for your assigned cohorts.",
    icon: CalendarDays,
  },
  "question-bank": {
    title: "Question Bank",
    description: "Create and manage questions for assigned subjects.",
    icon: BookOpen,
  },
  "exam-resources": {
    title: "Exam Resources",
    description: "Upload previous papers and other examination resources.",
    icon: GraduationCap,
  },
} as const;

export default function FacultyModuleRouter() {
  const { module } = useParams();

  if (module === "assignments") {
    return <FacultyAssignments />;
  }

  const selected =
    module && module in facultyModules
      ? facultyModules[module as keyof typeof facultyModules]
      : null;

  const Icon = selected?.icon ?? BookOpen;

  return (
    <main className="min-h-screen bg-[#F5EFE7] px-4 py-8 text-[#35251E] dark:bg-[#151311] dark:text-[#F5EDE4] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/faculty"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#94684C] hover:text-[#68442F]"
        >
          <ArrowLeft size={16} />
          Faculty workspace
        </Link>

        <section className="mt-6 rounded-3xl border border-[#E6D9CC] bg-[#FCF8F2] p-7 dark:border-[#3B3029] dark:bg-[#211D19]">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0E2D3] text-[#8F5738] dark:bg-[#3B2D23] dark:text-[#E5B28E]">
            <Icon size={23} />
          </div>

          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
            CAMPUSFLOW · FACULTY PORTAL
          </p>
          <h1 className="mt-2 text-2xl font-bold">
            {selected?.title ?? "Faculty module not found"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#927E6D] dark:text-[#B2A092]">
            {selected?.description ?? "This faculty module does not exist."}
          </p>

          <div className="mt-6 rounded-xl bg-[#F3EAE1] p-4 text-sm text-[#765A48] dark:bg-[#30251D] dark:text-[#D5B99F]">
            {selected
              ? "This module is registered in the faculty portal. Its working features will be added here without changing App.tsx."
              : "Return to the faculty workspace and choose an available module."}
          </div>
        </section>
      </div>
    </main>
  );
}
