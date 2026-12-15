export type TranscriptionStatus = "idle" | "processing" | "completed" | "failed";

export type TranscriptionAvailability =
  | { providerName: string; configurationMessage?: never }
  | { providerName?: never; configurationMessage: string };

export type TranscriptionSnapshot = {
  status: TranscriptionStatus;
  content: string;
  languages: string[];
  availability: TranscriptionAvailability;
};

const languageNames = new Intl.DisplayNames("en", { type: "language" });

export function detectedLanguageLabel(language: string) {
  if (/^[a-z]{2,3}(?:-[a-z]{2})?$/i.test(language)) return languageNames.of(language) ?? language;
  return language.charAt(0).toUpperCase() + language.slice(1);
}

export type TranscriptionResponse = {
  transcription?: TranscriptionSnapshot;
  message?: string;
};

export function transcriptionEndpoint(id: string) {
  return `/api/recordings/${encodeURIComponent(id)}/transcription`;
}
