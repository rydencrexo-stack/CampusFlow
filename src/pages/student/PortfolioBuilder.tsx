
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  Globe,
  LoaderCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

type PortfolioProject = {
  name: string;
  description: string;
  technologies: string;
  link: string;
};

type PortfolioData = {
  fullName: string;
  headline: string;
  about: string;
  email: string;
  location: string;
  github: string;
  linkedin: string;
  website: string;
  skills: string[];
  projects: PortfolioProject[];
  certifications: string[];
  achievements: string[];
};

const emptyPortfolio: PortfolioData = {
  fullName: "",
  headline: "",
  about: "",
  email: "",
  location: "",
  github: "",
  linkedin: "",
  website: "",
  skills: [],
  projects: [],
  certifications: [],
  achievements: [],
};

const inputClass =
  "w-full rounded-xl border border-[#E7DACC] bg-white px-4 py-3 text-sm text-[#38271F] outline-none transition focus:border-[#95664B] dark:border-[#49382E] dark:bg-[#211D19] dark:text-[#F4E9DE]";

const panelClass =
  "rounded-2xl border border-[#E9DED2] bg-white p-5 shadow-sm dark:border-[#40332B] dark:bg-[#211D19]";

type SaveStatus = "saved" | "saving" | "error";

export default function PortfolioBuilder() {
  const { user, profile } = useAuth();
  const userId = user?.id;

  const [portfolio, setPortfolio] =
    useState<PortfolioData>(emptyPortfolio);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [saveError, setSaveError] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [newCertification, setNewCertification] = useState("");
  const [newAchievement, setNewAchievement] = useState("");

  const skipNextSave = useRef(true);
  const saveRevision = useRef(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  // Load once for this user. Do not reload the form on profile
  // object changes while the student is typing.
  useEffect(() => {
    let cancelled = false;

    async function loadPortfolio() {
      if (!userId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setReady(false);

      const { data, error } = await supabase
        .from("student_career_profiles")
        .select("portfolio_data")
        .eq("user_id", userId)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setSaveError(error.message);
        setSaveStatus("error");

        setPortfolio({
          ...emptyPortfolio,
          fullName: [
            profile?.first_name,
            profile?.middle_name,
            profile?.last_name,
          ].filter(Boolean).join(" "),
          email: user?.email || "",
        });
      } else {
        const saved = data?.portfolio_data as
          | Partial<PortfolioData>
          | null;

        setPortfolio({
          ...emptyPortfolio,
          fullName: [
            profile?.first_name,
            profile?.middle_name,
            profile?.last_name,
          ].filter(Boolean).join(" "),
          email: user?.email || "",
          ...(saved || {}),
        });
      }

      skipNextSave.current = true;
      setReady(true);
      setLoading(false);
    }

    void loadPortfolio();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Debounced autosave with a queue to keep database writes
  // in the same order as the user's edits.
  useEffect(() => {
    if (!ready || !userId) return;

    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }

    const revision = ++saveRevision.current;
    const snapshot = portfolio;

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
                  portfolio_data: snapshot,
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
                : "Unable to save your portfolio.",
            );
          }
        });
    }, 900);

    return () => window.clearTimeout(timeout);
  }, [portfolio, ready, userId]);

  function update<K extends keyof PortfolioData>(
    key: K,
    value: PortfolioData[K],
  ) {
    setPortfolio((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function addProject() {
    update("projects", [
      ...portfolio.projects,
      {
        name: "",
        description: "",
        technologies: "",
        link: "",
      },
    ]);
  }

  function updateProject(
    index: number,
    key: keyof PortfolioProject,
    value: string,
  ) {
    setPortfolio((previous) => ({
      ...previous,
      projects: previous.projects.map((project, i) =>
        i === index ? { ...project, [key]: value } : project,
      ),
    }));
  }

  function removeProject(index: number) {
    update(
      "projects",
      portfolio.projects.filter((_, i) => i !== index),
    );
  }

  function addTextItem(
    key: "skills" | "certifications" | "achievements",
    value: string,
    clear: () => void,
  ) {
    const cleaned = value.trim();
    if (!cleaned) return;

    update(key, [...portfolio[key], cleaned]);
    clear();
  }

  function removeTextItem(
    key: "skills" | "certifications" | "achievements",
    index: number,
  ) {
    update(
      key,
      portfolio[key].filter((_, i) => i !== index),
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
              <Globe size={25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#38271F] dark:text-[#F4E9DE]">
                AI Portfolio Builder
              </h1>
              <p className="text-sm text-[#987F6C]">
                Create your personal professional portfolio.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium">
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
            <span className="text-red-600">Save failed</span>
          )}
        </div>
      </div>

      {saveError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {saveError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-5">
          <section className={panelClass}>
            <h2 className="mb-4 text-lg font-bold">
              Personal Introduction
            </h2>

            <div className="space-y-3">
              <input
                className={inputClass}
                placeholder="Your full name"
                value={portfolio.fullName}
                onChange={(e) => update("fullName", e.target.value)}
              />

              <input
                className={inputClass}
                placeholder="Professional headline"
                value={portfolio.headline}
                onChange={(e) => update("headline", e.target.value)}
              />

              <textarea
                className={`${inputClass} min-h-32`}
                placeholder="Tell visitors about yourself, your interests and your goals..."
                value={portfolio.about}
                onChange={(e) => update("about", e.target.value)}
              />

              <input
                className={inputClass}
                placeholder="Email address"
                value={portfolio.email}
                onChange={(e) => update("email", e.target.value)}
              />

              <input
                className={inputClass}
                placeholder="Location"
                value={portfolio.location}
                onChange={(e) => update("location", e.target.value)}
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setSaveError(
                  "AI introduction generation will be available after the career AI service is configured.",
                )
              }
              className="mt-3 flex items-center gap-2 rounded-xl bg-[#EFE3D7] px-4 py-2.5 text-xs font-bold text-[#704B37]"
            >
              <Sparkles size={15} />
              Generate introduction with AI
            </button>
          </section>

          <section className={panelClass}>
            <h2 className="mb-4 text-lg font-bold">
              Professional Links
            </h2>

            <div className="space-y-3">
              <input
                className={inputClass}
                placeholder="GitHub URL"
                value={portfolio.github}
                onChange={(e) => update("github", e.target.value)}
              />

              <input
                className={inputClass}
                placeholder="LinkedIn URL"
                value={portfolio.linkedin}
                onChange={(e) => update("linkedin", e.target.value)}
              />

              <input
                className={inputClass}
                placeholder="Personal website URL"
                value={portfolio.website}
                onChange={(e) => update("website", e.target.value)}
              />
            </div>
          </section>

          <section className={panelClass}>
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
                    addTextItem("skills", newSkill, () =>
                      setNewSkill(""),
                    );
                  }
                }}
              />

              <button
                type="button"
                onClick={() =>
                  addTextItem("skills", newSkill, () => setNewSkill(""))
                }
                className="rounded-xl bg-[#492E25] px-4 text-white"
              >
                <Plus size={18} />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {portfolio.skills.map((skill, i) => (
                <button
                  type="button"
                  key={`${skill}-${i}`}
                  onClick={() => removeTextItem("skills", i)}
                  className="rounded-full bg-[#EFE3D7] px-3 py-2 text-xs font-semibold text-[#704B37]"
                >
                  {skill} ×
                </button>
              ))}
            </div>
          </section>

          <section className={panelClass}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Projects</h2>
              <button
                type="button"
                onClick={addProject}
                className="flex items-center gap-1 text-xs font-bold text-[#95664B]"
              >
                <Plus size={15} /> Add project
              </button>
            </div>

            {portfolio.projects.map((project, i) => (
              <div
                key={i}
                className="mb-4 space-y-2 rounded-xl bg-[#FCF8F2] p-3 dark:bg-[#191613]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#987F6C]">
                    PROJECT {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeProject(i)}
                    className="text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <input
                  className={inputClass}
                  placeholder="Project name"
                  value={project.name}
                  onChange={(e) =>
                    updateProject(i, "name", e.target.value)
                  }
                />

                <textarea
                  className={inputClass}
                  placeholder="Project description"
                  value={project.description}
                  onChange={(e) =>
                    updateProject(i, "description", e.target.value)
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Technologies used"
                  value={project.technologies}
                  onChange={(e) =>
                    updateProject(i, "technologies", e.target.value)
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Project URL (optional)"
                  value={project.link}
                  onChange={(e) =>
                    updateProject(i, "link", e.target.value)
                  }
                />
              </div>
            ))}

            {portfolio.projects.length === 0 && (
              <p className="text-sm text-[#987F6C]">
                Add your best projects to showcase your work.
              </p>
            )}
          </section>

          <section className={panelClass}>
            <h2 className="mb-4 text-lg font-bold">Certifications</h2>

            <div className="flex gap-2">
              <input
                className={inputClass}
                placeholder="Certification name"
                value={newCertification}
                onChange={(e) => setNewCertification(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTextItem(
                      "certifications",
                      newCertification,
                      () => setNewCertification(""),
                    );
                  }
                }}
              />

              <button
                type="button"
                onClick={() =>
                  addTextItem(
                    "certifications",
                    newCertification,
                    () => setNewCertification(""),
                  )
                }
                className="rounded-xl bg-[#492E25] px-4 text-white"
              >
                <Plus size={18} />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {portfolio.certifications.map((item, i) => (
                <div
                  key={`${item}-${i}`}
                  className="flex items-center justify-between rounded-xl bg-[#FCF8F2] px-3 py-2 text-sm dark:bg-[#191613]"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeTextItem("certifications", i)}
                    className="text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className={panelClass}>
            <h2 className="mb-4 text-lg font-bold">Achievements</h2>

            <div className="flex gap-2">
              <input
                className={inputClass}
                placeholder="Add an achievement"
                value={newAchievement}
                onChange={(e) => setNewAchievement(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTextItem("achievements", newAchievement, () =>
                      setNewAchievement(""),
                    );
                  }
                }}
              />

              <button
                type="button"
                onClick={() =>
                  addTextItem(
                    "achievements",
                    newAchievement,
                    () => setNewAchievement(""),
                  )
                }
                className="rounded-xl bg-[#492E25] px-4 text-white"
              >
                <Plus size={18} />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {portfolio.achievements.map((item, i) => (
                <div
                  key={`${item}-${i}`}
                  className="flex items-center justify-between rounded-xl bg-[#FCF8F2] px-3 py-2 text-sm dark:bg-[#191613]"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeTextItem("achievements", i)}
                    className="text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-5 lg:self-start">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Live Portfolio Preview</h2>
            <span className="text-xs text-[#987F6C]">Preview</span>
          </div>

          <article className="overflow-hidden rounded-2xl border border-[#E9DED2] bg-white shadow-lg dark:border-[#40332B] dark:bg-[#211D19]">
            <div className="bg-[#492E25] px-7 py-12 text-[#F7E9D8]">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#D6B99F]">
                Personal Portfolio
              </p>
              <h1 className="mt-4 text-3xl font-bold">
                {portfolio.fullName || "Your Name"}
              </h1>
              <p className="mt-2 text-sm text-[#E8D5C4]">
                {portfolio.headline || "Your professional headline"}
              </p>
              {portfolio.location && (
                <p className="mt-3 text-xs text-[#D6B99F]">
                  {portfolio.location}
                </p>
              )}
            </div>

            <div className="space-y-7 p-6">
              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#95664B]">
                  About Me
                </h3>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#6F5B4C] dark:text-[#D0BFAF]">
                  {portfolio.about || "Your introduction will appear here."}
                </p>
              </section>

              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#95664B]">
                  Skills
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {portfolio.skills.length ? (
                    portfolio.skills.map((skill, i) => (
                      <span
                        key={`${skill}-${i}`}
                        className="rounded-full bg-[#EFE3D7] px-3 py-2 text-xs font-semibold text-[#704B37]"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-xs text-[#987F6C]">
                      Your skills will appear here.
                    </p>
                  )}
                </div>
              </section>

              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#95664B]">
                  Featured Projects
                </h3>

                <div className="mt-3 space-y-3">
                  {portfolio.projects.length ? (
                    portfolio.projects.map((project, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#E9DED2] p-4 dark:border-[#49382E]"
                      >
                        <h4 className="font-bold">
                          {project.name || "Untitled project"}
                        </h4>
                        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#806D5D] dark:text-[#C8B8A8]">
                          {project.description}
                        </p>
                        <p className="mt-2 text-xs font-semibold text-[#95664B]">
                          {project.technologies}
                        </p>
                        {project.link && (
                          <a
                            href={project.link}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#95664B]"
                          >
                            View project <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-[#987F6C]">
                      Your featured projects will appear here.
                    </p>
                  )}
                </div>
              </section>

              {portfolio.certifications.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#95664B]">
                    Certifications
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm">
                    {portfolio.certifications.map((item, i) => (
                      <li key={`${item}-${i}`}>• {item}</li>
                    ))}
                  </ul>
                </section>
              )}

              {portfolio.achievements.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#95664B]">
                    Achievements
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm">
                    {portfolio.achievements.map((item, i) => (
                      <li key={`${item}-${i}`}>• {item}</li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="border-t border-[#E9DED2] pt-5 dark:border-[#49382E]">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#95664B]">
                  Connect
                </h3>
                <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-[#704B37] dark:text-[#E8D5C4]">
                  {portfolio.email && (
                    <a href={`mailto:${portfolio.email}`}>Email</a>
                  )}
                  {portfolio.github && (
                    <a
                      href={portfolio.github}
                      target="_blank"
                      rel="noreferrer"
                    >
                      GitHub
                    </a>
                  )}
                  {portfolio.linkedin && (
                    <a
                      href={portfolio.linkedin}
                      target="_blank"
                      rel="noreferrer"
                    >
                      LinkedIn
                    </a>
                  )}
                  {portfolio.website && (
                    <a
                      href={portfolio.website}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Website
                    </a>
                  )}
                </div>
              </section>
            </div>
          </article>
        </aside>
      </div>
    </div>
  );
}
