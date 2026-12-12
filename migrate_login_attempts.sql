-- Run ONCE on an existing D1 database (Cloudflare dashboard > D1 > Console).
-- Fresh databases already have this table in schema.sql, so do NOT run this on them.
-- Stores the counters for the login rate limit (wrong PINs, wrong admin passwords, order-tracking tries, order limits).
-- Safe to run again: uses IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS login_attempts (
  k TEXT PRIMARY KEY,
  n INTEGER DEFAULT 0,
  locked_until INTEGER DEFAULT 0,
  updated INTEGER DEFAULT 0
);
