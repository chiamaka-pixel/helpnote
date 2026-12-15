import "server-only";

import OpenAI from "openai";
import type { TranscriptionAvailability } from "./transcription";

const groqBaseUrl = "https://api.groq.com/openai/v1";
const defaultGroqModel = "whisper-large-v3-turbo";
const groqModels = new Set([defaultGroqModel, "whisper-large-v3"]);
const formats = new Map([
  ["audio/webm", { extension: "webm", offset: 0, signature: [0x1a, 0x45, 0xdf, 0xa3] }],
  ["audio/ogg", { extension: "ogg", offset: 0, signature: [0x4f, 0x67, 0x67, 0x53] }],
  ["audio/mp4", { extension: "m4a", offset: 4, signature: [0x66, 0x74, 0x79, 0x70] }],
]);

type TranscriptionResult = { content: string; languages: string[] };
type TranscriptionProvider = {
  name: string;
  maxBytes: number;
  upload(file: File): Promise<TranscriptionResult>;
};

type ProviderSelection =
  | { provider: TranscriptionProvider; configurationMessage?: never }
  | { provider?: never; configurationMessage: string };

export class TranscriptionError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function selectTranscriptionProvider(env: NodeJS.ProcessEnv = process.env): ProviderSelection {
  const selected = env.TRANSCRIPTION_PROVIDER?.trim().toLowerCase() || "groq";
  if (selected !== "groq") return { configurationMessage: "Set TRANSCRIPTION_PROVIDER=groq to enable AI transcription." };

  const apiKey = env.GROQ_API_KEY?.trim();
  if (!apiKey) return { configurationMessage: "Set GROQ_API_KEY on the server to enable transcription." };

  const model = env.GROQ_TRANSCRIPTION_MODEL?.trim() || defaultGroqModel;
  if (!groqModels.has(model)) {
    return { configurationMessage: "Set GROQ_TRANSCRIPTION_MODEL to whisper-large-v3-turbo or whisper-large-v3." };
  }
  return {
    provider: {
      name: "Groq",
      maxBytes: 25_000_000,
      async upload(file) {
        const client = new OpenAI({
          apiKey,
          baseURL: groqBaseUrl,
          organization: null,
          project: null,
          adminAPIKey: null,
          timeout: 120_000,
          maxRetries: 0,
          logLevel: "off",
          fetchOptions: { redirect: "error" },
          defaultHeaders: { Authorization: `Bearer ${apiKey}` },
        });
        try {
          const response = await client.audio.transcriptions.create({ model, file, response_format: "verbose_json" });
          const detected = typeof response.language === "string" ? response.language.trim() : "";
          return {
            content: typeof response.text === "string" ? response.text.trim() : "",
            languages: /^[a-z][a-z -]{1,39}$/i.test(detected) ? [detected] : [],
          };
        } catch (error) {
          throw groqFailure(error);
        }
      },
    },
  };
}

export function transcriptionAvailability(selection: ProviderSelection): TranscriptionAvailability {
  return selection.provider
    ? { providerName: selection.provider.name }
    : { configurationMessage: selection.configurationMessage };
}

export function validateTranscriptionMetadata(provider: TranscriptionProvider, bytes: number, mimeType: string) {
  if (bytes > provider.maxBytes) {
    throw new TranscriptionError(413, `${provider.name} transcription accepts recordings up to ${provider.maxBytes / 1_000_000} MB.`);
  }
  const format = formats.get(mimeType);
  if (bytes < 1 || !format) {
    throw new TranscriptionError(415, "Transcription requires a valid WebM, MP4, or Ogg recording.");
  }
  return format;
}

export async function transcribeAudio(provider: TranscriptionProvider, audio: Blob, expectedBytes: number, mimeType: string) {
  const format = validateTranscriptionMetadata(provider, audio.size, mimeType);
  const header = new Uint8Array(await audio.slice(format.offset, format.offset + format.signature.length).arrayBuffer());
  if (audio.size !== expectedBytes || !format.signature.every((value, index) => header[index] === value)) {
    throw new TranscriptionError(415, "The saved audio is incomplete or its format could not be verified.");
  }

  const result = await provider.upload(new File([audio], `recording.${format.extension}`, { type: mimeType }));
  if (!result.content) throw new TranscriptionError(422, "No speech could be transcribed from this recording.");
  return result;
}

function groqFailure(error: unknown) {
  if (error instanceof OpenAI.APIConnectionTimeoutError ||
    (error instanceof OpenAI.APIError && (error.status === 408 || error.status === 504))) {
    return new TranscriptionError(504, "Transcription timed out. Retry when you’re ready.");
  }
  if (error instanceof OpenAI.APIError) {
    if (error.code === "insufficient_quota" || error.code === "billing_hard_limit_reached" || error.status === 402) {
      return new TranscriptionError(402, "The Groq project's available quota is exhausted. Check your Groq usage limits before retrying.");
    }
    if (error.status === 429) {
      const wait = Number(error.headers?.get("retry-after"));
      const retry = Number.isSafeInteger(wait) && wait > 0
        ? `Wait at least ${wait} seconds before retrying.`
        : "Check your Groq usage limits before retrying.";
      return new TranscriptionError(429, `Groq’s free usage limit has been reached. ${retry}`);
    }
    if (error.status === 401 || error.status === 403 || error.status === 404) {
      return new TranscriptionError(503, "Check GROQ_API_KEY and the project’s access to the configured transcription model.");
    }
    if (error.status === 413) return new TranscriptionError(413, "Groq rejected the recording because it is too large.");
    if (error.status === 400 || error.status === 415 || error.status === 422) {
      return new TranscriptionError(422, "Groq could not read this audio. Check that the recording plays before retrying.");
    }
    if (error.status && error.status >= 500) {
      return new TranscriptionError(502, "Groq transcription is temporarily unavailable. Try again later.");
    }
  }
  return new TranscriptionError(503, "Could not reach Groq transcription. Try again later.");
}

export function transcriptionFailure(error: unknown) {
  return error instanceof TranscriptionError ? error : new TranscriptionError(503, "Could not finish transcription. Try again later.");
}
