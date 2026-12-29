// Password verification and token issuance stay in Supabase Auth.
// Resolve the private username mapping on the server, never in the browser.
const origin = "https://aytacabay.com";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "apikey, authorization, content-type",
  "Access-Control-Allow-Methods": "OPTIONS, POST",
  "Cache-Control": "no-store",
  "Content-Type": "application/json",
};
const denied = (status = 401) => new Response(JSON.stringify({
  error: status === 429 ? "Lütfen biraz sonra tekrar deneyin." : "Giriş yapılamadı.",
}), { status, headers });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST" || (req.headers.has("origin") && req.headers.get("origin") !== origin)) {
    return denied(403);
  }
  if (!req.headers.get("content-type")?.startsWith("application/json") ||
      Number(req.headers.get("content-length")) > 4096) return denied(400);

  try {
    const { username, password } = await req.json();
    if (typeof username !== "string" || !/^[a-zA-Z0-9_]{3,48}$/.test(username) ||
        typeof password !== "string" || !password || password.length > 512) return denied();
    const base = Deno.env.get("SUPABASE_URL")!;
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const serviceHeaders = { apikey: secret, Authorization: "Bearer " + secret };
    const owners = await fetch(base + "/rest/v1/site_admins?select=user_id&username=eq." +
      username.toLowerCase(), { headers: serviceHeaders });
    if (!owners.ok) return denied(503);
    const [owner] = await owners.json();
    if (!owner?.user_id) return denied();
    const user = await fetch(base + "/auth/v1/admin/users/" + owner.user_id, { headers: serviceHeaders });
    if (!user.ok) return denied();
    const { email, email_confirmed_at } = await user.json();
    if (!email || !email_confirmed_at) return denied();

    const result = await fetch(base + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY")!, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!result.ok) return denied(result.status === 429 ? 429 : 401);
    const data = await result.json();
    if (data.user?.id !== owner.user_id || !data.access_token) return denied();
    return new Response(JSON.stringify({
      access_token: data.access_token, refresh_token: data.refresh_token,
    }), { headers });
  } catch {
    return denied(400);
  }
});
