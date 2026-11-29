import { admin } from "./auth.ts";

export const ADMOB_PROVIDER = "google_admob";
export const callbackUrl = () => `${Deno.env.get("SUPABASE_URL")}/functions/v1/admob-oauth-callback`;

/** Returns a valid access token, refreshing it with the stored refresh token when needed. */
export async function getAdmobAccessToken(): Promise<string | null> {
  const db = admin();
  const { data: row } = await db.from("integration_tokens").select("*").eq("provider", ADMOB_PROVIDER).maybeSingle();
  if (!row?.refresh_token) return null;
  if (row.access_token && row.expires_at && new Date(row.expires_at).getTime() - 60_000 > Date.now()) {
    return row.access_token;
  }
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: Deno.env.get("GOOGLE_CLIENT_ID")!,
      client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET")!,
      refresh_token: row.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  const tok = await res.json();
  if (!res.ok || !tok.access_token) {
    console.error("google refresh failed", tok.error);
    return null;
  }
  await db.from("integration_tokens").update({
    access_token: tok.access_token,
    expires_at: new Date(Date.now() + (tok.expires_in ?? 3600) * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("provider", ADMOB_PROVIDER);
  return tok.access_token;
}
