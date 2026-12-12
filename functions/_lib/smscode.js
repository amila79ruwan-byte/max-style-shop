// SMS verification codes (6 digits, valid 10 minutes, 5 wrong tries, max 5 SMS per phone per hour).
// Codes are stored only as a hash (sms_codes table, created by itself if missing). Works only when the SMS gateway is set up (see sms.js).
import { sendSms, smsEnabled } from "./sms.js";
import { hit } from "./ratelimit.js";
const TTL_MS = 10 * 60 * 1000;
const RESEND_MS = 45 * 1000;      // at least this long between two SMS to the same phone
const MAX_TRIES = 5;
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const hashCode = async (env, k, code) => hex(await crypto.subtle.digest("SHA-256", enc.encode("sms:" + k + ":" + code + ":" + (env.PIN_PEPPER || ""))));
let ready = false;
async function ensure(env) {
  if (ready) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS sms_codes (k TEXT PRIMARY KEY, code_hash TEXT NOT NULL, exp INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, sent INTEGER NOT NULL DEFAULT 0)").run();
  ready = true;
}
export { smsEnabled };

// purpose: "signup" | "reset". Returns { ok:true } or { ok:false, status, error }.
export async function sendCode(env, purpose, phone, ip) {
  await ensure(env);
  if (!(await hit(env, "smsph:" + phone, 5, 3600000)) || !(await hit(env, "smsip:" + ip, 10, 3600000)))
    return { ok: false, status: 429, error: "Too many codes requested. Please try again later." };
  const k = purpose + ":" + phone, now = Date.now();
  const old = await env.DB.prepare("SELECT sent FROM sms_codes WHERE k=?").bind(k).first();
  if (old && now - old.sent < RESEND_MS) return { ok: false, status: 429, error: "Please wait a little before asking for a new code." };
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  await env.DB.prepare("INSERT INTO sms_codes (k,code_hash,exp,tries,sent) VALUES (?,?,?,0,?) ON CONFLICT(k) DO UPDATE SET code_hash=excluded.code_hash, exp=excluded.exp, tries=0, sent=excluded.sent")
    .bind(k, await hashCode(env, k, code), now + TTL_MS, now).run();
  const sent = await sendSms(env, phone, "Max Style code: " + code + ". Valid for 10 minutes. Do not share it with anyone.");
  if (!sent) { await env.DB.prepare("DELETE FROM sms_codes WHERE k=?").bind(k).run(); return { ok: false, status: 502, error: "Could not send the SMS. Please try again, or WhatsApp us." }; }
  return { ok: true };
}

// true when the code is right (it is used up at once).
export async function checkCode(env, purpose, phone, code) {
  await ensure(env);
  code = String(code || "").replace(/\D/g, "");
  const k = purpose + ":" + phone, now = Date.now();
  const row = await env.DB.prepare("SELECT code_hash,exp,tries FROM sms_codes WHERE k=?").bind(k).first();
  if (!row || row.exp < now || row.tries >= MAX_TRIES || code.length !== 6) {
    if (row && (row.exp < now || row.tries >= MAX_TRIES)) await env.DB.prepare("DELETE FROM sms_codes WHERE k=?").bind(k).run();
    else if (row) await env.DB.prepare("UPDATE sms_codes SET tries=tries+1 WHERE k=?").bind(k).run();
    return false;
  }
  const good = (await hashCode(env, k, code)) === row.code_hash;
  if (good) await env.DB.prepare("DELETE FROM sms_codes WHERE k=?").bind(k).run();
  else await env.DB.prepare("UPDATE sms_codes SET tries=tries+1 WHERE k=?").bind(k).run();
  return good;
}
