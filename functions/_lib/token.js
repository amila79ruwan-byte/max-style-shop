// Customer sign-in tokens. The browser keeps the real token; the database keeps only its SHA-256 hash
// (customer_tokens table), so a stolen database cannot be used to sign in as a customer.
// The token is 192 random bits, so a plain SHA-256 is enough (no salt or slow hash needed).
// Several devices can be signed in at once (max MAX_PER_CUSTOMER; the oldest is dropped).
// Old plain tokens (48 hex characters, customers.token) still work once, and are converted to a hash on first use.
export const TOKEN_MS = 30 * 24 * 3600 * 1000;
const MAX_PER_CUSTOMER = 5;
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
let ready = false;
async function ensure(env) {
  if (ready) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS customer_tokens (hash TEXT PRIMARY KEY, customer_id INTEGER NOT NULL, exp INTEGER NOT NULL DEFAULT 0, created INTEGER DEFAULT 0)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_ctokens_customer ON customer_tokens(customer_id)")
  ]);
  ready = true;
}
export const hashToken = async t => hex(await crypto.subtle.digest("SHA-256", enc.encode("maxstyle-token:" + t)));

// New sign-in for a customer: returns the real token (shown to the browser once, never stored).
export async function issueToken(env, customerId) {
  await ensure(env);
  const tok = hex(crypto.getRandomValues(new Uint8Array(24)));
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM customer_tokens WHERE customer_id=? AND exp<?").bind(customerId, now),
    env.DB.prepare("INSERT INTO customer_tokens (hash,customer_id,exp,created) VALUES (?,?,?,?)").bind(await hashToken(tok), customerId, now + TOKEN_MS, now),
    env.DB.prepare("DELETE FROM customer_tokens WHERE customer_id=? AND hash NOT IN (SELECT hash FROM customer_tokens WHERE customer_id=? ORDER BY created DESC, rowid DESC LIMIT ?)").bind(customerId, customerId, MAX_PER_CUSTOMER)
  ]);
  return tok;
}

// The customer row for a token, or null. Extends the sign-in when less than half of it is left.
export async function customerByToken(env, token, cols = "c.id,c.phone") {
  token = String(token || "");
  if (!token || token.length > 200) return null;
  await ensure(env);
  const now = Date.now();
  const h = await hashToken(token);
  let row = await env.DB.prepare("SELECT " + cols + ",t.exp AS _exp FROM customer_tokens t JOIN customers c ON c.id=t.customer_id WHERE t.hash=?").bind(h).first();
  if (row) {
    const exp = row._exp || 0; delete row._exp;
    if (exp && exp < now) return null;
    if (!exp || exp - now < TOKEN_MS / 2) await env.DB.prepare("UPDATE customer_tokens SET exp=? WHERE hash=?").bind(now + TOKEN_MS, h).run();
    return row;
  }
  // Old plain token (only the exact 48-hex format, so a stolen hash can never be used as a token).
  if (/^[0-9a-f]{48}$/.test(token)) {
    row = await env.DB.prepare("SELECT " + cols + ",c.token_exp AS _exp FROM customers c WHERE c.token=?").bind(token).first();
    if (!row) return null;
    const exp = row._exp || 0; delete row._exp;
    if (exp && exp < now) return null;
    const cid = row.id !== undefined ? row.id : (await env.DB.prepare("SELECT id FROM customers WHERE token=?").bind(token).first()).id;
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO customer_tokens (hash,customer_id,exp,created) VALUES (?,?,?,?)").bind(h, cid, now + TOKEN_MS, now),
      env.DB.prepare("UPDATE customers SET token=NULL WHERE id=? AND token=?").bind(cid, token)
    ]);
    return row;
  }
  return null;
}

export async function revokeToken(env, token) {
  await ensure(env);
  await env.DB.prepare("DELETE FROM customer_tokens WHERE hash=?").bind(await hashToken(String(token || ""))).run();
}
export async function revokeAllTokens(env, customerId) {
  await ensure(env);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM customer_tokens WHERE customer_id=?").bind(customerId),
    env.DB.prepare("UPDATE customers SET token=NULL WHERE id=?").bind(customerId)
  ]);
}
