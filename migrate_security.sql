-- Run ONCE on an existing D1 database (Cloudflare dashboard > D1 > Console).
-- Fresh databases already have these columns in schema.sql, so do NOT run this on them.
-- Adds the columns that the customer accounts and the first-order / 2-open-orders rules need.
-- Run each statement on its own. If one says "duplicate column name", that column already exists: skip it and continue.

ALTER TABLE orders ADD COLUMN phone_norm TEXT DEFAULT '';
ALTER TABLE orders ADD COLUMN customer_id INTEGER DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_orders_phone_norm ON orders(phone_norm);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);

-- Fill phone_norm for orders placed BEFORE this migration (last 9 digits of phone1).
-- Approximate: works for numbers like 0771234567 or +94771234567 without other symbols. Check a few rows afterwards.
UPDATE orders
SET phone_norm = substr(replace(replace(replace(replace(phone1, ' ', ''), '-', ''), '+', ''), '(', ''), -9)
WHERE phone_norm = '' OR phone_norm IS NULL;
