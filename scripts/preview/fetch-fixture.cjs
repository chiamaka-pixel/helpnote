const upstreamFetch = globalThis.fetch;
let transcriptions = 0;

globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.protocol === "http:" && url.hostname === "127.0.0.1") {
    return upstreamFetch(input, { ...options, redirect: "error" });
  }
  if (url.href === "https://api.groq.com/openai/v1/audio/transcriptions") {
    if (++transcriptions === 1) {
      return Response.json({ error: { message: "Fixture rate limit", code: "rate_limit_exceeded" } }, {
        status: 429, headers: { "retry-after": "1" },
      });
    }
    return Response.json({ text: "Synthetic preview transcript.", language: "english" });
  }
  throw new Error("The HelpNote fixture blocks external fetch requests.");
};
