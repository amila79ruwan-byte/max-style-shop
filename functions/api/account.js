import { hit } from "../_lib/ratelimit.js";
import { isAdmin } from "../_lib/auth.js";
import { smsEnabled, sendCode, checkCode } from "../_lib/smscode.js";
import { TOKEN_MS, issueToken, customerByToken, revokeToken, revokeAllTokens } from "../_lib/token.js";
// Customer accounts: sign up / sign in with phone + 4-digit PIN, profile, saved addresses, and order history.
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json" } });
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const normPhone = p => String(p || "").replace(/\D/g, "");
const DISTRICTS = ["Colombo","Gampaha","Kalutara","Kandy","Matale","Nuwara Eliya","Galle","Matara","Hambantota","Jaffna","Kilinochchi","Mannar","Vavuniya","Mullaitivu","Batticaloa","Ampara","Trincomalee","Kurunegala","Puttalam","Anuradhapura","Polonnaruwa","Badulla","Monaragala","Ratnapura","Kegalle"];
const MAX_ADDR = 10;
// PIN hashing: PBKDF2-SHA256 with a random salt per customer (Cloudflare allows up to 100000 iterations).
// Stored as "p1$iters$salt$hash", or "p2$..." when the optional PIN_PEPPER secret is set (a server-only secret
// mixed in, so a stolen database alone cannot be brute-forced). Do NOT remove PIN_PEPPER once p2 hashes exist.
// Old accounts (plain SHA-256, 64 hex chars) still sign in, and are upgraded automatically on their next login.
const PBKDF2_ITERS = 100000;
const fromHex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
async function pbkdf2(secret, saltBytes, iters) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations: iters }, key, 256));
}
async function hashPin(env, phone, pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const pep = env.PIN_PEPPER ? String(env.PIN_PEPPER) : "";
  const h = await pbkdf2(pep + ":" + phone + ":" + pin, salt, PBKDF2_ITERS);
  return (pep ? "p2" : "p1") + "$" + PBKDF2_ITERS + "$" + hex(salt) + "$" + h;
}
const sameStr = (a, b) => {   // constant-time compare of two strings
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
async function legacyHash(phone, pin) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode("maxstyle:" + phone + ":" + pin)));
}
// Returns true when the PIN matches the stored hash (new or old format).
async function verifyPin(env, stored, phone, pin) {
  stored = String(stored || "");
  const parts = stored.split("$");
  if (parts.length === 4 && (parts[0] === "p1" || parts[0] === "p2")) {
    const pep = parts[0] === "p2" ? String(env.PIN_PEPPER || "") : "";
    if (parts[0] === "p2" && !pep) return false;
    return sameStr(await pbkdf2(pep + ":" + phone + ":" + pin, fromHex(parts[2]), parseInt(parts[1], 10)), parts[3]);
  }
  return sameStr(await legacyHash(phone, pin), stored);
}
const isLegacy = stored => !/^p[12]\$/.test(String(stored || ""));
// ---- Login rate limit: stops PIN guessing. Counters live in the login_attempts table (see migrate_login_attempts.sql). ----
const PHONE_MAX_FAILS = 5;     // wrong PINs allowed for one phone number
const IP_MAX_FAILS = 20;       // wrong attempts allowed from one IP address
const LOCK_MS = 15 * 60 * 1000; // lock time: 15 minutes
const FORGET_MS = 60 * 60 * 1000; // old failed attempts are forgotten after 1 hour
const clientIp = req => req.headers.get("cf-connecting-ip") || "unknown";
const tooMany = until => J({ error: "Too many wrong attempts. Try again in " + Math.max(1, Math.ceil((until - Date.now()) / 60000)) + " minutes." }, 429);

// Returns the time (ms) until which any of these keys is locked, or 0 if none.
async function lockedUntil(env, keys) {
  const now = Date.now();
  let until = 0;
  for (const k of keys) {
    const r = await env.DB.prepare("SELECT locked_until FROM login_attempts WHERE k=?").bind(k).first();
    if (r && r.locked_until > now && r.locked_until > until) until = r.locked_until;
  }
  return until;
}
async function addFail(env, k, max) {
  const now = Date.now();
  const r = await env.DB.prepare("SELECT n,locked_until,updated FROM login_attempts WHERE k=?").bind(k).first();
  let n = r ? r.n : 0;
  if (r && ((r.locked_until && r.locked_until <= now) || now - r.updated > FORGET_MS)) n = 0;   // lock ended or very old: start again
  n++;
  await env.DB.prepare("INSERT INTO login_attempts (k,n,locked_until,updated) VALUES (?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, locked_until=excluded.locked_until, updated=excluded.updated")
    .bind(k, n, n >= max ? now + LOCK_MS : 0, now).run();
}
async function clearFails(env, k) {
  await env.DB.prepare("DELETE FROM login_attempts WHERE k=?").bind(k).run();
}

// Login lasts 30 days. Every time the customer uses the site, the time is extended again
// (when less than half is left), so someone who keeps using the shop stays signed in.
// (Tokens are stored only as hashes: see _lib/token.js.)
const me = (env, tok) => customerByToken(env, tok, "c.id,c.phone,c.name,c.phone2,c.district,c.address");

// Saved addresses of one customer (default first).
async function addressesOf(env, cid) {
  const { results } = await env.DB.prepare(
    "SELECT id,name,phone,phone2,district,city,postal,address,is_default FROM addresses WHERE customer_id=? ORDER BY is_default DESC, id DESC"
  ).bind(cid).all();
  return results;
}

// Order history: the customer's orders are matched by the last 9 digits of the phone number.
export async function onRequestGet({ request, env }) {
  // Token comes in the Authorization header (keeps it out of URLs / logs). The ?token= form still works for old pages.
  const bearer = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const p = await me(env, bearer || new URL(request.url).searchParams.get("token") || "");
  if (!p) return J({ error: "Please sign in" }, 401);
  let addrs = await addressesOf(env, p.id);
  // First time: turn the old single address (if any) into the first saved address, as the default.
  if (!addrs.length && p.address && p.district) {
    await env.DB.prepare(
      "INSERT INTO addresses (customer_id,name,phone,phone2,district,city,postal,address,is_default,created) VALUES (?,?,?,?,?,?,?,?,1,?)"
    ).bind(p.id, p.name, p.phone, p.phone2 || "", p.district, "", "", p.address, Date.now()).run();
    addrs = await addressesOf(env, p.id);
  }
  const { results } = await env.DB.prepare(
    "SELECT id,name,phone1,phone2,district,address,items,total,status,created FROM orders WHERE customer_id=? ORDER BY id DESC LIMIT 50"
  ).bind(p.id).all();
  const orders = results.map(o => {
    let items = [];
    try { items = JSON.parse(o.items || "[]"); } catch (e) {}
    return { ...o, code: "MS-" + (1000 + o.id), items };
  });
  return J({ profile: p, orders, addresses: addrs });
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch (e) { return J({ error: "Bad request" }, 400); }
  const act = b.action;

  // Admin: reset a customer's PIN (used from the PIN reset page).
  if (act === "adminReset") {
    // Wrong passwords are counted and locked by functions/_middleware.js (10 wrong = 15 minutes for the whole admin area), so this page needs no counter of its own.
    if (!isAdmin(request, env)) return J({ error: "Wrong password" }, 401);
    const phone = normPhone(b.phone), pin = String(b.new_pin || "");
    if (phone.length < 9) return J({ error: "Enter a valid phone number" }, 400);
    if (!/^\d{4}$/.test(pin)) return J({ error: "New PIN must be 4 digits" }, 400);
    const row = await env.DB.prepare("SELECT id FROM customers WHERE phone=?").bind(phone).first();
    if (!row) return J({ error: "No account with this phone number" }, 404);
    await env.DB.prepare("UPDATE customers SET pin_hash=? WHERE id=?").bind(await hashPin(env, phone, pin), row.id).run();
    await revokeAllTokens(env, row.id);   // the old PIN may have been stolen: sign the customer out everywhere
    await clearFails(env, "phone:" + phone);   // a locked customer can sign in with the new PIN right away
    return J({ ok: true });
  }

  // SMS code for sign up or for a forgotten PIN. When the SMS gateway is not set up it answers { sms:false } and the pages skip the code step.
  if (act === "sendCode") {
    if (!smsEnabled(env)) return J({ ok: true, sms: false });
    const purpose = b.purpose === "reset" ? "reset" : "signup";
    const phone = normPhone(b.phone);
    if (phone.length < 9) return J({ error: "Enter a valid phone number" }, 400);
    const acct = await env.DB.prepare("SELECT id FROM customers WHERE phone=?").bind(phone).first();
    if (purpose === "signup" && acct) return J({ error: "This phone number already has an account. Please sign in." }, 409);
    if (purpose === "reset" && !acct) return J({ ok: true, sms: true });   // same answer as for a real account: nobody can find out who has an account
    const r = await sendCode(env, purpose, phone, clientIp(request));
    return r.ok ? J({ ok: true, sms: true }) : J({ error: r.error }, r.status);
  }

  // Forgotten PIN: new PIN with the SMS code. Wrong codes are limited (5 tries per code).
  if (act === "resetPin") {
    if (!smsEnabled(env)) return J({ error: "SMS reset is not available. Please WhatsApp us." }, 400);
    const phone = normPhone(b.phone), pin = String(b.new_pin || "");
    if (phone.length < 9) return J({ error: "Enter a valid phone number" }, 400);
    if (!/^\d{4}$/.test(pin)) return J({ error: "New PIN must be 4 digits" }, 400);
    if (!(await checkCode(env, "reset", phone, b.code))) return J({ error: "The code is wrong or expired" }, 401);
    const row = await env.DB.prepare("SELECT id FROM customers WHERE phone=?").bind(phone).first();
    if (!row) return J({ error: "The code is wrong or expired" }, 401);
    await env.DB.prepare("UPDATE customers SET pin_hash=? WHERE id=?").bind(await hashPin(env, phone, pin), row.id).run();
    await revokeAllTokens(env, row.id);
    await clearFails(env, "phone:" + phone);
    return J({ ok: true, token: await issueToken(env, row.id) });   // signed in right away
  }

  if (act === "signup" || act === "login") {
    const phone = normPhone(b.phone), pin = String(b.pin || "");
    if (phone.length < 9) return J({ error: "Enter a valid phone number" }, 400);
    if (!/^\d{4}$/.test(pin)) return J({ error: "PIN must be 4 digits" }, 400);
    const pKey = "phone:" + phone, iKey = "ip:" + clientIp(request);
    if (act === "login") {
      const lock = await lockedUntil(env, [pKey, iKey]);
      if (lock) return tooMany(lock);
    }
    const row = await env.DB.prepare("SELECT id,pin_hash FROM customers WHERE phone=?").bind(phone).first();
    let tok;
    if (act === "signup") {
      if (row) return J({ error: "This phone number already has an account. Please sign in." }, 409);
      // Max 5 new accounts per hour per connection: stops mass fake sign-ups.
      if (!(await hit(env, "signup:" + clientIp(request), 5, 3600000))) return J({ error: "Too many sign-ups from this connection. Please try again later." }, 429);
      const name = String(b.name || "").trim().slice(0, 100);
      if (!name) return J({ error: "Enter your name" }, 400);
      // With the SMS gateway set up, the phone number must be confirmed with a code first.
      if (smsEnabled(env) && !(await checkCode(env, "signup", phone, b.code))) return J({ error: "The SMS code is wrong or expired" }, 401);
      await env.DB.prepare(
        "INSERT INTO customers (phone,name,phone2,district,address,pin_hash,created) VALUES (?,?,?,?,?,?,?)"
      ).bind(phone, name, normPhone(b.phone2) || null, DISTRICTS.includes(String(b.district || "")) ? String(b.district) : "", String(b.address || "").trim().slice(0, 500), await hashPin(env, phone, pin), Date.now()).run();
      const made = await env.DB.prepare("SELECT id FROM customers WHERE phone=?").bind(phone).first();
      tok = await issueToken(env, made.id);
    } else {
      if (!row || !(await verifyPin(env, row.pin_hash, phone, pin))) {
        await addFail(env, pKey, PHONE_MAX_FAILS);
        await addFail(env, iKey, IP_MAX_FAILS);
        return J({ error: "Wrong phone number or PIN" }, 401);
      }
      await clearFails(env, pKey);
      // A new sign-in token for this device. Other devices stay signed in (up to 5 at once).
      tok = await issueToken(env, row.id);
      // Old SHA-256 hash: re-save it with the stronger hash now that we know the PIN.
      if (isLegacy(row.pin_hash)) await env.DB.prepare("UPDATE customers SET pin_hash=? WHERE id=?").bind(await hashPin(env, phone, pin), row.id).run();
    }
    return J({ ok: true, token: tok });
  }

  // Everything below needs a valid token.
  const p = await me(env, b.token);
  if (!p) return J({ error: "Please sign in" }, 401);

  // Customer confirms they received an order that is packed or out for delivery.
  if (act === "confirm") {
    const id = parseInt(String(b.code || "").replace(/\D/g, ""), 10) - 1000;
    const o = await env.DB.prepare("SELECT id,status FROM orders WHERE id=? AND customer_id=?")
      .bind(id, p.id).first();
    if (!o) return J({ error: "Order not found" }, 404);
    if (o.status !== "out") return J({ error: "You can confirm only after the order is out for delivery" }, 400);
    await env.DB.prepare("UPDATE orders SET status='delivered' WHERE id=?").bind(id).run();
    return J({ ok: true });
  }

  if (act === "update") {
    const name = String(b.name || "").trim().slice(0, 100);
    if (!name) return J({ error: "Enter your name" }, 400);
    await env.DB.prepare("UPDATE customers SET name=?,phone2=?,district=?,address=? WHERE id=?")
      .bind(name, normPhone(b.phone2) || null, DISTRICTS.includes(String(b.district || "")) ? String(b.district) : "", String(b.address || "").trim().slice(0, 500), p.id).run();
    return J({ ok: true });
  }

  // Saved addresses: add a new one, or edit one (when b.id is given).
  if (act === "addrSave") {
    const name = String(b.name || "").trim().slice(0, 100);
    const phone = normPhone(b.phone), phone2 = normPhone(b.phone2);
    const district = String(b.district || "").trim();
    const city = String(b.city || "").trim().slice(0, 80);
    const postal = String(b.postal || "").trim().slice(0, 10);
    const address = String(b.address || "").trim().slice(0, 500);
    if (!name) return J({ error: "Enter the name" }, 400);
    if (phone.length < 9) return J({ error: "Enter a valid phone number" }, 400);
    if (phone2 && phone2.length < 9) return J({ error: "Enter a valid second phone number" }, 400);
    if (!DISTRICTS.includes(district)) return J({ error: "Select a district" }, 400);
    if (!city) return J({ error: "Select a city" }, 400);
    if (!address) return J({ error: "Enter the address" }, 400);

    const id = Number(b.id) || 0;
    if (id) {
      const own = await env.DB.prepare("SELECT id FROM addresses WHERE id=? AND customer_id=?").bind(id, p.id).first();
      if (!own) return J({ error: "Address not found" }, 404);
      await env.DB.prepare("UPDATE addresses SET name=?,phone=?,phone2=?,district=?,city=?,postal=?,address=? WHERE id=?")
        .bind(name, phone, phone2, district, city, postal, address, id).run();
      if (b.makeDefault) {
        await env.DB.prepare("UPDATE addresses SET is_default=CASE WHEN id=? THEN 1 ELSE 0 END WHERE customer_id=?").bind(id, p.id).run();
      }
      return J({ ok: true, id });
    }

    const cnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM addresses WHERE customer_id=?").bind(p.id).first();
    if (cnt && cnt.n >= MAX_ADDR) return J({ error: "You can save up to " + MAX_ADDR + " addresses" }, 400);
    const first = !cnt || cnt.n === 0;
    const r = await env.DB.prepare(
      "INSERT INTO addresses (customer_id,name,phone,phone2,district,city,postal,address,is_default,created) VALUES (?,?,?,?,?,?,?,?,?,?)"
    ).bind(p.id, name, phone, phone2, district, city, postal, address, first ? 1 : 0, Date.now()).run();
    const newId = r.meta.last_row_id;
    if (!first && b.makeDefault) {
      await env.DB.prepare("UPDATE addresses SET is_default=CASE WHEN id=? THEN 1 ELSE 0 END WHERE customer_id=?").bind(newId, p.id).run();
    }
    return J({ ok: true, id: newId });
  }

  // Make one saved address the default (it fills the checkout form).
  if (act === "addrDefault") {
    const id = Number(b.id) || 0;
    const own = await env.DB.prepare("SELECT id FROM addresses WHERE id=? AND customer_id=?").bind(id, p.id).first();
    if (!own) return J({ error: "Address not found" }, 404);
    await env.DB.prepare("UPDATE addresses SET is_default=CASE WHEN id=? THEN 1 ELSE 0 END WHERE customer_id=?").bind(id, p.id).run();
    return J({ ok: true });
  }

  // Delete one saved address. If it was the default, the newest remaining address becomes the default.
  if (act === "addrDelete") {
    const id = Number(b.id) || 0;
    const own = await env.DB.prepare("SELECT id,is_default FROM addresses WHERE id=? AND customer_id=?").bind(id, p.id).first();
    if (!own) return J({ error: "Address not found" }, 404);
    await env.DB.prepare("DELETE FROM addresses WHERE id=?").bind(id).run();
    if (own.is_default) {
      const next = await env.DB.prepare("SELECT id FROM addresses WHERE customer_id=? ORDER BY id DESC LIMIT 1").bind(p.id).first();
      if (next) await env.DB.prepare("UPDATE addresses SET is_default=1 WHERE id=?").bind(next.id).run();
    }
    return J({ ok: true });
  }

  if (act === "pin") {
    const pKey = "phone:" + p.phone;
    const lock = await lockedUntil(env, [pKey]);
    if (lock) return tooMany(lock);
    const row = await env.DB.prepare("SELECT pin_hash FROM customers WHERE id=?").bind(p.id).first();
    if (!row || !(await verifyPin(env, row.pin_hash, p.phone, String(b.old_pin || "")))) {
      await addFail(env, pKey, PHONE_MAX_FAILS);
      return J({ error: "Current PIN is wrong" }, 401);
    }
    await clearFails(env, pKey);
    const np = String(b.new_pin || "");
    if (!/^\d{4}$/.test(np)) return J({ error: "New PIN must be 4 digits" }, 400);
    await env.DB.prepare("UPDATE customers SET pin_hash=? WHERE id=?").bind(await hashPin(env, p.phone, np), p.id).run();
    return J({ ok: true });
  }

  // Delete the account (needs the PIN). Saved addresses are deleted too. Orders are kept, so a new account
  // made later does not get the first order discount again.
  if (act === "deleteAccount") {
    const pKey = "phone:" + p.phone;
    const lock = await lockedUntil(env, [pKey]);
    if (lock) return tooMany(lock);
    const row = await env.DB.prepare("SELECT pin_hash FROM customers WHERE id=?").bind(p.id).first();
    if (!row || !(await verifyPin(env, row.pin_hash, p.phone, String(b.pin || "")))) {
      await addFail(env, pKey, PHONE_MAX_FAILS);
      return J({ error: "PIN is wrong" }, 401);
    }
    await clearFails(env, pKey);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM addresses WHERE customer_id=?").bind(p.id),
      env.DB.prepare("DELETE FROM customer_tokens WHERE customer_id=?").bind(p.id),
      env.DB.prepare("DELETE FROM customers WHERE id=?").bind(p.id)
    ]);
    return J({ ok: true });
  }

  if (act === "logout") {
    await revokeToken(env, b.token);   // only this device is signed out
    return J({ ok: true });
  }

  return J({ error: "Unknown action" }, 400);
}
