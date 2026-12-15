export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) {
    const missing = [!url && "NEXT_PUBLIC_SUPABASE_URL", !key && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"].filter(Boolean);
    throw new Error(`HelpNote's Supabase configuration is missing: ${missing.join(", ")}.`);
  }
  return { url: supabaseProjectOrigin(url), key };
}

export function supabaseProjectOrigin(url: string) {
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
  return projectUrl.origin;
}

export function isWorkspaceOwner(user: { app_metadata?: Record<string, unknown> } | null) {
  return user?.app_metadata?.helpnote_owner === true;
}
