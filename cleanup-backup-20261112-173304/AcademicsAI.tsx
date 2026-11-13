
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  Sparkles,
  Upload,
  X,
  Download,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  extractAcademicFile,
  getAcademicMimeType,
  isAcademicImage,
  validateAcademicImage,
} from "../../lib/academicFileParser";

type Mode = "summarize" | "quiz" | "assistant";

type Subject = {
  id: string;
  subject_name: string;
  subject_code: string;
};

type SelectedFile = {
  file: File;
  extractedText: string;
};

type SavedSummary = {
  id: string;
  title: string;
  summary: string;
  original_file_name: string | null;
  created_at: string;
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const config: Record<
  Mode,
  { title: string; description: string; placeholder: string }
> = {
  summarize: {
    title: "AI Notes Summarizer",
    description:
      "Create study summaries from your notes and academic material.",
    placeholder: "What would you like the AI to focus on?",
  },
  quiz: {
    title: "AI Quiz Generator",
    description:
      "Generate practice questions from approved course material.",
    placeholder: "Enter the subject and topic you want to practise...",
  },
  assistant: {
    title: "AI Academic Assistant",
    description:
      "Ask questions about your course using approved academic resources.",
    placeholder: "Ask an academic question...",
  },
};

async function getFunctionError(error: unknown): Promise<string> {
  if (
    error &&
    typeof error === "object" &&
    "context" in error
  ) {
    const context = (error as { context?: unknown }).context;

    if (context instanceof Response) {
      try {
        const body = await context.clone().json();

        if (typeof body?.error === "string") {
          return body.error;
        }
      } catch {
        // Use the original error message below.
      }
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Unable to reach the academic AI service.";
}

function downloadText(title: string, content: string) {
  const blob = new Blob([content], {
    type: "text/plain;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${title.replace(/[^a-z0-9-_]/gi, "_")}.txt`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export default function AcademicsAI({ mode }: { mode: Mode }) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [subjectsLoading, setSubjectsLoading] = useState(false);

  const [selectedFile, setSelectedFile] =
    useState<SelectedFile | null>(null);

  const [fileLoading, setFileLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [summaries, setSummaries] = useState<SavedSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Load subjects available to this student.
  useEffect(() => {
    if (mode !== "summarize") return;

    let cancelled = false;

    async function loadSubjects() {
      setSubjectsLoading(true);

      const { data, error: queryError } = await supabase
        .from("academic_subjects")
        .select("id, subject_name, subject_code")
        .eq("is_active", true)
        .order("subject_name");

      if (cancelled) return;

      if (queryError) {
        setError(`Unable to load subjects: ${queryError.message}`);
      } else {
        setSubjects(data ?? []);
      }

      setSubjectsLoading(false);
    }

    void loadSubjects();

    return () => {
      cancelled = true;
    };
  }, [mode]);

  // Load the signed-in student's own summary history.
  useEffect(() => {
    if (mode !== "summarize") return;

    let cancelled = false;

    async function loadHistory() {
      setHistoryLoading(true);

      const { data, error: queryError } = await supabase
        .from("academic_ai_summaries")
        .select(
          "id, title, summary, original_file_name, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(20);

      if (cancelled) return;

      if (queryError) {
        console.error("Summary history error:", queryError.message);
      } else {
        setSummaries(data ?? []);
      }

      setHistoryLoading(false);
    }

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [mode, result]);

  async function processFile(file: File) {
    setError("");
    setResult("");
    setSelectedFile(null);

    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 20 MB.");
      return;
    }

    setFileLoading(true);

    try {
      if (isAcademicImage(file)) {
        validateAcademicImage(file);

        setSelectedFile({
          file,
          extractedText: "",
        });

        return;
      }

      const parsed = await extractAcademicFile(file);

      setSelectedFile({
        file,
        extractedText: parsed.text,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to process this file.",
      );
    } finally {
      setFileLoading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function removeFile() {
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function run() {
    if (mode === "summarize" && !subjectId) {
      setError("Please select a subject first.");
      return;
    }

    if (!prompt.trim() && !selectedFile) {
      setError("Enter a request or upload a file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult("");

    let uploadedPath: string | null = null;
    let generationSucceeded = false;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error(
          "Your session has expired. Please sign in again.",
        );
      }

      let filePath = "";
      let fileName = "";
      let mimeType = "";
      let extractedText = "";

      if (selectedFile) {
        const file = selectedFile.file;

        fileName = file.name;
        mimeType = getAcademicMimeType(file);

        const safeName = file.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "_",
        );

        filePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from("academic-ai-uploads")
          .upload(filePath, file, {
            contentType: mimeType,
            upsert: false,
          });

        if (uploadError) {
          throw new Error(
            `File upload failed: ${uploadError.message}`,
          );
        }

        uploadedPath = filePath;
        extractedText = selectedFile.extractedText;
      }

      const { data, error: invokeError } =
        await supabase.functions.invoke("academic-ai", {
          body: {
            mode,
            prompt: prompt.trim(),
            subjectId: mode === "summarize" ? subjectId : null,
            filePath,
            fileName,
            mimeType,
            extractedText,
          },
        });

      if (invokeError) {
        throw new Error(await getFunctionError(invokeError));
      }

      if (!data?.answer) {
        throw new Error(
          data?.error || "The AI service returned no answer.",
        );
      }

      setResult(data.answer);
      generationSucceeded = true;
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to process your academic material.",
      );
    } finally {
      // Remove an uploaded file if generation failed.
      if (uploadedPath && !generationSucceeded) {
        const { error: cleanupError } = await supabase.storage
          .from("academic-ai-uploads")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error(
            "Temporary upload cleanup failed:",
            cleanupError.message,
          );
        }
      }

      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A47758]">
          INTELLIGENT LEARNING
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          {config[mode].title}
        </h1>

        <p className="mt-2 text-sm text-[#927E6D]">
          {config[mode].description}
        </p>
      </header>

      <section className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 dark:border-[#3B3029] dark:bg-[#211D19]">
        <div className="flex items-center gap-2">
          <Sparkles className="text-[#A47758]" size={19} />
          <h2 className="font-bold">Academic AI</h2>
        </div>

        {mode === "summarize" && (
          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="academic-subject"
                className="mb-2 block text-sm font-semibold"
              >
                Select Subject
              </label>

              <select
                id="academic-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                disabled={subjectsLoading}
                className="min-h-11 w-full rounded-xl border border-[#E4D5C7] bg-white px-3 text-sm outline-none focus:border-[#A47758] disabled:opacity-60 dark:border-[#49382C] dark:bg-[#29231E] dark:text-white"
              >
                <option value="">
                  {subjectsLoading
                    ? "Loading subjects..."
                    : "Choose a subject"}
                </option>

                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.subject_name} ({subject.subject_code})
                  </option>
                ))}
              </select>

              {!subjectsLoading && subjects.length === 0 && (
                <p className="mt-2 text-xs text-[#927E6D]">
                  No subjects are currently available in your academic scope.
                </p>
              )}
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">
                Upload Your Notes
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.pptx,.txt,.jpg,.jpeg,.png"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void processFile(file);
                }}
              />

              {!selectedFile ? (
                <button
                  type="button"
                  disabled={fileLoading || loading}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);

                    const file = e.dataTransfer.files?.[0];
                    if (file) void processFile(file);
                  }}
                  className={`flex min-h-36 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
                    dragging
                      ? "border-[#A47758] bg-[#F2E7DA]"
                      : "border-[#DCCABA] bg-white hover:border-[#A47758] dark:border-[#49382C] dark:bg-[#29231E]"
                  }`}
                >
                  {fileLoading ? (
                    <LoaderCircle
                      className="animate-spin text-[#A47758]"
                      size={27}
                    />
                  ) : (
                    <Upload className="text-[#A47758]" size={27} />
                  )}

                  <span className="mt-3 text-sm font-semibold">
                    {fileLoading
                      ? "Processing your file..."
                      : "Drag and drop or browse files"}
                  </span>

                  <span className="mt-1 text-xs text-[#927E6D]">
                    PDF, DOCX, PPTX, TXT, JPG and PNG
                  </span>

                  <span className="mt-1 text-xs text-[#927E6D]">
                    Maximum 20 MB per document; 10 MB per image
                  </span>
                </button>
              ) : (
                <div className="flex items-start gap-3 rounded-xl border border-[#E4D5C7] bg-white p-4 dark:border-[#49382C] dark:bg-[#29231E]">
                  {isAcademicImage(selectedFile.file) ? (
                    <ImageIcon
                      className="mt-1 shrink-0 text-[#A47758]"
                      size={21}
                    />
                  ) : (
                    <FileText
                      className="mt-1 shrink-0 text-[#A47758]"
                      size={21}
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="break-all text-sm font-semibold">
                      {selectedFile.file.name}
                    </p>

                    <p className="mt-1 text-xs text-[#927E6D]">
                      {(
                        selectedFile.file.size /
                        (1024 * 1024)
                      ).toFixed(2)}{" "}
                      MB
                    </p>

                    <p className="mt-2 text-xs text-[#927E6D]">
                      {isAcademicImage(selectedFile.file)
                        ? "Image ready for AI vision processing"
                        : `${selectedFile.extractedText.length.toLocaleString()} characters extracted`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={removeFile}
                    disabled={loading}
                    className="rounded-lg p-2 hover:bg-[#F2E7DA] dark:hover:bg-[#49382C]"
                    aria-label="Remove file"
                  >
                    <X size={17} />
                  </button>
                </div>
              )}
            </div>

            {selectedFile?.extractedText && (
              <details className="rounded-xl border border-[#E4D5C7] bg-white p-3 dark:border-[#49382C] dark:bg-[#29231E]">
                <summary className="cursor-pointer text-sm font-semibold">
                  Preview extracted text
                </summary>

                <pre className="mt-3 max-h-52 overflow-auto whitespace-pre-wrap text-xs leading-6 text-[#927E6D]">
                  {selectedFile.extractedText.slice(0, 5000)}
                </pre>
              </details>
            )}
          </div>
        )}

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={config[mode].placeholder}
          className="mt-4 min-h-36 w-full rounded-xl border border-[#E4D5C7] bg-white p-3 text-sm outline-none focus:border-[#A47758] dark:border-[#49382C] dark:bg-[#29231E] dark:text-white"
        />

        <button
          onClick={() => void run()}
          disabled={
            loading ||
            fileLoading ||
            (!prompt.trim() && !selectedFile)
          }
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#492E25] px-5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {loading ? (
            <LoaderCircle className="animate-spin" size={15} />
          ) : (
            <Sparkles size={15} />
          )}

          {loading ? "Working..." : "Generate"}
        </button>
      </section>

      {error && (
        <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle className="shrink-0" size={18} />
          <span className="break-words">{error}</span>
        </div>
      )}

      {result && (
        <article className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 dark:border-[#3B3029] dark:bg-[#211D19]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">Generated Summary</h2>

            <button
              type="button"
              onClick={() =>
                downloadText("CampusFlow-Academic-Summary", result)
              }
              className="inline-flex items-center gap-2 rounded-lg border border-[#DCCABA] px-3 py-2 text-xs font-semibold hover:bg-[#F2E7DA] dark:border-[#49382C] dark:hover:bg-[#49382C]"
            >
              <Download size={15} />
              Download
            </button>
          </div>

          <div className="mt-4 whitespace-pre-wrap text-sm leading-7">
            {result}
          </div>

          <p className="mt-5 border-t border-[#E6D9CC] pt-3 text-[10px] text-[#927E6D] dark:border-[#3B3029]">
            AI-generated study aid. Verify important information against your teacher-approved source material.
          </p>
        </article>
      )}

      {mode === "summarize" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Recent Summaries</h2>
            <span className="text-xs text-[#927E6D]">
              Your personal history
            </span>
          </div>

          {historyLoading ? (
            <p className="text-sm text-[#927E6D]">
              Loading your summaries...
            </p>
          ) : summaries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DCCABA] p-6 text-center dark:border-[#49382C]">
              <FileText
                className="mx-auto text-[#A47758]"
                size={25}
              />

              <p className="mt-2 text-sm font-semibold">
                No summaries yet
              </p>

              <p className="mt-1 text-xs text-[#927E6D]">
                Your generated summaries will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {summaries.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-[#E6D9CC] bg-[#FCF8F2] p-4 dark:border-[#3B3029] dark:bg-[#211D19]"
                >
                  <FileText
                    className="shrink-0 text-[#A47758]"
                    size={20}
                  />

                  <button
                    type="button"
                    onClick={() => setResult(item.summary)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-semibold">
                      {item.title}
                    </p>

                    <p className="mt-1 text-xs text-[#927E6D]">
                      {new Date(
                        item.created_at,
                      ).toLocaleDateString()}
                    </p>
                  </button>

                  <button
                    type="button"
                    title="Download summary"
                    onClick={() =>
                      downloadText(item.title, item.summary)
                    }
                    className="rounded-lg p-2 hover:bg-[#F2E7DA] dark:hover:bg-[#49382C]"
                  >
                    <Download size={17} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
