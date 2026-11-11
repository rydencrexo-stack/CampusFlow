import { useState } from "react";
import { AlertCircle, LoaderCircle, Sparkles } from "lucide-react";
import { supabase } from "../../lib/supabase";

type Mode = "summarize" | "quiz" | "assistant";

const config: Record<Mode, { title: string; description: string; placeholder: string }> = {
  summarize: {
    title: "AI Notes Summarizer",
    description: "Create a study summary from your published academic notes.",
    placeholder: "Paste a passage from your approved notes or enter a topic...",
  },
  quiz: {
    title: "AI Quiz Generator",
    description: "Generate practice questions from approved course material.",
    placeholder: "Enter the subject and topic you want to practise...",
  },
  assistant: {
    title: "AI Academic Assistant",
    description: "Ask questions about your course using approved academic resources.",
    placeholder: "Ask an academic question...",
  },
};

export default function AcademicsAI({ mode }: { mode: Mode }) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function run() {
    if (!prompt.trim()) return;
    setLoading(true);
    setError("");
    setResult("");

    try {
      const { data, error: invokeError } = await supabase.functions.invoke(
        "academic-ai",
        {
          body: {
            mode,
            prompt: prompt.trim(),
          },
        },
      );

      if (invokeError) throw invokeError;
      if (!data?.answer) throw new Error("The AI service returned no answer.");

      setResult(data.answer);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to reach the academic AI service.",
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
        <h1 className="mt-2 text-3xl font-bold">{config[mode].title}</h1>
        <p className="mt-2 text-sm text-[#927E6D]">{config[mode].description}</p>
      </header>

      <section className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 dark:border-[#3B3029] dark:bg-[#211D19]">
        <div className="flex items-center gap-2">
          <Sparkles className="text-[#A47758]" size={19} />
          <h2 className="font-bold">Academic AI</h2>
        </div>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={config[mode].placeholder}
          className="mt-4 min-h-36 w-full rounded-xl border border-[#E4D5C7] bg-white p-3 text-sm outline-none focus:border-[#A47758] dark:border-[#49382C] dark:bg-[#29231E] dark:text-white"
        />
        <button
          onClick={() => void run()}
          disabled={loading || !prompt.trim()}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#492E25] px-5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {loading ? <LoaderCircle className="animate-spin" size={15} /> : <Sparkles size={15} />}
          {loading ? "Working..." : "Generate"}
        </button>
      </section>

      {error && (
        <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {result && (
        <article className="rounded-2xl border border-[#E6D9CC] bg-[#FCF8F2] p-5 dark:border-[#3B3029] dark:bg-[#211D19]">
          <h2 className="font-bold">Result</h2>
          <div className="mt-4 whitespace-pre-wrap text-sm leading-7">{result}</div>
          <p className="mt-5 border-t border-[#E6D9CC] pt-3 text-[10px] text-[#927E6D] dark:border-[#3B3029]">
            AI-generated study aid. Verify important information against your teacher-approved source material.
          </p>
        </article>
      )}
    </div>
  );
}