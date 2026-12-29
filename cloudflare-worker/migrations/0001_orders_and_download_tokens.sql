-- D1 schema foundation for paid order state.
-- Apply only after creating a D1 database and binding it to the Worker.
-- This schema does not enable sales or implement payment verification.

CREATE TABLE IF NOT EXISTS orders (
  order_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  provider_order_id TEXT NOT NULL UNIQUE,
  provider_payment_id TEXT UNIQUE,
  product_id TEXT NOT NULL CHECK (product_id IN (
    'ai-tools-guide-2026',
    'digital-business-guide-2026',
    'online-earning-guide-2026',
    'chatgpt-odia-guide',
    'ai-digital-services-catalogue',
    'all-five-ebooks'
  )),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  payment_status TEXT NOT NULL DEFAULT 'created'
    CHECK (payment_status IN ('created', 'authorized', 'paid', 'failed', 'refunded')),
  customer_email TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  paid_at TEXT
);

CREATE TABLE IF NOT EXISTS download_tokens (
  token_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(order_id),
  product_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  max_downloads INTEGER NOT NULL DEFAULT 3 CHECK (max_downloads BETWEEN 1 AND 10),
  download_count INTEGER NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_status_created
  ON orders(payment_status, created_at);
CREATE INDEX IF NOT EXISTS idx_download_tokens_order
  ON download_tokens(order_id);
CREATE INDEX IF NOT EXISTS idx_download_tokens_expiry
  ON download_tokens(expires_at);
