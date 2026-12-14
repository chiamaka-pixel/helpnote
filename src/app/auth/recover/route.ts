import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { recoveryCookie } from "@/features/auth/recovery";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import { serverSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const flowId = request.nextUrl.searchParams.get("sb_flow_id") ?? undefined;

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

  // Keep the callback's browser origin so its recovery cookie survives a proxy's host normalization.
  return new Response(null, {
    status: 303,
    headers: {
      Location: "/reset-password",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
