export const voiceBucket = "voice-recordings";
export const audioLimit = 25 * 1024 * 1024;
const storageTypes = new Set(["audio/webm", "audio/mp4", "audio/ogg"]);
const extensions: Record<string, string> = {
  "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg",
  "audio/aac": "aac", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav",
};

export function audioMimeType(type: string) {
  return type.split(";")[0].trim().toLowerCase();
}

export function audioSaveError(blob: Blob, mimeType: string) {
  if (blob.size > audioLimit) return "This recording exceeds the 25 MB limit. Download a local copy.";
  if (!storageTypes.has(mimeType)) return "This audio format cannot be saved to the workspace. Download a local copy.";
}

export function audioFilename(createdAt: number, mimeType: string) {
  return `helpnote-${createdAt}.${extensions[audioMimeType(mimeType)] ?? "bin"}`;
}

const knownCodes = new Set([
  "23502", "23503", "23505", "23514", "42501", "PGRST116", "PGRST204",
  "InvalidJWT", "InvalidMimeType", "InvalidParameter", "InvalidRequest", "AccessDenied",
  "Unauthorized", "EntityTooLarge", "NoSuchBucket", "NoSuchKey", "KeyAlreadyExists",
  "ResourceAlreadyExists", "DatabaseError", "bad_jwt", "session_not_found",
]);

export function reportAudioFailure(stage: string, error: unknown, responseStatus?: number) {
  if (process.env.NODE_ENV !== "development") return;
  const failure = error as { code?: unknown; status?: unknown; statusCode?: unknown } | null;
  const code = failure?.code;
  const status = Number(responseStatus ?? failure?.status ?? failure?.statusCode);
  console.warn("[helpnote/audio]", {
    stage,
    status: Number.isInteger(status) && status >= 100 && status <= 599 ? status : undefined,
    code: typeof code === "string" && knownCodes.has(code) ? code : undefined,
  });
}
