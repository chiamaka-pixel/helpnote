export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || (site && site !== "same-origin")) return false;

  const url = new URL(request.url);
  const protocol = request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1);
  if (protocol !== "https" && protocol !== "http") return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  // The proxy host must be a single authority, without userinfo, paths or delimiters.
  if (/[\s,@/\\?#]/u.test(host)) return false;
  return origin === `${protocol}://${host}`;
}
