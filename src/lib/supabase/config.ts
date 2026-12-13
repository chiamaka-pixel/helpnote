export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("HelpNote's Supabase configuration is missing.");

  const originError = "NEXT_PUBLIC_SUPABASE_URL must be the Supabase project origin, such as https://<project-ref>.supabase.co.";
  let projectUrl: URL;
  try {
    projectUrl = new URL(url);
  } catch {
    throw new Error(originError);
  }
  if (!["http:", "https:"].includes(projectUrl.protocol) ||
    projectUrl.pathname !== "/" || projectUrl.search || projectUrl.hash ||
    projectUrl.username || projectUrl.password) {
    throw new Error(originError);
  }
  return { url, key };
}

export function isWorkspaceOwner(user: { app_metadata?: Record<string, unknown> } | null) {
  return user?.app_metadata?.helpnote_owner === true;
}
