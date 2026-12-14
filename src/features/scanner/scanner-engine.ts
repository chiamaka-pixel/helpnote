import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { boundedScale, documentFormat, pdfPageText, scannerLimits, validateFileSize, validateImageDimensions } from "./document";

export type ScanDocument =
  | { file: File; kind: "image"; bitmap: ImageBitmap }
  | { file: File; kind: "pdf"; pdf: PDFDocumentProxy; close: () => void };

export class PdfPasswordRequired extends Error {}

export const emptyCrop = { top: 0, right: 0, bottom: 0, left: 0 };
export type Crop = typeof emptyCrop;
export type Adjustments = { rotation: number; straightening: number; grayscale: boolean; contrast: boolean; crop: Crop };
export const noAdjustments: Adjustments = { rotation: 0, straightening: 0, grayscale: false, contrast: false, crop: emptyCrop };

export async function openDocument(file: File, signal: AbortSignal, password?: string): Promise<ScanDocument> {
  validateFileSize(file.size);
  const bytes = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const format = documentFormat(bytes);
  if (format !== "pdf") {
    validateImageDimensions(bytes, format);
    const bitmap = await createImageBitmap(new Blob([bytes], { type: `image/${format}` })).catch(() => {
      throw new Error("This image is damaged or could not be read.");
    });
    if (signal.aborted) {
      bitmap.close();
      signal.throwIfAborted();
    }
    return { file, kind: "image", bitmap };
  }

  const { getDocument, GlobalWorkerOptions, PasswordException, PasswordResponses } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  signal.throwIfAborted();
  const assets = new URL("/scanner-assets/", window.location.href).href;
  GlobalWorkerOptions.workerSrc = assets + "pdf.worker.min.mjs";
  const task = getDocument({
    data: bytes, password, verbosity: 0, enableXfa: false,
    cMapUrl: assets + "cmaps/", cMapPacked: true, standardFontDataUrl: assets + "standard_fonts/",
    wasmUrl: assets + "wasm/", iccUrl: assets + "iccs/",
    maxImageSize: scannerLimits.imagePixels, canvasMaxAreaInBytes: scannerLimits.imagePixels,
  });
  const abort = () => { void task.destroy().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  let pdf: PDFDocumentProxy;
  try {
    pdf = await task.promise;
  } catch (error) {
    if (!signal.aborted) await task.destroy().catch(() => {});
    signal.throwIfAborted();
    if (error instanceof PasswordException) {
      throw new PdfPasswordRequired(error.code === PasswordResponses.INCORRECT_PASSWORD
        ? "That password did not unlock the PDF." : "This PDF needs a password.");
    }
    throw new Error("Could not open this PDF. It may be damaged or use an unsupported format.");
  } finally {
    signal.removeEventListener("abort", abort);
  }
  if (signal.aborted || pdf.numPages > scannerLimits.pdfPages || !pdf.numPages) {
    await task.destroy().catch(() => {});
    signal.throwIfAborted();
    throw new Error(`Choose a PDF with 1–${scannerLimits.pdfPages} pages.`);
  }
  return { file, kind: "pdf", pdf, close: abort };
}

export function closeDocument(source: ScanDocument | null) {
  if (source?.kind === "image") source.bitmap.close();
  if (source?.kind === "pdf") source.close();
}

function enhance(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, { grayscale, contrast }: Adjustments) {
  if (!grayscale && !contrast) return;
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let index = 0; index < data.length; index += 4) {
    if (grayscale) {
      const luminance = data[index] * .2126 + data[index + 1] * .7152 + data[index + 2] * .0722;
      data[index] = data[index + 1] = data[index + 2] = luminance;
    }
    if (contrast) {
      for (let channel = 0; channel < 3; channel++) data[index + channel] = (data[index + channel] - 128) * 1.45 + 128;
    }
  }
  context.putImageData(pixels, 0, 0);
}

export function renderImage(bitmap: ImageBitmap, canvas: HTMLCanvasElement, adjustments: Adjustments, preview = false) {
  const { crop, rotation, straightening } = adjustments;
  const width = bitmap.width * (100 - crop.left - crop.right) / 100;
  const height = bitmap.height * (100 - crop.top - crop.bottom) / 100;
  const angle = (rotation + straightening) * Math.PI / 180;
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const rotatedWidth = width * cos + height * sin;
  const rotatedHeight = width * sin + height * cos;
  const scale = preview
    ? Math.min(1, boundedScale(rotatedWidth, rotatedHeight, 1200, 1_200_000))
    : Math.min(2, boundedScale(rotatedWidth, rotatedHeight, scannerLimits.ocrEdge, scannerLimits.ocrPixels));
  const outWidth = width * scale;
  const outHeight = height * scale;
  canvas.width = Math.max(1, Math.round(rotatedWidth * scale));
  canvas.height = Math.max(1, Math.round(rotatedHeight * scale));
  const context = canvas.getContext("2d", { alpha: false, willReadFrequently: adjustments.grayscale || adjustments.contrast });
  if (!context) throw new Error("Could not open the image preview.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(angle);
  context.drawImage(bitmap, bitmap.width * crop.left / 100, bitmap.height * crop.top / 100, width, height,
    -outWidth / 2, -outHeight / 2, outWidth, outHeight);
  context.restore();
  enhance(canvas, context, adjustments);
}

export async function renderPdfPage(page: PDFPageProxy, canvas: HTMLCanvasElement, adjustments: Adjustments, signal: AbortSignal, preview = false) {
  signal.throwIfAborted();
  const rotation = (page.rotate + adjustments.rotation) % 360;
  const natural = page.getViewport({ scale: 1, rotation });
  const scale = preview
    ? Math.min(2, boundedScale(natural.width, natural.height, 1200, 1_200_000))
    : Math.min(3, boundedScale(natural.width, natural.height, scannerLimits.ocrEdge, scannerLimits.ocrPixels));
  const viewport = page.getViewport({ scale, rotation });
  canvas.width = Math.max(1, Math.ceil(viewport.width));
  canvas.height = Math.max(1, Math.ceil(viewport.height));
  const context = canvas.getContext("2d", { alpha: false, willReadFrequently: adjustments.grayscale || adjustments.contrast });
  if (!context) throw new Error("Could not render this PDF page.");
  const task = page.render({ canvas, canvasContext: context, viewport, annotationMode: 0 });
  const abort = () => task.cancel();
  signal.addEventListener("abort", abort, { once: true });
  try {
    await task.promise;
    signal.throwIfAborted();
    enhance(canvas, context, adjustments);
  } finally {
    signal.removeEventListener("abort", abort);
  }
}

function canvasImage(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not prepare the page image.")), "image/png");
  });
}

type OcrResult = { text: string; confidence: number };
type OcrReply = ({ type: "result" } & OcrResult) | { type: "progress"; status: string; progress: number } | { type: "failed" };

function createOcrWorker() {
  const worker = new Worker("/scanner-ocr-worker.js");
  return {
    terminate: () => worker.terminate(),
    recognize(image: Blob, signal: AbortSignal, progress: (status: string, value: number) => void) {
      signal.throwIfAborted();
      return new Promise<OcrResult>((resolve, reject) => {
        function cleanup() {
          signal.removeEventListener("abort", abort);
          worker.onmessage = null;
          worker.onerror = null;
          worker.onmessageerror = null;
        }
        function abort() {
          cleanup();
          reject(signal.reason);
        }
        function fail() {
          cleanup();
          reject(new Error("The OCR engine could not read this page. Check your connection and try again."));
        }
        signal.addEventListener("abort", abort, { once: true });
        worker.onerror = fail;
        worker.onmessageerror = fail;
        worker.onmessage = ({ data }: MessageEvent<OcrReply>) => {
          if (data.type === "progress") progress(data.status, data.progress);
          else if (data.type === "failed") fail();
          else {
            cleanup();
            resolve({ text: data.text.trim(), confidence: data.confidence });
          }
        };
        worker.postMessage({ image });
      });
    },
  };
}

export type ScanProgress = { page: number; position: number; total: number; message: string; fraction?: number };

export async function extractDocument(source: ScanDocument, pages: number[], adjustments: Adjustments, rotations: Record<number, number>, signal: AbortSignal,
  report: (progress: ScanProgress) => void) {
  const chunks: string[] = [];
  const confidences: number[] = [];
  const emptyPages: number[] = [];
  let ocr: ReturnType<typeof createOcrWorker> | undefined;
  const canvas = document.createElement("canvas");
  const stop = () => ocr?.terminate();
  signal.addEventListener("abort", stop, { once: true });
  try {
    for (const [index, number] of pages.entries()) {
      signal.throwIfAborted();
      const progress = { page: number, position: index + 1, total: pages.length };
      let page: PDFPageProxy | undefined;
      let text = "";
      try {
        if (source.kind === "pdf") {
          report({ ...progress, message: "Checking for selectable text…" });
          page = await source.pdf.getPage(number);
          signal.throwIfAborted();
          text = pdfPageText((await page.getTextContent()).items);
          signal.throwIfAborted();
        }
        if (!/\p{L}|\d{4}/u.test(text)) {
          const direct = text;
          report({ ...progress, message: "Preparing the page image…" });
          if (source.kind === "image") renderImage(source.bitmap, canvas, adjustments);
          else if (page) await renderPdfPage(page, canvas, { ...adjustments, rotation: rotations[number] ?? 0 }, signal);
          const image = await canvasImage(canvas);
          signal.throwIfAborted();
          ocr ??= createOcrWorker();
          const result = await ocr.recognize(image, signal, (status, progressValue) => {
            const recognizing = status === "recognizing text";
            const fraction = recognizing && Number.isFinite(progressValue) ? Math.max(0, Math.min(1, progressValue)) : undefined;
            const message = recognizing ? "Recognizing printed text…" : status === "checking sparse text"
              ? "Checking for isolated text…" : "Loading the English OCR engine…";
            report({ ...progress, message, fraction });
          });
          text = result.text || direct;
          if (result.text && Number.isFinite(result.confidence)) confidences.push(result.confidence);
        }
        if (text) chunks.push(text);
        else emptyPages.push(number);
      } finally {
        page?.cleanup();
        canvas.width = canvas.height = 0;
      }
    }
    return {
      text: chunks.join("\n\n"),
      emptyPages,
      confidence: confidences.length ? Math.round(confidences.reduce((sum, value) => sum + value, 0) / confidences.length) : undefined,
    };
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}
