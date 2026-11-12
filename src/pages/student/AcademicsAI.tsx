
import { useState } from "react";
import {
  AlertCircle,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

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
        // Use the original error message.
      }
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Unable to reach the quiz generation service.";
}

export default function AcademicsAI() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function generateQuiz() {
    if (!prompt.trim()) {
      setError("Enter a subject or topic to generate a quiz.");
      return;
    }

    setLoading(true);
    setError("");
    setResult("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error(
          "Your session has expired. Please sign in again."
        );
      }

      const { data, error: invokeError } =
        await supabase.functions.invoke("academic-ai", {
          body: {
            mode: "quiz",
            prompt: prompt.trim(),
            subjectId: null,
            filePath: "",
            fileName: "",
            mimeType: "",
            extractedText: "",
          },
        });

      if (invokeError) {
        throw new Error(await getFunctionError(invokeError));
      }

      if (!data?.answer) {
        throw new Error(
          data?.error || "The quiz service returned no questions."
        );
      }

      setResult(data.answer);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to generate your quiz."
      );
    } finally {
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
          AI Quiz Generator
        </h1>

        <p className="mt-2 text-sm text-[#927E6D]">
          Practise your academic topics with generated questions.
        </p>
      </header>

      <section className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 dark:border-[#3B3029] dark:bg-[#211D19]">
        <div className="flex items-center gap-2">
          <Sparkles className="text-[#A47758]" size={19} />
          <h2 className="font-bold">Create a Practice Quiz</h2>
        </div>

        <label
          htmlFor="quiz-prompt"
          className="mt-5 block text-sm font-semibold"
        >
          Subject and topic
        </label>

        <textarea
          id="quiz-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Example: Database Management Systems — SQL joins, normalization and keys..."
          className="mt-2 min-h-36 w-full rounded-xl border border-[#E4D5C7] bg-white p-3 text-sm outline-none focus:border-[#A47758] dark:border-[#49382C] dark:bg-[#29231E] dark:text-white"
        />

        <button
          type="button"
          onClick={() => void generateQuiz()}
          disabled={loading || !prompt.trim()}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#492E25] px-5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {loading ? (
            <LoaderCircle className="animate-spin" size={15} />
          ) : (
            <Sparkles size={15} />
          )}

          {loading ? "Generating..." : "Generate Quiz"}
        </button>
      </section>

      {error && (
        <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle className="shrink-0" size={18} />
          <span className="break-words">{error}</span>
        </div>
      )}

      {result && (
        <section className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 dark:border-[#3B3029] dark:bg-[#211D19]">
          <h2 className="font-bold">Your Generated Quiz</h2>

          <div className="mt-4 whitespace-pre-wrap text-sm leading-7">
            {result}
          </div>

          <p className="mt-5 border-t border-[#E6D9CC] pt-3 text-xs text-[#927E6D] dark:border-[#3B3029]">
            Review your answers against your approved academic materials.
          </p>
        </section>
      )}
    </div>
  );
}
