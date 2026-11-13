
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";
import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";

// Configure the PDF.js worker for Vite.
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_EXTRACTED_CHARACTERS = 100_000;

const xmlParser = new XMLParser({
  ignoreAttributes: true,
  parseTagValue: false,
  trimValues: true,
});

export type AcademicFileResult = {
  text: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
};

const MIME_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

export function getAcademicMimeType(file: File): string {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type || MIME_TYPES[extension] || "application/octet-stream";
}

function getExtension(file: File): string {
  return file.name.split(".").pop()?.toLowerCase() ?? "";
}

function validateFile(file: File): void {
  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("File size must not exceed 20 MB.");
  }
}

function limitExtractedText(text: string): string {
  const cleaned = text
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!cleaned) {
    throw new Error(
      "No readable text was found. This may be a scanned or image-based document.",
    );
  }

  return cleaned.slice(0, MAX_EXTRACTED_CHARACTERS);
}

async function extractPdf(file: File): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
  });

  try {
    const document = await loadingTask.promise;
    const pages: string[] = [];

    for (
      let pageNumber = 1;
      pageNumber <= document.numPages;
      pageNumber++
    ) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();

      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");

      if (pageText.trim()) {
        pages.push(`Page ${pageNumber}\n${pageText}`);
      }
    }

    return pages.join("\n\n");
  } finally {
    await loadingTask.destroy();
  }
}

async function extractDocx(file: File): Promise<string> {
  const result = await mammoth.extractRawText({
    arrayBuffer: await file.arrayBuffer(),
  });

  return result.value;
}

function collectXmlText(value: unknown): string[] {
  if (value === null || value === undefined) return [];

  if (typeof value === "string") return [value];

  if (Array.isArray(value)) {
    return value.flatMap(collectXmlText);
  }

  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const texts: string[] = [];

    for (const [key, child] of Object.entries(record)) {
      if (key === "a:t") {
        texts.push(...collectXmlText(child));
      } else if (typeof child === "object" && child !== null) {
        texts.push(...collectXmlText(child));
      }
    }

    return texts;
  }

  return [];
}

async function extractPptx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());

  const slidePaths = Object.keys(zip.files)
    .filter((path) => /^ppt\/slides\/slide\d+\.xml$/.test(path))
    .sort((a, b) => {
      const aNumber = Number(a.match(/slide(\d+)\.xml$/)?.[1] ?? 0);
      const bNumber = Number(b.match(/slide(\d+)\.xml$/)?.[1] ?? 0);
      return aNumber - bNumber;
    });

  if (slidePaths.length === 0) {
    throw new Error("No readable PowerPoint slides were found.");
  }

  const slides: string[] = [];

  for (let index = 0; index < slidePaths.length; index++) {
    const slideFile = zip.file(slidePaths[index]);
    if (!slideFile) continue;

    const xml = await slideFile.async("string");
    const parsed = xmlParser.parse(xml);
    const slideText = collectXmlText(parsed).join(" ").trim();

    if (slideText) {
      slides.push(`Slide ${index + 1}\n${slideText}`);
    }
  }

  return slides.join("\n\n");
}

export function isAcademicImage(file: File): boolean {
  const extension = getExtension(file);

  return (
    ["jpg", "jpeg", "png"].includes(extension) &&
    ["image/jpeg", "image/png"].includes(getAcademicMimeType(file))
  );
}

export function validateAcademicImage(file: File): void {
  validateFile(file);

  if (!isAcademicImage(file)) {
    throw new Error("Only JPG and PNG images are supported.");
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Images must be 10 MB or smaller for AI processing.");
  }
}

export async function extractAcademicFile(
  file: File,
): Promise<AcademicFileResult> {
  validateFile(file);

  const extension = getExtension(file);
  let extractedText = "";

  switch (extension) {
    case "pdf":
      extractedText = await extractPdf(file);
      break;

    case "docx":
      extractedText = await extractDocx(file);
      break;

    case "pptx":
      extractedText = await extractPptx(file);
      break;

    case "txt":
      extractedText = await file.text();
      break;

    case "doc":
    case "ppt":
      throw new Error(
        "Legacy DOC and PPT files are not supported yet. Please convert them to DOCX or PPTX.",
      );

    default:
      throw new Error(
        "Unsupported file format. Select PDF, DOCX, PPTX, TXT, JPG or PNG.",
      );
  }

  return {
    text: limitExtractedText(extractedText),
    fileName: file.name,
    mimeType: getAcademicMimeType(file),
    fileSize: file.size,
  };
}
