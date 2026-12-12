// Fingerprint / face / screen-lock login for admins (WebAuthn, ES256 only). The phone keeps the private key; the server keeps the public key.
const b64u = {
  dec: s => { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); },
  enc: b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
};
export { b64u };
// tiny CBOR reader (maps, arrays, ints, byte/text strings) - enough for attestation objects and COSE keys
function cbor(buf) {
  let p = 0; const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const len = ai => { if (ai < 24) return ai; if (ai === 24) return buf[p++]; if (ai === 25) { const v = dv.getUint16(p); p += 2; return v; } if (ai === 26) { const v = dv.getUint32(p); p += 4; return v; } throw new Error("cbor"); };
  const item = () => {
    const ib = buf[p++], mt = ib >> 5, n = len(ib & 31);
    if (mt === 0) return n; if (mt === 1) return -1 - n;
    if (mt === 2) { const v = buf.slice(p, p + n); p += n; return v; }
    if (mt === 3) { const v = new TextDecoder().decode(buf.slice(p, p + n)); p += n; return v; }
    if (mt === 4) { const a = []; for (let i = 0; i < n; i++) a.push(item()); return a; }
    if (mt === 5) { const m = new Map(); for (let i = 0; i < n; i++) { const k = item(); m.set(k, item()); } return m; }
    throw new Error("cbor");
  };
  const v = item(); return { v, end: p };
}
const sha256 = async d => new Uint8Array(await crypto.subtle.digest("SHA-256", d));
async function checkClient(clientDataB64, type, challenge, origin) {
  const raw = b64u.dec(clientDataB64);
  const cd = JSON.parse(new TextDecoder().decode(raw));
  if (cd.type !== type || cd.challenge !== challenge || cd.origin !== origin) throw new Error("bad client data");
  return raw;
}
async function checkAuthData(ad, rpId, needAttested) {
  const rp = await sha256(new TextEncoder().encode(rpId));
  for (let i = 0; i < 32; i++) if (ad[i] !== rp[i]) throw new Error("bad rp");
  const flags = ad[32];
  if (!(flags & 1) || !(flags & 4)) throw new Error("fingerprint/screen lock was not used");   // user present + user verified
  if (needAttested && !(flags & 64)) throw new Error("no key");
  return { flags, counter: new DataView(ad.buffer, ad.byteOffset + 33, 4).getUint32(0) };
}
// registration: returns { credId, x, y } (public key) or throws
export async function verifyRegistration({ attestationObject, clientDataJSON }, challenge, origin, rpId) {
  await checkClient(clientDataJSON, "webauthn.create", challenge, origin);
  const att = cbor(b64u.dec(attestationObject)).v;
  const ad = att.get("authData");
  await checkAuthData(ad, rpId, true);
  let p = 37 + 16; const idLen = (ad[p] << 8) | ad[p + 1]; p += 2;
  const credId = ad.slice(p, p + idLen); p += idLen;
  const key = cbor(ad.slice(p)).v;
  if (key.get(1) !== 2 || key.get(3) !== -7 || key.get(-1) !== 1) throw new Error("only ES256 keys are supported");
  return { credId: b64u.enc(credId), x: b64u.enc(key.get(-2)), y: b64u.enc(key.get(-3)) };
}
const derToRaw = der => {   // ASN.1 DER ECDSA signature -> 64 byte r||s
  let p = 2; if (der[1] & 0x80) p += der[1] & 0x7f;
  const rd = () => { p++; let l = der[p++]; let v = der.slice(p, p + l); p += l; while (v.length > 32 && v[0] === 0) v = v.slice(1); const o = new Uint8Array(32); o.set(v, 32 - v.length); return o; };
  const r = rd(), s = rd(); const out = new Uint8Array(64); out.set(r, 0); out.set(s, 32); return out;
};
// login: returns the new counter, or throws
export async function verifyAssertion({ authenticatorData, clientDataJSON, signature }, cred, challenge, origin, rpId) {
  const cdRaw = await checkClient(clientDataJSON, "webauthn.get", challenge, origin);
  const ad = b64u.dec(authenticatorData);
  const { counter } = await checkAuthData(ad, rpId, false);
  if (counter !== 0 && counter <= cred.counter) throw new Error("replayed");
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: cred.x, y: cred.y, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  const data = new Uint8Array(ad.length + 32); data.set(ad, 0); data.set(await sha256(cdRaw), ad.length);
  const good = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, derToRaw(b64u.dec(signature)), data);
  if (!good) throw new Error("bad signature");
  return counter;
}
