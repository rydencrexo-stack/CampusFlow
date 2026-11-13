
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  FileText,
  LoaderCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

type Education = {
  degree: string;
  institution: string;
  year: string;
  grade: string;
};

type Project = {
  name: string;
  description: string;
  technologies: string;
};

type Certification = {
  name: string;
  issuer: string;
  year: string;
};

type Experience = {
  role: string;
  organization: string;
  duration: string;
  description: string;
};

type ResumeData = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  education: Education[];
  skills: string[];
  projects: Project[];
  certifications: Certification[];
  experience: Experience[];
  achievements: string[];
};

const emptyResume: ResumeData = {
  fullName: "",
  email: "",
  phone: "",
  location: "",
  headline: "",
  summary: "",
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  experience: [],
  achievements: [],
};

const inputClass =
  "w-full rounded-xl border border-[#E7DACC] bg-white px-4 py-3 text-sm text-[#38271F] outline-none transition focus:border-[#95664B] dark:border-[#49382E] dark:bg-[#211D19] dark:text-[#F4E9DE]";

const sectionClass =
  "rounded-2xl border border-[#E9DED2] bg-white p-5 shadow-sm dark:border-[#40332B] dark:bg-[#211D19]";

type SaveStatus = "saved" | "saving" | "error";

export default function ResumeBuilder() {
  const { user, profile } = useAuth();
  const userId = user?.id;

  const [resume, setResume] = useState<ResumeData>(emptyResume);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [saveError, setSaveError] = useState("");
  const [newSkill, setNewSkill] = useState("");

  const skipNextSave = useRef(true);
  const saveRevision = useRef(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  // Load the user's resume once. Profile object changes must not
  // overwrite text that the student is currently editing.
  useEffect(() => {
    let cancelled = false;

    async function loadResume() {
      if (!userId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setReady(false);

      const { data, error } = await supabase
        .from("student_career_profiles")
        .select("resume_data")
        .eq("user_id", userId)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setSaveError(error.message);
        setSaveStatus("error");
        setResume({
          ...emptyResume,
          fullName: [
            profile?.first_name,
            profile?.middle_name,
            profile?.last_name,
          ].filter(Boolean).join(" "),
          email: user?.email || "",
          phone: profile?.phone || "",
        });
      } else {
        const saved = data?.resume_data as
          | Partial<ResumeData>
          | null;

        setResume({
          ...emptyResume,
          fullName: [
            profile?.first_name,
            profile?.middle_name,
            profile?.last_name,
          ].filter(Boolean).join(" "),
          email: user?.email || "",
          phone: profile?.phone || "",
          ...(saved || {}),
        });
      }

      skipNextSave.current = true;
      setReady(true);
      setLoading(false);
    }

    void loadResume();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Canva-style autosave. A save starts only after the user
  // pauses typing. Saves are queued to prevent older data
  // from overwriting newer edits.
  useEffect(() => {
    if (!ready || !userId) return;

    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }

    const revision = ++saveRevision.current;
    const snapshot = resume;

    setSaveStatus("saving");
    setSaveError("");

    const timeout = window.setTimeout(() => {
      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(async () => {
          try {
            const { error } = await supabase
              .from("student_career_profiles")
              .upsert(
                {
                  user_id: userId,
                  resume_data: snapshot,
                  updated_at: new Date().toISOString(),
                },
                { onConflict: "user_id" },
              );

            if (revision !== saveRevision.current) return;

            if (error) {
              setSaveStatus("error");
              setSaveError(error.message);
            } else {
              setSaveStatus("saved");
              setSaveError("");
            }
          } catch (error) {
            if (revision !== saveRevision.current) return;

            setSaveStatus("error");
            setSaveError(
              error instanceof Error
                ? error.message
                : "Unable to save your resume.",
            );
          }
        });
    }, 900);

    return () => window.clearTimeout(timeout);
  }, [resume, ready, userId]);

  function update<K extends keyof ResumeData>(
    key: K,
    value: ResumeData[K],
  ) {
    setResume((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function addItem<K extends
    | "education"
    | "projects"
    | "certifications"
    | "experience">(
    key: K,
    item: ResumeData[K][number],
  ) {
    setResume((previous) => ({
      ...previous,
      [key]: [...previous[key], item],
    }));
  }

  function removeItem<K extends
    | "education"
    | "projects"
    | "certifications"
    | "experience">(
    key: K,
    index: number,
  ) {
    setResume((previous) => ({
      ...previous,
      [key]: previous[key].filter((_, i) => i !== index),
    }));
  }

  function updateItem<
    K extends "education" | "projects" | "certifications" | "experience"
  >(
    key: K,
    index: number,
    field: keyof ResumeData[K][number],
    value: string,
  ) {
    setResume((previous) => ({
      ...previous,
      [key]: previous[key].map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function addSkill() {
    const skill = newSkill.trim();
    if (!skill) return;

    update("skills", [...resume.skills, skill]);
    setNewSkill("");
  }

  function exportPDF() {
    window.print();
  }

  function generateSummary() {
    setSaveError(
      "AI summary generation will be available after the career AI service is configured.",
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoaderCircle
          className="animate-spin text-[#95664B]"
          size={28}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#987F6C]"
          >
            <ArrowLeft size={15} /> Back
          </button>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#EFE3D7] p-3 text-[#704B37]">
              <FileText size={25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#38271F] dark:text-[#F4E9DE]">
                AI Resume Builder
              </h1>
              <p className="text-sm text-[#987F6C]">
                Build and manage your professional resume.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs font-medium">
            {saveStatus === "saving" && (
              <span className="flex items-center gap-2 text-[#95664B]">
                <LoaderCircle size={14} className="animate-spin" />
                Saving changes...
              </span>
            )}
            {saveStatus === "saved" && (
              <span className="text-green-700 dark:text-green-400">
                All changes saved
              </span>
            )}
            {saveStatus === "error" && (
              <span className="text-red-600">
                Save failed
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={exportPDF}
            className="flex items-center gap-2 rounded-xl border border-[#DCCABB] px-4 py-3 text-sm font-semibold text-[#704B37] dark:text-[#E8D5C4]"
          >
            <Download size={16} /> Export PDF
          </button>
        </div>
      </div>

      {saveError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {saveError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <section className={sectionClass}>
            <h2 className="mb-4 text-lg font-bold">
              Personal Information
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className={inputClass}
                placeholder="Full name"
                value={resume.fullName}
                onChange={(e) => update("fullName", e.target.value)}
              />
              <input
                className={inputClass}
                placeholder="Email address"
                value={resume.email}
                onChange={(e) => update("email", e.target.value)}
              />
              <input
                className={inputClass}
                placeholder="Phone number"
                value={resume.phone}
                onChange={(e) => update("phone", e.target.value)}
              />
              <input
                className={inputClass}
                placeholder="City, Country"
                value={resume.location}
                onChange={(e) => update("location", e.target.value)}
              />
            </div>

            <input
              className={`${inputClass} mt-3`}
              placeholder="Professional headline"
              value={resume.headline}
              onChange={(e) => update("headline", e.target.value)}
            />

            <textarea
              className={`${inputClass} mt-3 min-h-28`}
              placeholder="Professional summary"
              value={resume.summary}
              onChange={(e) => update("summary", e.target.value)}
            />

            <button
              type="button"
              onClick={generateSummary}
              className="mt-3 flex items-center gap-2 rounded-xl bg-[#EFE3D7] px-4 py-2.5 text-xs font-bold text-[#704B37]"
            >
              <Sparkles size={15} /> Generate with AI
            </button>
          </section>

          <section className={sectionClass}>
            <h2 className="mb-4 text-lg font-bold">Education</h2>

            {resume.education.map((item, i) => (
              <div
                key={i}
                className="mb-4 space-y-2 rounded-xl bg-[#FCF8F2] p-3 dark:bg-[#191613]"
              >
                <input
                  className={inputClass}
                  placeholder="Degree / Course"
                  value={item.degree}
                  onChange={(e) =>
                    updateItem("education", i, "degree", e.target.value)
                  }
                />
                <input
                  className={inputClass}
                  placeholder="Institution"
                  value={item.institution}
                  onChange={(e) =>
                    updateItem("education", i, "institution", e.target.value)
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={inputClass}
                    placeholder="Year"
                    value={item.year}
                    onChange={(e) =>
                      updateItem("education", i, "year", e.target.value)
                    }
                  />
                  <input
                    className={inputClass}
                    placeholder="Grade / CGPA"
                    value={item.grade}
                    onChange={(e) =>
                      updateItem("education", i, "grade", e.target.value)
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeItem("education", i)}
                  className="text-xs text-red-600"
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                addItem("education", {
                  degree: "",
                  institution: "",
                  year: "",
                  grade: "",
                })
              }
              className="flex items-center gap-2 text-sm font-bold text-[#95664B]"
            >
              <Plus size={16} /> Add Education
            </button>
          </section>

          <section className={sectionClass}>
            <h2 className="mb-4 text-lg font-bold">Skills</h2>

            <div className="flex gap-2">
              <input
                className={inputClass}
                placeholder="Add a skill"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
              />
              <button
                type="button"
                onClick={addSkill}
                className="rounded-xl bg-[#492E25] px-4 text-white"
              >
                <Plus size={18} />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {resume.skills.map((skill, i) => (
                <button
                  type="button"
                  key={`${skill}-${i}`}
                  onClick={() =>
                    update(
                      "skills",
                      resume.skills.filter((_, n) => n !== i),
                    )
                  }
                  className="rounded-full bg-[#EFE3D7] px-3 py-2 text-xs font-semibold text-[#704B37]"
                >
                  {skill} ×
                </button>
              ))}
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="mb-4 text-lg font-bold">Projects</h2>

            {resume.projects.map((item, i) => (
              <div
                key={i}
                className="mb-4 space-y-2 rounded-xl bg-[#FCF8F2] p-3 dark:bg-[#191613]"
              >
                <input
                  className={inputClass}
                  placeholder="Project name"
                  value={item.name}
                  onChange={(e) =>
                    updateItem("projects", i, "name", e.target.value)
                  }
                />
                <textarea
                  className={inputClass}
                  placeholder="Project description"
                  value={item.description}
                  onChange={(e) =>
                    updateItem("projects", i, "description", e.target.value)
                  }
                />
                <input
                  className={inputClass}
                  placeholder="Technologies used"
                  value={item.technologies}
                  onChange={(e) =>
                    updateItem("projects", i, "technologies", e.target.value)
                  }
                />
                <button
                  type="button"
                  onClick={() => removeItem("projects", i)}
                  className="text-xs text-red-600"
                >
                  Remove project
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                addItem("projects", {
                  name: "",
                  description: "",
                  technologies: "",
                })
              }
              className="flex items-center gap-2 text-sm font-bold text-[#95664B]"
            >
              <Plus size={16} /> Add Project
            </button>
          </section>

          <section className={sectionClass}>
            <h2 className="mb-4 text-lg font-bold">Certifications</h2>

            {resume.certifications.map((item, i) => (
              <div
                key={i}
                className="mb-3 grid gap-2 rounded-xl bg-[#FCF8F2] p-3 dark:bg-[#191613] sm:grid-cols-2"
              >
                <input
                  className={inputClass}
                  placeholder="Certification name"
                  value={item.name}
                  onChange={(e) =>
                    updateItem("certifications", i, "name", e.target.value)
                  }
                />
                <input
                  className={inputClass}
                  placeholder="Issuing organization"
                  value={item.issuer}
                  onChange={(e) =>
                    updateItem("certifications", i, "issuer", e.target.value)
                  }
                />
                <input
                  className={inputClass}
                  placeholder="Year"
                  value={item.year}
                  onChange={(e) =>
                    updateItem("certifications", i, "year", e.target.value)
                  }
                />
                <button
                  type="button"
                  onClick={() => removeItem("certifications", i)}
                  className="text-left text-xs text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                addItem("certifications", {
                  name: "",
                  issuer: "",
                  year: "",
                })
              }
              className="flex items-center gap-2 text-sm font-bold text-[#95664B]"
            >
              <Plus size={16} /> Add Certification
            </button>
          </section>

          <section className={sectionClass}>
            <h2 className="mb-4 text-lg font-bold">
              Experience / Internships
            </h2>

            {resume.experience.map((item, i) => (
              <div
                key={i}
                className="mb-3 space-y-2 rounded-xl bg-[#FCF8F2] p-3 dark:bg-[#191613]"
              >
                <input
                  className={inputClass}
                  placeholder="Role / Position"
                  value={item.role}
                  onChange={(e) =>
                    updateItem("experience", i, "role", e.target.value)
                  }
                />
                <input
                  className={inputClass}
                  placeholder="Organization"
                  value={item.organization}
                  onChange={(e) =>
                    updateItem("experience", i, "organization", e.target.value)
                  }
                />
                <input
                  className={inputClass}
                  placeholder="Duration"
                  value={item.duration}
                  onChange={(e) =>
                    updateItem("experience", i, "duration", e.target.value)
                  }
                />
                <textarea
                  className={inputClass}
                  placeholder="Responsibilities and achievements"
                  value={item.description}
                  onChange={(e) =>
                    updateItem("experience", i, "description", e.target.value)
                  }
                />
                <button
                  type="button"
                  onClick={() => removeItem("experience", i)}
                  className="text-xs text-red-600"
                >
                  Remove experience
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                addItem("experience", {
                  role: "",
                  organization: "",
                  duration: "",
                  description: "",
                })
              }
              className="flex items-center gap-2 text-sm font-bold text-[#95664B]"
            >
              <Plus size={16} /> Add Experience
            </button>
          </section>

          <section className={sectionClass}>
            <h2 className="mb-3 text-lg font-bold">Achievements</h2>
            <textarea
              className={`${inputClass} min-h-24`}
              placeholder="Enter achievements, one per line"
              value={resume.achievements.join("\n")}
              onChange={(e) =>
                update("achievements", e.target.value.split("\n"))
              }
            />
          </section>
        </div>

        <aside className="lg:sticky lg:top-5 lg:self-start print:static">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Resume Preview</h2>
            <span className="text-xs text-[#987F6C]">Live preview</span>
          </div>

          <article
            id="resume-print"
            className="min-h-[650px] bg-white p-7 text-[#29231F] shadow-lg print:shadow-none"
          >
            <h1 className="text-2xl font-bold">
              {resume.fullName || "Your Name"}
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#95664B]">
              {resume.headline}
            </p>
            <p className="mt-2 text-xs text-gray-600">
              {[resume.email, resume.phone, resume.location]
                .filter(Boolean)
                .join(" · ")}
            </p>

            {resume.summary && (
              <section className="mt-6">
                <h3 className="border-b border-gray-300 pb-1 text-sm font-bold uppercase">
                  Profile
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed">
                  {resume.summary}
                </p>
              </section>
            )}

            {resume.education.length > 0 && (
              <section className="mt-5">
                <h3 className="border-b border-gray-300 pb-1 text-sm font-bold uppercase">
                  Education
                </h3>
                {resume.education.map((item, i) => (
                  <div key={i} className="mt-2 text-xs">
                    <p className="font-bold">{item.degree}</p>
                    <p>{item.institution}</p>
                    <p className="text-gray-500">
                      {[item.year, item.grade].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                ))}
              </section>
            )}

            {resume.skills.length > 0 && (
              <section className="mt-5">
                <h3 className="border-b border-gray-300 pb-1 text-sm font-bold uppercase">
                  Skills
                </h3>
                <p className="mt-2 text-xs leading-relaxed">
                  {resume.skills.join(" · ")}
                </p>
              </section>
            )}

            {resume.projects.length > 0 && (
              <section className="mt-5">
                <h3 className="border-b border-gray-300 pb-1 text-sm font-bold uppercase">
                  Projects
                </h3>
                {resume.projects.map((item, i) => (
                  <div key={i} className="mt-2 text-xs">
                    <p className="font-bold">{item.name}</p>
                    <p className="mt-1 whitespace-pre-wrap">
                      {item.description}
                    </p>
                    <p className="mt-1 text-gray-500">
                      {item.technologies}
                    </p>
                  </div>
                ))}
              </section>
            )}

            {resume.experience.length > 0 && (
              <section className="mt-5">
                <h3 className="border-b border-gray-300 pb-1 text-sm font-bold uppercase">
                  Experience
                </h3>
                {resume.experience.map((item, i) => (
                  <div key={i} className="mt-2 text-xs">
                    <p className="font-bold">
                      {item.role} — {item.organization}
                    </p>
                    <p className="text-gray-500">{item.duration}</p>
                    <p className="mt-1 whitespace-pre-wrap">
                      {item.description}
                    </p>
                  </div>
                ))}
              </section>
            )}

            {resume.certifications.length > 0 && (
              <section className="mt-5">
                <h3 className="border-b border-gray-300 pb-1 text-sm font-bold uppercase">
                  Certifications
                </h3>
                {resume.certifications.map((item, i) => (
                  <p key={i} className="mt-2 text-xs">
                    <strong>{item.name}</strong> — {item.issuer} {item.year}
                  </p>
                ))}
              </section>
            )}

            {resume.achievements.some((item) => item.trim()) && (
              <section className="mt-5">
                <h3 className="border-b border-gray-300 pb-1 text-sm font-bold uppercase">
                  Achievements
                </h3>
                {resume.achievements
                  .filter((item) => item.trim())
                  .map((item, i) => (
                    <p key={i} className="mt-2 text-xs">
                      • {item}
                    </p>
                  ))}
              </section>
            )}
          </article>
        </aside>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #resume-print, #resume-print * { visibility: visible !important; }
          #resume-print {
            position: absolute;
            inset: 0;
            width: 100%;
            min-height: 100%;
            box-shadow: none;
          }
          @page { size: A4; margin: 12mm; }
        }
      `}</style>
    </div>
  );
}
