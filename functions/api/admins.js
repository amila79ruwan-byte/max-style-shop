// Extra admins: owner adds/removes/blocks them and reads their activity; they create a password with an SMS code, sign in with phone + password
// or fingerprint, change their password. Roles come from the x-admin-role header that functions/_middleware.js sets (and always strips from clients).
import { smsEnabled, sendCode, checkCode } from "../_lib/smscode.js";
import { smsDiagnose } from "../_lib/sms.js";
import { hit } from "../_lib/ratelimit.js";
import { ensureAdminTables, makePw, checkPw, goodPw, isBlocked, issueSession, killSessions, logAction, normPhone } from "../_lib/admins.js";
import { verifyRegistration, verifyAssertion, b64u } from "../_lib/webauthn.js";
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const ip = r => r.headers.get("cf-connecting-ip") || "unknown";
const canon = p => { const d = normPhone(p); return d.length >= 9 ? "0" + d.slice(-9) : ""; };
const WAIT = 15 * 60 * 1000;
const who = r => ({ role: r.headers.get("x-admin-role") || "", id: Number(r.headers.get("x-admin-id") || 0), name: decodeURIComponent(r.headers.get("x-admin-name") || "") });
const status = a => !a.pw_hash ? "waiting" : isBlocked(a) ? "blocked" : "active";
const newChal = async (env, k) => {
  const ch = b64u.enc(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare("INSERT INTO admin_chal (k,ch,exp) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET ch=excluded.ch, exp=excluded.exp").bind(k, ch, Date.now() + 5 * 60000).run();
  return ch;
};
const takeChal = async (env, k) => {   // single use
  const r = await env.DB.prepare("SELECT ch,exp FROM admin_chal WHERE k=?").bind(k).first();
  await env.DB.prepare("DELETE FROM admin_chal WHERE k=?").bind(k).run();
  return r && r.exp > Date.now() ? r.ch : null;
};

export async function onRequestGet({ request, env }) {
  if (!env.DB) return J({ error: "No database" }, 500);
  await ensureAdminTables(env);
  const w = who(request), q = new URL(request.url).searchParams;
  if (!w.role) return J({ error: "Wrong password" }, 401);
  if (q.has("me")) {
    const n = (await env.DB.prepare("SELECT COUNT(*) n FROM admin_creds WHERE admin_id=?").bind(w.id).first()).n;
    return J({ role: w.role, name: w.name, fingerprints: n, sms: smsEnabled(env) });
  }
  if (w.role !== "super") return J({ error: "Only the owner can do this" }, 403);
  if (q.has("log")) {
    const aid = q.get("admin"), lim = Math.min(Number(q.get("limit")) || 100, 300);
    const rows = aid !== null && aid !== "" ? await env.DB.prepare("SELECT ts,admin_id,admin_name,action,detail FROM admin_log WHERE admin_id=? ORDER BY id DESC LIMIT ?").bind(Number(aid), lim).all()
      : await env.DB.prepare("SELECT ts,admin_id,admin_name,action,detail FROM admin_log ORDER BY id DESC LIMIT ?").bind(lim).all();
    return J({ log: rows.results });
  }
  const rows = await env.DB.prepare("SELECT id,name,phone,pw_hash,blocked,blocked_until,created,last_login FROM admins ORDER BY id").all();
  return J({ sms: smsEnabled(env), admins: rows.results.map(a => ({ id: a.id, name: a.name, phone: a.phone, status: status(a), blocked_until: a.blocked ? a.blocked_until : 0, created: a.created, last_login: a.last_login })) });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return J({ error: "No database" }, 500);
  await ensureAdminTables(env);
  let b; try { b = await request.json(); } catch (e) { return J({ error: "Bad request" }, 400); }
  const act = b.action, w = who(request), origin = new URL(request.url).origin, rpId = new URL(request.url).hostname;

  // ---- no sign-in needed ----
  if (act === "login") {
    const phone = canon(b.phone);
    if (!(await hit(env, "adminlogin:" + phone, 8, WAIT)) || !(await hit(env, "adminloginip:" + ip(request), 30, WAIT))) return J({ error: "Too many tries. Please wait 15 minutes." }, 429);
    const a = await env.DB.prepare("SELECT * FROM admins WHERE phone=?").bind(phone).first();
    const good = await checkPw(a || { pw_hash: "x", pw_salt: "00" }, b.password);
    if (!a || !good) return J({ error: "Wrong phone number or password" }, 401);
    if (isBlocked(a)) return J({ error: "Your access is blocked. Please contact the owner." }, 403);
    await logAction(env, a.id, a.name, "login", "password");
    return J({ token: await issueSession(env, a.id), name: a.name });
  }
  if (act === "sendCode") {   // first password or forgotten password; same answer whether or not the phone is an admin
    if (!smsEnabled(env)) return J({ error: "SMS is not set up yet. Please ask the owner." }, 400);
    const phone = canon(b.phone); if (!phone) return J({ error: "Enter a valid phone number" }, 400);
    const a = await env.DB.prepare("SELECT id,blocked,blocked_until FROM admins WHERE phone=?").bind(phone).first();
    if (a && !isBlocked(a)) { const r = await sendCode(env, "admin", phone, ip(request)); if (!r.ok) return J({ error: r.error }, r.status); }
    return J({ ok: true });
  }
  if (act === "setPassword") {
    const phone = canon(b.phone);
    if (!goodPw(b.password)) return J({ error: "Password must be at least 8 characters" }, 400);
    if (!(await checkCode(env, "admin", phone, b.code))) return J({ error: "The code is wrong or expired" }, 401);
    const a = await env.DB.prepare("SELECT * FROM admins WHERE phone=?").bind(phone).first();
    if (!a || isBlocked(a)) return J({ error: "The code is wrong or expired" }, 401);
    const p = await makePw(b.password);
    await env.DB.prepare("UPDATE admins SET pw_hash=?, pw_salt=? WHERE id=?").bind(p.pw_hash, p.pw_salt, a.id).run();
    await killSessions(env, a.id);
    await logAction(env, a.id, a.name, a.pw_hash ? "password reset (SMS)" : "password created (SMS)", "");
    return J({ token: await issueSession(env, a.id), name: a.name });
  }
  if (act === "fpChallenge") {   // fingerprint login, step 1
    if (!(await hit(env, "adminfp:" + ip(request), 30, WAIT))) return J({ error: "Too many tries" }, 429);
    const c = await env.DB.prepare("SELECT cred_id FROM admin_creds WHERE cred_id=?").bind(String(b.cred || "")).first();
    if (!c) return J({ error: "Fingerprint is not set up on this phone" }, 404);
    return J({ challenge: await newChal(env, "login:" + c.cred_id), rpId });
  }
  if (act === "fpLogin") {
    const c = await env.DB.prepare("SELECT * FROM admin_creds WHERE cred_id=?").bind(String(b.cred || "")).first();
    const ch = c && await takeChal(env, "login:" + c.cred_id);
    if (!c || !ch) return J({ error: "Fingerprint login failed" }, 401);
    try {
      const counter = await verifyAssertion(b, c, ch, origin, rpId);
      await env.DB.prepare("UPDATE admin_creds SET counter=? WHERE cred_id=?").bind(counter, c.cred_id).run();
    } catch (e) { return J({ error: "Fingerprint login failed" }, 401); }
    if (c.admin_id === 0) { await logAction(env, 0, "Owner", "login", "fingerprint"); return J({ token: await issueSession(env, 0), name: "Owner" }); }
    const a = await env.DB.prepare("SELECT * FROM admins WHERE id=?").bind(c.admin_id).first();
    if (!a || !a.pw_hash) return J({ error: "Fingerprint login failed" }, 401);
    if (isBlocked(a)) return J({ error: "Your access is blocked. Please contact the owner." }, 403);
    await logAction(env, a.id, a.name, "login", "fingerprint");
    return J({ token: await issueSession(env, a.id), name: a.name });
  }

  // ---- signed in ----
  if (!w.role) return J({ error: "Wrong password" }, 401);
  // fingerprint set-up: for the owner (id 0) and for every admin
  if (act === "fpBegin") return J({ challenge: await newChal(env, "reg:" + w.id), rpId, userId: String(w.id), name: w.name });
  if (act === "fpFinish") {
    const ch = await takeChal(env, "reg:" + w.id);
    if (!ch) return J({ error: "Try again" }, 400);
    try {
      const k = await verifyRegistration(b, ch, origin, rpId);
      await env.DB.prepare("INSERT OR REPLACE INTO admin_creds (cred_id,admin_id,x,y,counter,created) VALUES (?,?,?,?,0,?)").bind(k.credId, w.id, k.x, k.y, Date.now()).run();
      await logAction(env, w.id, w.name, "fingerprint added", "");
      return J({ ok: true, cred: k.credId });
    } catch (e) { return J({ error: "Could not set up the fingerprint on this phone" }, 400); }
  }
  if (act === "fpRemove") {
    await env.DB.prepare("DELETE FROM admin_creds WHERE admin_id=?").bind(w.id).run();
    await logAction(env, w.id, w.name, "fingerprint removed", "");
    return J({ ok: true });
  }
  if (w.role === "staff") {
    if (act === "changePassword") {
      const a = await env.DB.prepare("SELECT * FROM admins WHERE id=?").bind(w.id).first();
      if (!(await hit(env, "adminchg:" + w.id, 8, WAIT))) return J({ error: "Too many tries. Please wait." }, 429);
      if (!a || !(await checkPw(a, b.current))) return J({ error: "Your current password is wrong" }, 401);
      if (!goodPw(b.password)) return J({ error: "New password must be at least 8 characters" }, 400);
      const p = await makePw(b.password);
      await env.DB.prepare("UPDATE admins SET pw_hash=?, pw_salt=? WHERE id=?").bind(p.pw_hash, p.pw_salt, w.id).run();
      await killSessions(env, w.id);   // other phones must sign in again
      await logAction(env, w.id, w.name, "password changed", "");
      return J({ ok: true, token: await issueSession(env, w.id) });
    }
    return J({ error: "Only the owner can do this" }, 403);
  }

  // ---- owner only ----
  if (act === "smsTest") return J(await smsDiagnose(env, canon(b.phone)));   // sends one test SMS and shows the gateway answer
  if (act === "add") {
    const name = String(b.name || "").trim().slice(0, 60), phone = canon(b.phone);
    if (!name || !phone) return J({ error: "Enter the name and a valid phone number" }, 400);
    if (await env.DB.prepare("SELECT 1 x FROM admins WHERE phone=?").bind(phone).first()) return J({ error: "This phone number is already an admin" }, 409);
    await env.DB.prepare("INSERT INTO admins (name,phone,created) VALUES (?,?,?)").bind(name, phone, Date.now()).run();
    return J({ ok: true });
  }
  const id = Number(b.id);
  const a = id ? await env.DB.prepare("SELECT * FROM admins WHERE id=?").bind(id).first() : null;
  if (!a) return J({ error: "Admin not found" }, 404);
  if (act === "remove") {
    await killSessions(env, id);
    await env.DB.prepare("DELETE FROM admin_creds WHERE admin_id=?").bind(id).run();
    await env.DB.prepare("DELETE FROM admins WHERE id=?").bind(id).run();   // their log entries stay
    return J({ ok: true });
  }
  if (act === "block") {   // hours = 0: until you unblock
    const hrs = Math.max(0, Math.min(Number(b.hours) || 0, 24 * 365));
    await env.DB.prepare("UPDATE admins SET blocked=1, blocked_until=? WHERE id=?").bind(hrs ? Date.now() + hrs * 3600000 : 0, id).run();
    await killSessions(env, id);
    return J({ ok: true });
  }
  if (act === "unblock") { await env.DB.prepare("UPDATE admins SET blocked=0, blocked_until=0 WHERE id=?").bind(id).run(); return J({ ok: true }); }
  return J({ error: "Unknown action" }, 400);
}
