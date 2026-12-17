import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isWorkspaceOwner, supabaseConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  const { url, key } = supabaseConfig();
  let response = NextResponse.next({ request });
  const authHeaders = new Headers();
  const supabase = createServerClient(url, key, {
    cookieOptions: { secure: request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https" },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (updates, headers) => {
        for (const { name, value } of updates) request.cookies.set(name, value);
        const refreshed = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll()) refreshed.cookies.set(cookie);
        for (const { name, value, options } of updates) refreshed.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) authHeaders.set(name, value);
        response = refreshed;
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const owner = isWorkspaceOwner(data?.claims ?? null);
  const authPage = ["/login", "/recover", "/reset-password", "/auth/recover"].includes(request.nextUrl.pathname);
  // Login performs its own live user check so revoked owner access cannot bounce between routes.
  if (!authPage && !owner) {
    const destination = request.nextUrl.clone();
    destination.pathname = "/login";
    destination.search = "";
    const redirect = NextResponse.redirect(destination);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }
  for (const [name, value] of authHeaders) response.headers.set(name, value);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/", "/login", "/recover", "/reset-password", "/auth/recover", "/notes/:path*", "/tasks/:path*",
    "/projects/:path*", "/voice-notes/:path*", "/scanner/:path*", "/search/:path*", "/settings/:path*",
    "/calendar/:path*", "/capture/:path*", "/career/:path*", "/studio/:path*",
    "/shifts/:path*", "/habits/:path*", "/goals/:path*", "/journal/:path*", "/lists/:path*", "/expenses/:path*",
  ],
};
