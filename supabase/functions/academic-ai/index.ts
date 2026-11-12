
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Mode = "summarize" | "quiz" | "assistant";

const MAX_TEXT_LENGTH = 100_000;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png"];

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
) {
  return Response.json(body, {
    status,
    headers: corsHeaders,
  });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, i + chunkSize),
    );
  }

  return btoa(binary);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    // 1. Authentication
    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return jsonResponse(
        { error: "Authentication required." },
        401,
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const openAiKey = Deno.env.get("OPENAI_API_KEY");

    if (!supabaseUrl || !anonKey) {
      return jsonResponse(
        { error: "Supabase configuration is incomplete." },
        503,
      );
    }

    if (!openAiKey) {
      return jsonResponse(
        { error: "Academic AI provider is not configured." },
        503,
      );
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const { data: userData, error: userError } =
      await userClient.auth.getUser();

    if (userError || !userData.user) {
      return jsonResponse({ error: "Invalid session." }, 401);
    }

    const userId = userData.user.id;

    // 2. Validate request
    const body = await req.json();

    const mode = body.mode as Mode;
    const prompt = String(body.prompt ?? "").trim();
    const subjectId = String(body.subjectId ?? "").trim();
    const filePath = String(body.filePath ?? "").trim();
    const fileName = String(body.fileName ?? "").trim();
    const mimeType = String(body.mimeType ?? "").trim();
    const extractedText = String(body.extractedText ?? "").trim();

    if (!["summarize", "quiz", "assistant"].includes(mode)) {
      return jsonResponse({ error: "Invalid AI mode." }, 400);
    }

    if (prompt.length > 8000) {
      return jsonResponse(
        { error: "Instructions must not exceed 8,000 characters." },
        400,
      );
    }

    if (extractedText.length > MAX_TEXT_LENGTH) {
      return jsonResponse(
        { error: "Extracted document text is too large." },
        400,
      );
    }

    if (mode === "summarize" && !subjectId) {
      return jsonResponse(
        { error: "Please select a subject." },
        400,
      );
    }

    if (mode === "summarize" && !filePath && !prompt) {
      return jsonResponse(
        { error: "Upload a file or enter text to summarize." },
        400,
      );
    }

    if (filePath) {
      if (!filePath.startsWith(`${userId}/`)) {
        return jsonResponse(
          { error: "You can only process your own uploaded files." },
          403,
        );
      }

      if (!fileName || fileName.length > 255) {
        return jsonResponse(
          { error: "Invalid file name." },
          400,
        );
      }
    }

    // 3. Validate selected subject through student RLS
    let selectedSubject: {
      id: string;
      subject_name: string;
      subject_code: string;
    } | null = null;

    if (mode === "summarize" || subjectId) {
      if (!subjectId) {
        return jsonResponse(
          { error: "Please select a subject." },
          400,
        );
      }

      const { data, error } = await userClient
        .from("academic_subjects")
        .select("id, subject_name, subject_code")
        .eq("id", subjectId)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        return jsonResponse(
          { error: "The selected subject is unavailable." },
          403,
        );
      }

      selectedSubject = data;
    }

    // 4. Retrieve published academic notes
    let notesQuery = userClient
      .from("academic_notes")
      .select(`
        title,
        description,
        original_file_name,
        academic_subjects(subject_name, subject_code)
      `)
      .eq("status", "published")
      .limit(30);

    if (subjectId) {
      notesQuery = notesQuery.eq("subject_id", subjectId);
    }

    const { data: notes, error: notesError } = await notesQuery;

    if (notesError) throw notesError;

    // 5. Retrieve published question bank material.
    // Uses the actual academic_questions schema.
    let questionsQuery = userClient
      .from("academic_questions")
      .select(`
        question_text,
        question_type,
        options,
        correct_answer,
        explanation,
        difficulty,
        source_type,
        source_reference
      `)
      .eq("status", "published")
      .limit(40);

    if (subjectId) {
      questionsQuery = questionsQuery.eq("subject_id", subjectId);
    }

    const { data: questions, error: questionsError } =
      await questionsQuery;

    if (questionsError) throw questionsError;

    const academicContext = [
      "PUBLISHED ACADEMIC NOTES:",
      JSON.stringify(notes ?? []),
      "PUBLISHED ACADEMIC QUESTION BANK:",
      JSON.stringify(questions ?? []),
    ].join("\n");

    // 6. Mode-specific instructions
    const systemPrompts: Record<Mode, string> = {
      summarize: `
You are CampusFlow's AI Notes Summarizer.

Summarize the student's uploaded academic material accurately.

Requirements:
- Preserve important definitions, formulas and examples.
- Organize the summary with headings and bullet points.
- Explain difficult concepts in simple language.
- Do not invent facts or information absent from the source.
- Clearly identify unreadable or missing information.
- Use published academic material as supplementary context.
- Distinguish uploaded material from supplementary academic context.
- Do not claim that generated content is official examination material.
      `.trim(),

      quiz: `
You are CampusFlow's AI Quiz Generator.

Generate practice questions using the published academic notes,
published question bank and student's requested topic.

Requirements:
- Clearly label generated questions as practice questions.
- Never claim generated questions are official examination questions.
- Use existing question-bank answer information accurately.
- Do not invent official answer keys.
- Explain correct answers when supporting information exists.
      `.trim(),

      assistant: `
You are CampusFlow's AI Academic Assistant.

Answer academic questions using published academic resources.

Requirements:
- Answer only when supported by the available academic context.
- If information is missing, clearly say so.
- Never invent college policies, examination dates, marks,
  attendance records or timetable details.
- Explain concepts in beginner-friendly language.
      `.trim(),
    };

    // 7. Prepare AI input
    let userContent:
      | string
      | Array<Record<string, unknown>>;

    const isImage =
      mode === "summarize" &&
      filePath.length > 0 &&
      ALLOWED_IMAGE_TYPES.includes(mimeType);

    if (isImage) {
      const { data: fileData, error: downloadError } =
        await userClient.storage
          .from("academic-ai-uploads")
          .download(filePath);

      if (downloadError || !fileData) {
        throw new Error("Unable to access your uploaded image.");
      }

      if (fileData.size > 10 * 1024 * 1024) {
        return jsonResponse(
          { error: "Images must be 10 MB or smaller." },
          400,
        );
      }

      const imageBytes = new Uint8Array(
        await fileData.arrayBuffer(),
      );

      const imageBase64 = bytesToBase64(imageBytes);

      userContent = [
        {
          type: "text",
          text: [
            `SUBJECT: ${selectedSubject?.subject_name ?? "Not specified"}`,
            `STUDENT INSTRUCTIONS: ${prompt || "Summarize these notes."}`,
            "Read and summarize the uploaded academic image. Transcribe only legible content. Identify uncertain or unreadable portions instead of guessing.",
            `APPROVED ACADEMIC CONTEXT:\n${academicContext}`,
          ].join("\n\n"),
        },
        {
          type: "image_url",
          image_url: {
            url: `data:${mimeType};base64,${imageBase64}`,
            detail: "high",
          },
        },
      ];
    } else {
      const sourceText = extractedText || prompt;

      if (mode === "summarize" && filePath && !sourceText) {
        return jsonResponse(
          {
            error:
              "No readable text was extracted from the uploaded document.",
          },
          400,
        );
      }

      userContent = [
        `SUBJECT: ${selectedSubject?.subject_name ?? "Not specified"}`,
        `APPROVED ACADEMIC CONTEXT:\n${academicContext}`,
        `STUDENT SOURCE MATERIAL:\n${sourceText}`,
        `STUDENT INSTRUCTIONS:\n${prompt || "Create a detailed study summary."}`,
      ].join("\n\n");
    }

    // 8. Call OpenAI
    const response = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content: systemPrompts[mode],
            },
            {
              role: "user",
              content: userContent,
            },
          ],
        }),
      },
    );

    if (!response.ok) {
      const providerError = await response.json().catch(() => null);

      const message =
        providerError?.error?.message ||
        `AI provider request failed with status ${response.status}.`;

      console.error("Academic AI provider error:", message);

      return jsonResponse(
        { error: message },
        response.status === 429 ? 429 : 502,
      );
    }

    const aiResult = await response.json();
    const answer = aiResult.choices?.[0]?.message?.content;

    if (typeof answer !== "string" || !answer.trim()) {
      return jsonResponse(
        { error: "The AI provider returned an empty response." },
        502,
      );
    }

    // 9. Save summaries separately from faculty academic notes
    let savedSummaryId: string | null = null;

    if (mode === "summarize") {
      const title =
        fileName ||
        `${selectedSubject?.subject_name ?? "Academic"} summary`;

      const { data: savedSummary, error: saveError } =
        await userClient
          .from("academic_ai_summaries")
          .insert({
            student_id: userId,
            subject_id: subjectId,
            title: title.slice(0, 255),
            original_file_name: fileName || null,
            source_file_path: filePath || null,
            mime_type: mimeType || null,
            prompt: prompt || null,
            summary: answer,
          })
          .select("id")
          .single();

      if (saveError) {
        console.error(
          "Summary save error:",
          saveError.message,
        );

        return jsonResponse(
          {
            error:
              "The summary was generated, but saving it to your history failed.",
          },
          500,
        );
      }

      savedSummaryId = savedSummary.id;
    }

    // 10. Return result
    return jsonResponse({
      answer,
      mode,
      summary_id: savedSummaryId,
      generated_at: new Date().toISOString(),
      disclaimer:
        "AI-generated study aid. Verify important information against approved source material.",
    });
  } catch (error) {
    console.error("Academic AI function error:", error);

    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Academic AI failed.",
      },
      500,
    );
  }
});
