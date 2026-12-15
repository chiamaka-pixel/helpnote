export const scannerLimits = {
  fileBytes: 15_000_000,
  pdfPages: 20,
  imageEdge: 16_000,
  imagePixels: 40_000_000,
  ocrEdge: 2_600,
  ocrPixels: 5_000_000,
};

export const acceptedDocuments = ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";

export type DocumentFormat = "pdf" | "jpeg" | "png" | "webp";
type Dimensions = { width: number; height: number };

export function validateFileSize(size: number) {
  if (!size) throw new Error("This file is empty.");
  if (size > scannerLimits.fileBytes) throw new Error(`Choose a document under ${scannerLimits.fileBytes / 1_000_000} MB.`);
}

export function documentFormat(bytes: Uint8Array): DocumentFormat {
  const head = new TextDecoder().decode(bytes.subarray(0, 12));
  if (head.startsWith("%PDF-")) return "pdf";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)) return "png";
  if (head.startsWith("RIFF") && head.slice(8) === "WEBP") return "webp";
  throw new Error("Choose a JPEG, PNG, WebP or PDF file.");
}

function jpegDimensions(bytes: Uint8Array, view: DataView): Dimensions | undefined {
  for (let offset = 2; offset + 4 <= bytes.length;) {
    if (bytes[offset++] !== 0xff) return;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) return;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) return;
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker) && length >= 7) {
      return { width: view.getUint16(offset + 5), height: view.getUint16(offset + 3) };
    }
    offset += length;
  }
}

function webpDimensions(bytes: Uint8Array, view: DataView): Dimensions | undefined {
  if (bytes.length < 25) return;
  const chunk = new TextDecoder().decode(bytes.subarray(12, 16));
  if (chunk === "VP8X" && bytes.length >= 30) {
    return {
      width: 1 + view.getUint16(24, true) + (bytes[26] << 16),
      height: 1 + view.getUint16(27, true) + (bytes[29] << 16),
    };
  }
  if (chunk === "VP8L" && bytes[20] === 0x2f) {
    const bits = view.getUint32(21, true);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
  }
  if (chunk === "VP8 " && bytes.length >= 30 && bytes[23] === 0x9d && bytes[24] === 1 && bytes[25] === 0x2a) {
    return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
  }
}

export function validateImageDimensions(bytes: Uint8Array, format: Exclude<DocumentFormat, "pdf">) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const png = format === "png" && bytes.length >= 24 && view.getUint32(12) === 0x49484452
    ? { width: view.getUint32(16), height: view.getUint32(20) }
    : undefined;
  const dimensions = format === "png" ? png : format === "jpeg" ? jpegDimensions(bytes, view) : webpDimensions(bytes, view);
  if (!dimensions?.width || !dimensions.height) throw new Error("This image is damaged or could not be read.");
  if (Math.max(dimensions.width, dimensions.height) > scannerLimits.imageEdge || dimensions.width * dimensions.height > scannerLimits.imagePixels) {
    throw new Error("This image is too large to decode safely. Resize it and try again.");
  }
  return dimensions;
}

export function boundedScale(width: number, height: number, edge: number, pixels: number) {
  return Math.min(edge / Math.max(width, height), Math.sqrt(pixels / (width * height)));
}

type PdfTextItem = { str: string; hasEOL: boolean; transform: number[]; height: number; width: number };

export function pdfPageText(items: (PdfTextItem | object)[]) {
  let text = "";
  let previous: PdfTextItem | undefined;
  for (const item of items) {
    if (!("str" in item)) continue;
    const { str, hasEOL, transform, height } = item as PdfTextItem;
    if (str) {
      const fontHeight = height || previous?.height || 1;
      if (previous) {
        const lineDistance = Math.abs(previous.transform[5] - transform[5]);
        const wordGap = transform[4] - previous.transform[4] - previous.width;
        if (lineDistance > fontHeight * 1.65) text += "\n\n";
        else if (previous.hasEOL || lineDistance > fontHeight * .6) text += "\n";
        else if (wordGap > fontHeight * .16 && !/\s$/.test(text) && !/^\s/.test(str)) text += " ";
      }
      text += str;
      previous = item as PdfTextItem;
    } else if (hasEOL && previous) {
      previous = { ...previous, hasEOL: true };
    }
  }
  return text.replace(/[ \t]+\n/g, "\n").trim();
}
