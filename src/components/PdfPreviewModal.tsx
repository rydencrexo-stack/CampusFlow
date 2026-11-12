
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  LoaderCircle,
  X,
} from "lucide-react";
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type PdfPreviewModalProps = {
  file: Blob;
  onClose: () => void;
  onDownload: () => void | Promise<void>;
};

type RenderTaskLike = {
  cancel: () => void;
  promise: Promise<void>;
};

export default function PdfPreviewModal({
  file,
  onClose,
  onDownload,
}: PdfPreviewModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);

  const [pdfDocument, setPdfDocument] =
    useState<PDFDocumentProxy | null>(null);

  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [viewerWidth, setViewerWidth] = useState(0);

  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  // Load PDF.
  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof getDocument> | null = null;

    async function loadPdf() {
      setLoading(true);
      setError("");
      setPdfDocument(null);
      setPageNumber(1);
      setPageCount(0);

      try {
        const bytes = new Uint8Array(await file.arrayBuffer());

        if (cancelled) return;

        loadingTask = getDocument({ data: bytes });

        const document = await loadingTask.promise;

        if (cancelled) return;

        if (document.numPages < 1) {
          throw new Error("The PDF contains no pages.");
        }

        setPdfDocument(document);
        setPageCount(document.numPages);
      } catch (cause) {
        if (!cancelled) {
          console.error("Certificate PDF loading failed:", cause);
          setError(
            "The certificate could not be opened. Please try again.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;

      if (loadingTask) {
        void loadingTask.destroy().catch((cause: unknown) => {
          console.warn("PDF cleanup failed:", cause);
        });
      }
    };
  }, [file]);

  // Measure viewer width.
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const updateWidth = () => {
      setViewerWidth(viewer.clientWidth);
    };

    updateWidth();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(viewer);

      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateWidth);

    return () => {
      window.removeEventListener("resize", updateWidth);
    };
  }, []);

  // Render PDF page.
  useEffect(() => {
    if (!pdfDocument || !canvasRef.current || viewerWidth <= 0) {
      return;
    }

    // Explicit non-null references for asynchronous rendering.
    const documentToRender: PDFDocumentProxy = pdfDocument;
    const canvasElement: HTMLCanvasElement = canvasRef.current;

    let cancelled = false;
    let renderTask: RenderTaskLike | null = null;

    async function renderPage() {
      setRendering(true);
      setError("");

      try {
        const page = await documentToRender.getPage(pageNumber);

        if (cancelled) return;

        const originalViewport = page.getViewport({
          scale: 1,
        });

        const availableWidth = Math.max(160, viewerWidth - 24);

        const scale = Math.min(
          1.75,
          availableWidth / originalViewport.width,
        );

        const viewport = page.getViewport({ scale });

        const outputScale = Math.min(
          window.devicePixelRatio || 1,
          2,
        );

        const context = canvasElement.getContext("2d", {
          alpha: false,
        });

        if (!context) {
          throw new Error("Canvas rendering is unavailable.");
        }

        canvasElement.width = Math.floor(
          viewport.width * outputScale,
        );

        canvasElement.height = Math.floor(
          viewport.height * outputScale,
        );

        canvasElement.style.width =
          `${Math.floor(viewport.width)}px`;

        canvasElement.style.height =
          `${Math.floor(viewport.height)}px`;

        const transform =
          outputScale !== 1
            ? [
                outputScale,
                0,
                0,
                outputScale,
                0,
                0,
              ]
            : undefined;

        // PDF.js 6 requires the canvas element.
        const task = page.render({
          canvas: canvasElement,
          canvasContext: context,
          viewport,
          transform,
          background: "#ffffff",
        });

        renderTask = task;

        await task.promise;
      } catch (cause) {
        const wasCancelled =
          cause instanceof Error &&
          cause.name === "RenderingCancelledException";

        if (!cancelled && !wasCancelled) {
          console.error("Certificate rendering failed:", cause);

          setError(
            "This certificate page could not be displayed. Please try again.",
          );
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDocument, pageNumber, viewerWidth]);

  // Keyboard navigation and background scroll locking.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }

      if (event.key === "ArrowLeft") {
        setPageNumber((current) => Math.max(1, current - 1));
      }

      if (event.key === "ArrowRight") {
        setPageNumber((current) =>
          Math.min(pageCount, current + 1),
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, pageCount]);

  // Download PDF.
  async function handleDownload() {
    if (downloading || loading || error) return;

    setDownloading(true);

    try {
      await onDownload();
    } catch (cause) {
      console.error("Certificate download failed:", cause);

      setError(
        "Unable to save the certificate. Please try again.",
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-preview-title"
    >
      <div className="flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-slate-100 shadow-2xl sm:h-[95dvh] sm:rounded-2xl dark:bg-slate-900">

        {/* HEADER */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-3 sm:px-5 dark:border-slate-700 dark:bg-slate-900">
          <div className="min-w-0">
            <h2
              id="certificate-preview-title"
              className="truncate text-base font-bold text-slate-900 dark:text-white"
            >
              Certificate preview
            </h2>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              CampusFlow HackQuest
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={loading || downloading || Boolean(error)}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
            >
              {downloading ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Download size={16} />
              )}

              <span className="hidden sm:inline">
                {downloading ? "Saving..." : "Download PDF"}
              </span>

              <span className="sm:hidden">
                {downloading ? "Saving..." : "Save PDF"}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate preview"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X size={19} />
            </button>
          </div>
        </header>

        {/* PAGE NAVIGATION */}
        <div className="flex shrink-0 items-center justify-center gap-5 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            onClick={() =>
              setPageNumber((current) => Math.max(1, current - 1))
            }
            disabled={pageNumber <= 1 || loading}
            aria-label="Previous page"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          >
            <ChevronLeft size={19} />
          </button>

          <span className="min-w-24 text-center text-sm font-medium text-slate-700 dark:text-slate-200">
            Page {pageCount > 0 ? pageNumber : 0} of {pageCount}
          </span>

          <button
            type="button"
            onClick={() =>
              setPageNumber((current) =>
                Math.min(pageCount, current + 1),
              )
            }
            disabled={pageNumber >= pageCount || loading}
            aria-label="Next page"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          >
            <ChevronRight size={19} />
          </button>
        </div>

        {/* PDF VIEWER */}
        <div
          ref={viewerRef}
          className="relative flex min-h-0 flex-1 justify-center overflow-auto bg-slate-200 px-3 py-5 dark:bg-slate-950"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
              <LoaderCircle
                size={30}
                className="animate-spin text-emerald-600"
              />

              <p className="text-sm font-medium">
                Preparing certificate preview...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="m-auto max-w-sm rounded-xl border border-red-200 bg-white p-5 text-center dark:border-red-900 dark:bg-slate-900">
              <p
                role="alert"
                className="text-sm font-medium text-red-600 dark:text-red-400"
              >
                {error}
              </p>

              <button
                type="button"
                onClick={onClose}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-900"
              >
                Close preview
              </button>
            </div>
          )}

          {!loading && !error && (
            <div className="flex min-w-0 flex-col items-center">
              {rendering && (
                <p className="mb-3 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <LoaderCircle
                    size={14}
                    className="animate-spin"
                  />
                  Rendering page...
                </p>
              )}

              <canvas
                ref={canvasRef}
                aria-label={`Certificate page ${pageNumber}`}
                className="block h-auto max-w-full bg-white shadow-xl"
              />
            </div>
          )}
        </div>

        {/* FOOTER */}
        <footer className="shrink-0 border-t border-slate-200 bg-white px-4 py-2 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          Use Save PDF to download or share your certificate.
        </footer>
      </div>
    </div>
  );
}
