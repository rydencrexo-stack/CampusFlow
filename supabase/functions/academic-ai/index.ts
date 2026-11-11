import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type Mode = "summarize" | "quiz" | "assistant";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: corsHeaders },
    );
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return Response.json(
        { error: "Authentication required." },
        { status: 401, headers: corsHeaders },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const openAiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openAiKey) {
      return Response.json(
        { error: "Academic AI provider is not configured." },
        { status: 503, headers: corsHeaders },
      );
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } =
      await userClient.auth.getUser();

    if (userError || !userData.user) {
      return Response.json(
        { error: "Invalid session." },
        { status: 401, headers: corsHeaders },
      );
    }

    const body = await req.json();
    const mode = body.mode as Mode;
    const prompt = String(body.prompt || "").trim();

    if (!["summarize", "quiz", "assistant"].includes(mode)) {
      return Response.json(
        { error: "Invalid AI mode." },
        { status: 400, headers: corsHeaders },
      );
    }

    if (!prompt || prompt.length > 8000) {
      return Response.json(
        { error: "Enter a prompt of up to 8,000 characters." },
        { status: 400, headers: corsHeaders },
      );
    }

    // Retrieve only published material visible through the student's RLS scope.
    const { data: notes, error: notesError } = await userClient
      .from("academic_notes")
      .select(`
        title,description,original_file_name,
        academic_subjects(subject_name,subject_code)
      `)
      .eq("status", "published")
      .limit(30);

    if (notesError) throw notesError;

    const { data: questions, error: questionsError } = await userClient
      .from("academic_questions")
      .select("question_text,topic,explanation,source_name")
      .eq("status", "published")
      .limit(40);

    if (questionsError) throw questionsError;

    const context = [
      "PUBLISHED NOTES:",
      JSON.stringify(notes ?? []),
      "PUBLISHED QUESTION BANK:",
      JSON.stringify(questions ?? []),
    ].join("\n");

    const systemPrompts: Record<Mode, string> = {
      summarize:
        "You are a study-notes summarizer. Summarize only the supplied approved academic context and the student's supplied excerpt. Separate source-supported facts from any missing information. Never invent facts, citations, or answer keys.",
      quiz:
        "You are an academic practice-quiz generator. Create learning questions only from supplied approved academic context and the student's supplied topic. Clearly label generated questions as practice questions, not official exam questions. Do not invent official answer keys or claim a generated question came from a past paper.",
      assistant:
        "You are a college academic assistant. Answer only when supported by the supplied approved academic context. If the context does not support the answer, say that the approved materials do not contain enough information. Never invent policies, dates, marks, attendance, timetable details, or citations.",
    };

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini",
        temperature: 0.2,
        messages: [
          { role: "system", content: systemPrompts[mode] },
          {
            role: "user",
            content: `APPROVED ACADEMIC CONTEXT:\n${context}\n\nSTUDENT REQUEST:\n${prompt}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(`AI provider error: ${message}`);
    }

    const result = await response.json();
    const answer = result.choices?.[0]?.message?.content;

    if (!answer) throw new Error("AI provider returned an empty response.");

    return Response.json(
      {
        answer,
        mode,
        generated_at: new Date().toISOString(),
        disclaimer: "AI-generated study aid. Verify against approved source material.",
      },
      { headers: corsHeaders },
    );
  } catch (error) {
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Academic AI failed.",
      },
      { status: 500, headers: corsHeaders },
    );
  }
});