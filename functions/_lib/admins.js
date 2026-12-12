// Extra admins (staff). The owner is still the ADMIN_PASSWORD secret ("super admin"). Staff are added by the owner with a name + phone,
// create their own password with an SMS code, and sign in with phone + password (or fingerprint). Tables are created on first use.
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
export const SESSION_MS = 7 * 24 * 3600 * 1000;
export const normPhone = p => String(p || "").replace(/\D/g, "");
let ready = false;
export async function ensureAdminTables(env) {
  if (ready) return;
  const q = s => env.DB.prepare(s).run();
  await q("CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, pw_hash TEXT, pw_salt TEXT, blocked INTEGER NOT NULL DEFAULT 0, blocked_until INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, last_login INTEGER NOT NULL DEFAULT 0)");
  await q("CREATE TABLE IF NOT EXISTS admin_sessions (hash TEXT PRIMARY KEY, admin_id INTEGER NOT NULL, exp INTEGER NOT NULL)");
  await q("CREATE TABLE IF NOT EXISTS admin_log (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, admin_id INTEGER NOT NULL, admin_name TEXT NOT NULL, action TEXT NOT NULL, detail TEXT)");
  await q("CREATE TABLE IF NOT EXISTS admin_creds (cred_id TEXT PRIMARY KEY, admin_id INTEGER NOT NULL, x TEXT NOT NULL, y TEXT NOT NULL, counter INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)");
  await q("CREATE TABLE IF NOT EXISTS admin_chal (k TEXT PRIMARY KEY, ch TEXT NOT NULL, exp INTEGER NOT NULL)");
  ready = true;
}
export async function sha256hex(s) { return hex(await crypto.subtle.digest("SHA-256", enc.encode(s))); }

// Password: PBKDF2-SHA256, random salt per admin.
async function pbkdf2(pw, saltHex) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256));
}
export async function makePw(pw) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { pw_salt: salt, pw_hash: await pbkdf2(pw, salt) };
}
export async function checkPw(row, pw) {
  if (!row || !row.pw_hash || !row.pw_salt) return false;
  const h = await pbkdf2(String(pw || ""), row.pw_salt);
  let d = h.length ^ row.pw_hash.length;
  for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ (row.pw_hash.charCodeAt(i) || 0);
  return d === 0;
}
export const goodPw = pw => typeof pw === "string" && pw.length >= 8 && pw.length <= 100;

// true while the admin is blocked (a timed block ends by itself).
export const isBlocked = (row, now = Date.now()) => !!row && row.blocked === 1 && (row.blocked_until === 0 || row.blocked_until > now);

export async function issueSession(env, adminId) {
  await ensureAdminTables(env);
  const tok = hex(crypto.getRandomValues(new Uint8Array(24)));
  const now = Date.now();
  await env.DB.prepare("DELETE FROM admin_sessions WHERE exp<?").bind(now).run();
  await env.DB.prepare("DELETE FROM admin_sessions WHERE admin_id=? AND hash NOT IN (SELECT hash FROM admin_sessions WHERE admin_id=? ORDER BY exp DESC LIMIT 4)").bind(adminId, adminId).run();
  await env.DB.prepare("INSERT INTO admin_sessions (hash,admin_id,exp) VALUES (?,?,?)").bind(await sha256hex(tok), adminId, now + SESSION_MS).run();
  await env.DB.prepare("UPDATE admins SET last_login=? WHERE id=?").bind(now, adminId).run();
  return "T:" + tok;
}
// "T:<token>" -> the admin row (active, not blocked) or null.
export async function adminBySession(env, given) {
  if (!given || !given.startsWith("T:")) return null;
  await ensureAdminTables(env);
  const h = await sha256hex(given.slice(2));
  // admin_id 0 = the owner (signed in with fingerprint)
  if (await env.DB.prepare("SELECT 1 x FROM admin_sessions WHERE hash=? AND admin_id=0 AND exp>?").bind(h, Date.now()).first()) return { id: 0, name: "Owner", owner: true };
  return await env.DB.prepare("SELECT a.id,a.name,a.phone,a.blocked,a.blocked_until FROM admin_sessions s JOIN admins a ON a.id=s.admin_id WHERE s.hash=? AND s.exp>?")
    .bind(h, Date.now()).first().then(r => (r && !isBlocked(r) ? r : null));
}
export const killSessions = (env, adminId) => env.DB.prepare("DELETE FROM admin_sessions WHERE admin_id=?").bind(adminId).run();
export async function logAction(env, adminId, name, action, detail) {
  try {
    await ensureAdminTables(env);
    await env.DB.prepare("INSERT INTO admin_log (ts,admin_id,admin_name,action,detail) VALUES (?,?,?,?,?)")
      .bind(Date.now(), adminId, String(name).slice(0, 80), String(action).slice(0, 120), String(detail || "").slice(0, 300)).run();
    await env.DB.prepare("DELETE FROM admin_log WHERE ts<?").bind(Date.now() - 180 * 24 * 3600 * 1000).run();   // keep 6 months
  } catch (e) { /* the log must never break the shop */ }
}
