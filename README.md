# Max Style Shop

Online shop for Sri Lanka. Static pages in `public/`, API in `functions/` (Cloudflare Pages Functions), data in Cloudflare D1.

## Cloudflare settings (Pages project → Settings)

**D1 binding** (Settings → Bindings → D1 database)
- Variable name: `DB`  (must be exactly this)

**R2 bucket for payment slip photos** (optional, recommended: keeps the D1 database small)
1. Cloudflare dashboard → R2 → Create bucket (any name, for example `max-style-slips`).
2. Pages project → Settings → Bindings → Add → R2 bucket → Variable name: `SLIPS` (exactly this), pick the bucket. Redeploy.
3. Slips already inside the database: send `POST /api/slip?migrate=1` with the `x-admin-password` header, repeat until it answers `remaining: 0`.
Without the binding everything still works (photos stay inside D1). Deleting an order or resetting all orders also deletes its photos from R2.

**Environment variables / secrets** (Settings → Variables and Secrets)

| Name | Needed? | What it does |
|---|---|---|
| `ADMIN_PASSWORD` | Yes | Password for every admin page. Use 16+ random characters. A short password is the weakest part of the shop. |
| `PIN_PEPPER` | Strongly recommended | Secret mixed into customer PIN hashes, so a stolen database alone cannot be cracked (4-digit PINs are easy otherwise). **Never change or delete it after customers have signed up**, or they can no longer sign in. |
| `TURNSTILE_SITEKEY` + `TURNSTILE_SECRET` | Recommended | Cloudflare Turnstile bot check at checkout. Both must be set, or the check stays off. |

## First-time database setup
Run `schema.sql` once (Cloudflare dashboard → D1 → your database → Console, or `wrangler d1 execute <DB> --file=schema.sql`).
It is safe to run again: every table uses `IF NOT EXISTS`.
`migrate_sizes.sql` is only for very old databases that have no `sizes` column.

## Folders
- `public/` – the website. Admin pages: `admin.html` (products, orders, stats), `orders.html`, `photos.html`, `banners.html`, `paymethods.html`, `pinreset.html`.
- `public/_headers` – security headers (CSP etc.). If a page breaks after changing it, remove the `Content-Security-Policy` line first.
- `functions/_middleware.js` – locks an IP for 15 min after 10 wrong admin passwords (the one lock rule for every admin page, including PIN reset). `functions/_lib/auth.js` – the admin password check all APIs use.
- `functions/_lib/` – shared code: `expire.js` (auto-cancel unpaid orders after 24 h), `ratelimit.js` (limits), `serve.js` (safe image serving + cache).
- `functions/api/` – one file per API: products, orders, account, banners, photos, paymethods, installs, images.

## Changing the shop's JavaScript (important)
`public/index.html` loads only **`public/app.min.js`**. That file is generated, never edit it by hand. Edit the source files instead
(`shop.js`, `shop2.js` ... `shop6.js`, `account.js`, `checkout-form.js`, `social.js`, `freebar.js`, `theme.js`, `homebar.js`, `install.js`, `lang.js`), then run:

```
npm install      # first time only
npm run build    # rebuilds public/app.min.js (the file order is in scripts/build.mjs)
```
Then raise the `?v=` number after `app.min.js` in `public/index.html`, so browsers fetch the new file, and commit `app.min.js` together with the source change.

## Limits built into the code
| What | Limit |
|---|---|
| Wrong admin password | 10 per IP → 15 min lock |
| Wrong customer PIN | 5 per phone, 20 per IP → 15 min lock |
| Orders | 10 per IP per hour, 2 unconfirmed orders per phone, 40 pieces per order |
| Order tracking | 30 tries per IP per hour, 20 per order code per hour |
| First-order check / slip-sent | 30 / 20 per IP per hour |
| App install count | 3 per IP per day |

## Money rules (in `functions/api/orders.js`)
First order 10% off (signed-in customers) · delivery Rs. 350, free from Rs. 7,000 · cash on delivery +Rs. 150 · gift wrap Rs. 200.
Prices are always read from the database on the server; the browser's prices are never trusted. To change a rule, edit the numbers at the top of `functions/api/orders.js` only: the shop pages read them from `/api/orders?rules=1`, so the totals on screen follow automatically. (Texts typed by hand in `index.html` and `returns.html`, such as "Free delivery on orders over Rs. 7,000", must be updated manually.)

## SMS verification (optional)

Sign-up needs an SMS code and customers can reset a forgotten PIN by SMS when the Notify.lk gateway is set up.
Text.lk: add `TEXTLK_API_TOKEN` (Secret; Text.lk dashboard > Developers) and `TEXTLK_SENDER_ID` (Text, your approved sender name; the demo one is `TextLKDemo`) in Cloudflare Pages (Settings > Variables and Secrets), then redeploy. Notify.lk still works with `NOTIFYLK_USER_ID`, `NOTIFYLK_API_KEY`, `NOTIFYLK_SENDER_ID`.
Without them the shop works as before (no code step; PIN reset through WhatsApp). Each code is one SMS, so it costs a little per sign-up/reset; limits: 5 codes per phone per hour, 10 per IP per hour.

## Extra admins

The owner (the `ADMIN_PASSWORD` secret) opens Admin > "Admins & my login" and adds an admin with a name and phone number.
The new admin opens the admin page, taps "New admin or forgot password?", gets an SMS code (needs the SMS setup above) and creates a password (8+ characters).
After that they log in with phone + password, or with fingerprint (turned on in "Admins & my login" on their phone). They can do everything except manage admins.
The owner can block an admin (24 hours, 7 days, or until unblocked) or remove them, and sees an activity list (who changed what, when) per admin.
Changes by admins are kept 6 months. Forgot the password: same SMS flow.
