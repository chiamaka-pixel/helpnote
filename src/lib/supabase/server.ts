import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { supabaseConfig } from "./config";
import type { Database } from "./database";

export async function serverSupabase(writable = false) {
  // Suspend at the request boundary before reading configuration while prerendering the app shell.
  const jar = await cookies();
  const { url, key } = supabaseConfig();
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  // Supabase uses the current time to check session expiry.
  await io();
  return createServerClient<Database>(url, key, {
    cookieOptions: { secure },
    cookies: {
      getAll: () => jar.getAll(),
      ...(writable && {
        setAll: (updates: Parameters<SetAllCookies>[0]) => {
          for (const { name, value, options } of updates) jar.set(name, value, options);
        },
      }),
    },
  });
}
