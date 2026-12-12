// Sends an SMS through Text.lk or Notify.lk (Sri Lankan SMS gateways). Never throws; returns true when the gateway accepted it.
// Needs these Cloudflare Pages secrets: NOTIFYLK_USER_ID, NOTIFYLK_API_KEY, NOTIFYLK_SENDER_ID (sender id is optional for the trial id "NotifyDEMO").
// To use another provider (Text.lk, Dialog...), only this function has to change.
// Text.lk (secrets TEXTLK_API_TOKEN, optional TEXTLK_SENDER_ID) is used first; Notify.lk (NOTIFYLK_*) still works if that is what is set.
export const smsEnabled = env => !!(env.TEXTLK_API_TOKEN || (env.NOTIFYLK_USER_ID && env.NOTIFYLK_API_KEY));

// 0771234567 / 94771234567 / +94 77 123 4567  ->  94771234567
export const toIntl = phone => "94" + String(phone || "").replace(/\D/g, "").slice(-9);

export async function sendSms(env, phone, message) {
  if (!smsEnabled(env)) return false;
  try {
    if (env.TEXTLK_API_TOKEN) {
      const r = await fetch("https://app.text.lk/api/v3/sms/send", {
        method: "POST",
        headers: { authorization: "Bearer " + env.TEXTLK_API_TOKEN, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ recipient: toIntl(phone), sender_id: env.TEXTLK_SENDER_ID || "TextLKDemo", type: "plain", message }),
        signal: AbortSignal.timeout(6000)
      });
      const d = await r.json().catch(() => ({}));
      return r.ok && d.status === "success";
    }
    const body = new URLSearchParams({
      user_id: env.NOTIFYLK_USER_ID,
      api_key: env.NOTIFYLK_API_KEY,
      sender_id: env.NOTIFYLK_SENDER_ID || "NotifyDEMO",
      to: toIntl(phone),
      message
    });
    const r = await fetch("https://app.notify.lk/api/v1/send", { method: "POST", body, signal: AbortSignal.timeout(6000) });
    const d = await r.json().catch(() => ({}));
    return r.ok && d.status === "success";
  } catch (e) { return false; }
}
