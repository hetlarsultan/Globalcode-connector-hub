import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { admin, getCaller, json } from "../_shared/auth.ts";
import { callbackUrl } from "../_shared/google.ts";

// Admin-only: returns the Google consent URL for the AdMob read-only scope.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await getCaller(req);
  if (!caller?.isAdmin) return json({ error: "forbidden" }, 403);
  const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
  if (!clientId || !Deno.env.get("GOOGLE_CLIENT_SECRET")) return json({ error: "google_not_configured" }, 400);

  let returnTo = "";
  try { returnTo = String((await req.json())?.return_to ?? ""); } catch { /* empty body */ }
  let origin: URL;
  try { origin = new URL(returnTo); } catch { return json({ error: "invalid_return_to" }, 400); }
  if (origin.protocol !== "https:" && origin.hostname !== "localhost") return json({ error: "invalid_return_to" }, 400);

  const db = admin();
  await db.from("oauth_states").delete().lt("created_at", new Date(Date.now() - 15 * 60_000).toISOString());
  const state = crypto.randomUUID() + crypto.randomUUID();
  await db.from("oauth_states").insert({ state, user_id: caller.userId, return_to: origin.toString() });

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl(),
    response_type: "code",
    scope: "https://www.googleapis.com/auth/admob.readonly https://www.googleapis.com/auth/admob.report",
    access_type: "offline",
    prompt: "consent",
    state,
  }).toString();
  return json({ url: url.toString() });
});
