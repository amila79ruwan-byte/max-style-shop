// Payment slip photos. With an R2 bucket bound as SLIPS (Cloudflare Pages > Settings > Bindings > R2 bucket, variable name SLIPS)
// the photo itself goes to R2 and the database keeps only a short pointer "r2:<key>", so the D1 database stays small.
// Without the binding everything works as before (the photo is stored inside D1 as a data URL).
const DATA = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+\/]+=*)$/;
const EXT = { jpeg: "jpg", png: "png", webp: "webp" };
export const hasR2 = env => !!(env && env.SLIPS && typeof env.SLIPS.put === "function");

// dataUrl -> the value to store in order_slips.image
export async function putSlip(env, orderId, dataUrl) {
  if (!hasR2(env)) return dataUrl;
  const m = DATA.exec(dataUrl);
  if (!m) return dataUrl;
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const key = "slips/" + orderId + "/" + Date.now() + "-" + [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, "0")).join("") + "." + EXT[m[1]];
  await env.SLIPS.put(key, bytes, { httpMetadata: { contentType: "image/" + m[1] } });
  return "r2:" + key;
}

// stored value -> data URL for the admin page ("" when the file is gone)
export async function getSlip(env, stored) {
  stored = String(stored || "");
  if (!stored.startsWith("r2:")) return stored;
  if (!hasR2(env)) return "";
  const obj = await env.SLIPS.get(stored.slice(3));
  if (!obj) return "";
  const buf = new Uint8Array(await obj.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return "data:" + ((obj.httpMetadata && obj.httpMetadata.contentType) || "image/jpeg") + ";base64," + btoa(s);
}

// Removes the R2 files of these stored values (values that are not "r2:..." are ignored).
export async function deleteSlips(env, values) {
  if (!hasR2(env)) return;
  const keys = values.map(v => String(v || "")).filter(v => v.startsWith("r2:")).map(v => v.slice(3));
  for (let i = 0; i < keys.length; i += 500) await env.SLIPS.delete(keys.slice(i, i + 500));
}
