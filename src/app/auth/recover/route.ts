import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { recoveryCookie } from "@/features/auth/recovery";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const destination = request.nextUrl.clone();
  destination.pathname = "/reset-password";
  const code = destination.searchParams.get("code");
  const flowId = destination.searchParams.get("sb_flow_id") ?? undefined;
  destination.search = "";

  if (code) {
    const supabase = await serverSupabase(true);
    let recovery = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") recovery = true;
    });
    const { data, error } = await supabase.auth.exchangeCodeForSession(code, { flowId });
    subscription.unsubscribe();
    if (!error && recovery && isWorkspaceOwner(data.user)) {
      (await cookies()).set(recoveryCookie, data.user.id, {
        httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https", path: "/", maxAge: 900,
      });
    } else if (data.session) {
      await supabase.auth.signOut({ scope: "local" });
    }
  }

  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
