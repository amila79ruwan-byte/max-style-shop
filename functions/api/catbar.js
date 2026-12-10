import { readJson } from "../_lib/json.js";
// Category bar on the home page: which main categories show in the 5 boxes, and in what order (1-5, 0 = hidden).
// Public GET: { dresses: 1, phone: 2, toys: 0, ... } for all 8 categories.
// Admin (password): POST { order: { dresses: 1, phone: 2, ... } } saves it. Each number 1-5 can be used once.
// The table is created automatically the first time, so no SQL has to be run.
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const ok = (r, e) => e.ADMIN_PASSWORD && r.headers.get("x-admin-password") === e.ADMIN_PASSWORD;
const KEYS = ["dresses", "phone", "toys", "electric", "umbrella", "bags", "school", "new"];
const DEFAULTS = { dresses: 1, phone: 2, toys: 3, electric: 4, umbrella: 5 };   // used until the admin saves for the first time

async function ensure(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS catbar (k TEXT PRIMARY KEY, pos INTEGER DEFAULT 0)").run();
}
const safe = fn => async ctx => {
  try { return await fn(ctx); }
  catch (e) { return J({ error: "Server error: " + (e && e.message ? e.message : String(e)) }, 500); }
};

export const onRequestGet = safe(async ({ env }) => {
  await ensure(env);
  const { results } = await env.DB.prepare("SELECT k,pos FROM catbar").all();
  const saved = {};
  for (const r of results) if (KEYS.includes(r.k)) saved[r.k] = Number(r.pos) || 0;
  const src = results.length ? saved : DEFAULTS;
  const out = {};
  for (const k of KEYS) out[k] = src[k] || 0;
  return J(out);
});

export const onRequestPost = safe(async ({ request, env }) => {
  if (!ok(request, env)) return J({ error: "Wrong password" }, 401);
  const b = await readJson(request);
  if (!b || !b.order || typeof b.order !== "object") return J({ error: "Bad request" }, 400);
  const used = new Set();
  const rows = [];
  for (const k of KEYS) {
    const n = Number(b.order[k] || 0);
    if (!Number.isInteger(n) || n < 0 || n > 5) return J({ error: "Position must be 1 to 5, or hidden" }, 400);
    if (n > 0) {
      if (used.has(n)) return J({ error: "Position " + n + " is used twice" }, 400);
      used.add(n);
    }
    rows.push([k, n]);
  }
  await ensure(env);
  await env.DB.batch(rows.map(([k, n]) =>
    env.DB.prepare("INSERT INTO catbar (k,pos) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET pos=excluded.pos").bind(k, n)));
  return J({ ok: true });
});
