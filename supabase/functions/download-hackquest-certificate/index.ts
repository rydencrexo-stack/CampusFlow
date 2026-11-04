import { createClient } from "@supabase/supabase-js";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";

function getServerSecretKey(): string {
  // Prefer the current named secret-key bundle. Keep legacy service-role
  // variables as a fallback for projects that have not migrated API keys.
  const namedKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (namedKeys) {
    try {
      const parsed = JSON.parse(namedKeys) as Record<string, string>;
      if (parsed.default) return parsed.default;
    } catch {
      // Fall through to legacy/singular environment variables.
    }
  }

  return (
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
    Deno.env.get("SUPABASE_SECRET_KEY") ??
    ""
  );
}

const SERVICE_ROLE_KEY = getServerSecretKey();

const TEMPLATE_BUCKET = "hackquest-assets";
const TEMPLATE_PATH = "certificate-template.pdf";

const ALLOWED_ORIGINS = new Set([
  "http://localhost:5173",
  "https://campusflow.vercet.in",
  "https://campusflow-rouge-xi.vercel.app",
]);

function getCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers":
      "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

function jsonError(
  status: number,
  message: string,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function fullNameFromProfile(profile: {
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
}): string {
  return [profile.first_name, profile.middle_name, profile.last_name]
    .map((part) => part?.trim() ?? "")
    .filter(Boolean)
    .join(" ")
    .trim();
}

function centerText(
  page: any,
  text: string,
  font: any,
  size: number,
  y: number,
  color: any,
  centerX: number,
): void {
  const textWidth = font.widthOfTextAtSize(text, size);
  page.drawText(text, {
    x: centerX - textWidth / 2,
    y,
    size,
    font,
    color,
  });
}

function formatIssueDate(): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (request.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return jsonError(403, "This origin is not allowed.", corsHeaders);
    }
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonError(
      405,
      "Use POST to download your certificate.",
      corsHeaders,
    );
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return jsonError(
      500,
      "Certificate service is not configured.",
      corsHeaders,
    );
  }

  const authorization = request.headers.get("Authorization") ?? "";
  const bearerMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!bearerMatch) {
    return jsonError(
      401,
      "Sign in to your active CampusFlow student account first.",
      corsHeaders,
    );
  }

  const accessToken = bearerMatch[1];
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  try {
    // Validate the actual access token with Supabase Auth. Never trust a user ID
    // or a recipient name supplied in the request body.
    const { data: authData, error: authError } =
      await admin.auth.getUser(accessToken);
    const authenticatedUser = authData.user;

    if (authError || !authenticatedUser) {
      return jsonError(
        401,
        "Your CampusFlow session is invalid or has expired.",
        corsHeaders,
      );
    }

    // Read identity from the authenticated user's own database profile.
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id, role, account_status, first_name, middle_name, last_name")
      .eq("id", authenticatedUser.id)
      .maybeSingle();

    if (profileError || !profile) {
      console.error("Certificate profile lookup failed:", {
        code: profileError?.code ?? null,
        message: profileError?.message ?? null,
        details: profileError?.details ?? null,
        hint: profileError?.hint ?? null,
        profileFound: Boolean(profile),
      });

      return jsonError(
        403,
        "Your CampusFlow profile could not be verified.",
        corsHeaders,
      );
    }

    if (profile.role !== "student" || profile.account_status !== "active") {
      return jsonError(
        403,
        "Only active student accounts can receive a HackQuest certificate.",
        corsHeaders,
      );
    }

    // This server-side check is mandatory even if the UI currently shows the
    // certificate button as unlocked. The browser cannot grant completion.
    const { data: score, error: scoreError } = await admin
      .from("hackquest_scores")
      .select("completed_levels")
      .eq("student_id", authenticatedUser.id)
      .maybeSingle();

    if (scoreError) {
      return jsonError(
        500,
        "Could not verify your official HackQuest progress.",
        corsHeaders,
      );
    }

    if (!score || Number(score.completed_levels) !== 5) {
      return jsonError(
        403,
        "Complete all five HackQuest levels before downloading your certificate.",
        corsHeaders,
      );
    }

    const recipientName = fullNameFromProfile(profile);
    if (!recipientName) {
      return jsonError(
        422,
        "Your CampusFlow profile does not contain a full name. Update your profile and try again.",
        corsHeaders,
      );
    }

    // Download the private PDF template using the server-only service role.
    const { data: templateFile, error: templateError } = await admin.storage
      .from(TEMPLATE_BUCKET)
      .download(TEMPLATE_PATH);

    if (templateError || !templateFile) {
      return jsonError(
        500,
        "The CampusFlow certificate template is unavailable.",
        corsHeaders,
      );
    }

    const templateBytes = new Uint8Array(await templateFile.arrayBuffer());
    const pdfDocument = await PDFDocument.load(templateBytes);
    const page = pdfDocument.getPages()[0];

    if (!page) {
      return jsonError(
        500,
        "The certificate template does not contain a page.",
        corsHeaders,
      );
    }

    const { width, height } = page.getSize();
    const brown = rgb(102 / 255, 67 / 255, 67 / 255);
    const gold = rgb(255 / 255, 199 / 255, 100 / 255);

    // The clean Canva template has had its example recipient, lorem ipsum copy,
    // and example footer text removed. These masks keep the overlay robust if
    // the original template is replaced with the same design later.
    page.drawRectangle({
      x: 250,
      y: height - 318,
      width: 342,
      height: 81,
      color: brown,
    });
    page.drawRectangle({
      x: 183,
      y: height - 397,
      width: 476,
      height: 73,
      color: brown,
    });
    page.drawRectangle({
      x: 555,
      y: height - 500,
      width: 131,
      height: 30,
      color: brown,
    });

    const nameFont = await pdfDocument.embedFont(
      StandardFonts.TimesRomanItalic,
    );
    const bodyFont = await pdfDocument.embedFont(StandardFonts.TimesRoman);
    const footerFont = await pdfDocument.embedFont(
      StandardFonts.TimesRomanItalic,
    );

    // Use a graceful serif italic and fit long profile names to the name area.
    let nameSize = 35;
    const maximumNameWidth = Math.min(410, width - 260);
    while (
      nameSize > 18 &&
      nameFont.widthOfTextAtSize(recipientName, nameSize) > maximumNameWidth
    ) {
      nameSize -= 1;
    }

    const measuredNameWidth = nameFont.widthOfTextAtSize(
      recipientName,
      nameSize,
    );
    if (measuredNameWidth > maximumNameWidth) {
      return jsonError(
        422,
        "Your profile name is too long to fit on this certificate. Contact CampusFlow administration.",
        corsHeaders,
      );
    }

    centerText(page, recipientName, nameFont, nameSize, 297, gold, width / 2);

    // Restore the dotted divider across the full name area after masking the
    // original Canva sample recipient text.
    for (let x = 209; x <= 633; x += 3.1) {
      page.drawCircle({ x, y: 282.5, size: 0.55, color: gold });
    }

    const descriptionLines = [
      "For successfully completing all five HackQuest cybersecurity missions",
      "and demonstrating practical skills in Linux fundamentals, digital",
      "investigation, and cybersecurity problem-solving.",
    ];

    const descriptionYs = [250.5, 228.5, 206.5];
    descriptionLines.forEach((line, index) => {
      const y = descriptionYs[index];
      if (y !== undefined) {
        centerText(page, line, bodyFont, 13, y, gold, width / 2);
      }
    });

    const issueDate = `Issued: ${formatIssueDate()}`;
    centerText(page, issueDate, footerFont, 10, 104.5, gold, 620);

    pdfDocument.setTitle("CampusFlow HackQuest Certificate of Achievement");
    pdfDocument.setAuthor("CampusFlow");
    pdfDocument.setSubject(
      `HackQuest completion certificate issued to ${recipientName}`,
    );
    pdfDocument.setCreator("CampusFlow Certificate Service");
    pdfDocument.setProducer("CampusFlow Certificate Service");

    const pdfBytes = await pdfDocument.save({
      useObjectStreams: false,
    });
    return new Response(pdfBytes, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition":
          'attachment; filename="CampusFlow-HackQuest-Certificate.pdf"',
        "Content-Length": String(pdfBytes.byteLength),
        "Cache-Control": "private, no-store, max-age=0",
        Pragma: "no-cache",
      },
    });
  } catch (error) {
    console.error("HackQuest certificate generation failed:", error);
    return jsonError(
      500,
      "The certificate could not be generated. Please try again or contact CampusFlow administration.",
      corsHeaders,
    );
  }
});
