import { admin } from "../_shared/auth.ts";
import { ADMOB_PROVIDER, callbackUrl } from "../_shared/google.ts";

// Google redirects here. Verified by the single-use state created by an admin in admob-oauth-start.
Deno.serve(async (req) => {
  const u = new URL(req.url);
  const state = u.searchParams.get("state") ?? "";
  const code = u.searchParams.get("code");
  const db = admin();
  const { data: st } = await db.from("oauth_states").select("*").eq("state", state).maybeSingle();
  if (!st) return new Response("Invalid or expired request", { status: 400 });
  await db.from("oauth_states").delete().eq("state", state);
  const back = (status: string) => {
    const r = new URL(st.return_to);
    r.searchParams.set("admob", status);
    return Response.redirect(r.toString(), 302);
  };
  if (!code || Date.now() - new Date(st.created_at).getTime() > 15 * 60_000) return back("error");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: Deno.env.get("GOOGLE_CLIENT_ID")!,
      client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET")!,
      redirect_uri: callbackUrl(),
      grant_type: "authorization_code",
    }),
  });
  const tok = await res.json();
  if (!res.ok || !tok.access_token) {
    console.error("google token exchange failed", tok.error);
    return back("error");
  }
  const { data: existing } = await db.from("integration_tokens").select("refresh_token").eq("provider", ADMOB_PROVIDER).maybeSingle();
  await db.from("integration_tokens").upsert({
    provider: ADMOB_PROVIDER,
    access_token: tok.access_token,
    refresh_token: tok.refresh_token ?? existing?.refresh_token ?? null,
    expires_at: new Date(Date.now() + (tok.expires_in ?? 3600) * 1000).toISOString(),
    connected_by: st.user_id,
    updated_at: new Date().toISOString(),
  });
  return back("connected");
});
