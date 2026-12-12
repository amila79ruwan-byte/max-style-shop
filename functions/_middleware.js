// Guard for every /api route.
// 1) The owner ("super admin") sends the ADMIN_PASSWORD in the x-admin-password header. Wrong passwords are counted per IP:
//    ADMIN_MAX_FAILS wrong = locked for 15 minutes (even the right password is refused during the lock). Customers (no header) are never counted.
// 2) Extra admins send "T:<session token>" in the same header (see functions/api/admins.js). A valid, unblocked session is swapped here for the
//    owner password, so every API accepts it; the API then sees x-admin-role = staff and x-admin-id. These role headers are always removed from
//    incoming requests first, so nobody can fake them.
// 3) Every change made by an admin (not GET) is written to the admin activity log.
import { safeEq } from "./_lib/auth.js";
import { adminBySession, logAction } from "./_lib/admins.js";
const ADMIN_MAX_FAILS = 10;
const LOCK_MS = 15 * 60 * 1000;
const FORGET_MS = 60 * 60 * 1000;
const json = (d, s) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json" } });
const PICK = ["action", "id", "code", "status", "cat", "name", "phone", "title", "kind", "check", "all", "hours"];

async function detailOf(request, bodyText) {
  const u = new URL(request.url);
  let d = u.search.slice(0, 80);
  try { const b = JSON.parse(bodyText || "null"); if (b && typeof b === "object") {
    if (b.check === true) return null;       // password checks are not changes
    const o = {}; for (const k of PICK) if (b[k] !== undefined && typeof b[k] !== "object") o[k] = String(b[k]).slice(0, 60);
    d += " " + JSON.stringify(o);
  } } catch (e) {}
  return d.trim();
}

export async function onRequest({ request, env, next, waitUntil }) {
  const given = request.headers.get("x-admin-password");
  const h = new Headers(request.headers);
  const spoof = ["x-admin-role", "x-admin-id", "x-admin-name"].some(k => h.has(k));
  ["x-admin-role", "x-admin-id", "x-admin-name"].forEach(k => h.delete(k));
  if (!given || !env.ADMIN_PASSWORD || !env.DB) return next(spoof ? new Request(request, { headers: h }) : request);

  let who = null;   // { id, name, role }
  try {
    if (given.startsWith("T:")) {
      const a = await adminBySession(env, given);
      if (a) who = { id: a.id, name: a.name, role: a.owner ? "super" : "staff" };
      // a bad/expired/blocked session is simply not an admin; it is not counted as a wrong password
    } else {
      const k = "adminall:" + (request.headers.get("cf-connecting-ip") || "unknown");
      const now = Date.now();
      const row = await env.DB.prepare("SELECT n,locked_until,updated FROM login_attempts WHERE k=?").bind(k).first();
      if (row && row.locked_until > now) {
        const mins = Math.max(1, Math.ceil((row.locked_until - now) / 60000));
        return json({ error: "Too many wrong attempts. Try again in " + mins + " minutes." }, 429);
      }
      if (safeEq(given, env.ADMIN_PASSWORD)) {
        who = { id: 0, name: "Owner", role: "super" };
        if (row && row.n > 0) await env.DB.prepare("DELETE FROM login_attempts WHERE k=?").bind(k).run();
      } else {
        let n = row ? row.n : 0;
        if (row && ((row.locked_until && row.locked_until <= now) || now - row.updated > FORGET_MS)) n = 0;
        n++;
        await env.DB.prepare("INSERT INTO login_attempts (k,n,locked_until,updated) VALUES (?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, locked_until=excluded.locked_until, updated=excluded.updated")
          .bind(k, n, n >= ADMIN_MAX_FAILS ? now + LOCK_MS : 0, now).run();
      }
    }
  } catch (e) { /* if the counter fails, the shop keeps working (each endpoint still checks the password) */ }

  if (!who) return next(spoof ? new Request(request, { headers: h }) : request);
  const m = request.method;
  const mutating = m !== "GET" && m !== "HEAD" && m !== "OPTIONS";
  let bodyText = "";
  if (mutating && Number(request.headers.get("content-length") || 0) < 3e6) { try { bodyText = await request.clone().text(); } catch (e) {} }
  if (given.startsWith("T:")) h.set("x-admin-password", env.ADMIN_PASSWORD);
  h.set("x-admin-role", who.role); h.set("x-admin-id", String(who.id)); h.set("x-admin-name", encodeURIComponent(who.name));
  const res = await next(new Request(request, { headers: h }));
  if (mutating) {
    const p = (async () => {
      const det = await detailOf(request, bodyText);
      if (det === null) return;
      let act = m + " " + new URL(request.url).pathname.replace(/^\/api\//, "");
      try { const b = JSON.parse(bodyText); if (b && b.action) act += ":" + String(b.action).slice(0, 30); } catch (e) {}
      await logAction(env, who.id, who.name, act, det + " [" + res.status + "]");
    })();
    if (waitUntil) waitUntil(p); else await p;
  }
  return res;
}
