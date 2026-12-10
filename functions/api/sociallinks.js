import { readJson } from "../_lib/json.js";
// "Follow us" icons (bottom of the page and bottom of the side menu).
// Public GET: { facebook: "https://...", whatsapp: "", ... } only for the icons that are switched on (a link left empty is not shown,
//   except WhatsApp, where empty means "use the shop's own WhatsApp number").
// Admin (password): GET returns every row { url, active } for editing, POST { links: { facebook: { url, active }, ... } } saves.
// The table is created automatically the first time, so no SQL has to be run.
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const ok = (r, e) => e.ADMIN_PASSWORD && r.headers.get("x-admin-password") === e.ADMIN_PASSWORD;
const KEYS = ["facebook", "instagram", "tiktok", "youtube", "whatsapp"];

async function ensure(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS social_links (k TEXT PRIMARY KEY, url TEXT DEFAULT '', active INTEGER DEFAULT 1)").run();
}
const safe = fn => async ctx => {
  try { return await fn(ctx); }
  catch (e) { return J({ error: "Server error: " + (e && e.message ? e.message : String(e)) }, 500); }
};

async function allRows(env) {
  await ensure(env);
  const { results } = await env.DB.prepare("SELECT k,url,active FROM social_links").all();
  const m = {};
  for (const k of KEYS) m[k] = { url: "", active: k === "whatsapp" ? 1 : 0 };
  for (const r of results) if (KEYS.includes(r.k)) m[r.k] = { url: r.url || "", active: r.active ? 1 : 0 };
  return m;
}

export const onRequestGet = safe(async ({ request, env }) => {
  const m = await allRows(env);
  if (ok(request, env)) return J(m);
  const out = {};
  for (const k of KEYS) if (m[k].active && (m[k].url || k === "whatsapp")) out[k] = m[k].url;
  return J(out);
});

export const onRequestPost = safe(async ({ request, env }) => {
  if (!ok(request, env)) return J({ error: "Wrong password" }, 401);
  const b = await readJson(request);
  if (!b || !b.links || typeof b.links !== "object") return J({ error: "Bad request" }, 400);
  const rows = [];
  for (const k of KEYS) {
    const row = b.links[k] || {};
    let url = String(row.url || "").trim();
    if (url.length > 300) return J({ error: k + ": link is too long" }, 400);
    if (url && k === "whatsapp" && /^[+\d][\d\s-]{6,}$/.test(url)) url = "https://wa.me/" + url.replace(/\D/g, "");   // a plain number is fine
    if (url && (!/^https:\/\/[^\s"'<>]+$/i.test(url))) return J({ error: k + ": the link must start with https://" }, 400);
    rows.push([k, url, row.active ? 1 : 0]);
  }
  await ensure(env);
  await env.DB.batch(rows.map(([k, url, a]) =>
    env.DB.prepare("INSERT INTO social_links (k,url,active) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET url=excluded.url, active=excluded.active").bind(k, url, a)));
  return J({ ok: true });
});
