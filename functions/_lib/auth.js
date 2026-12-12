// Admin password check shared by every API. The comparison always looks at every character (and the length is mixed in),
// so the time it takes does not reveal how much of a guessed password was right.
export function safeEq(a, b) {
  a = String(a == null ? "" : a); b = String(b == null ? "" : b);
  const n = Math.max(a.length, b.length);
  let d = a.length ^ b.length;
  for (let i = 0; i < n; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
// true only when ADMIN_PASSWORD is set and the x-admin-password header matches it.
// (Wrong tries are counted and locked per IP by functions/_middleware.js: 10 wrong = 15 minutes. That is the ONLY lock rule for the admin password.)
export const isAdmin = (request, env) => !!env.ADMIN_PASSWORD && safeEq(request.headers.get("x-admin-password"), env.ADMIN_PASSWORD);
