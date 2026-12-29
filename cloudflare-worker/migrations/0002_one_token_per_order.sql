-- Enforce one issued download token per order at the database layer.
-- Apply after migration 0001. Existing duplicate order tokens must be reconciled first.
CREATE UNIQUE INDEX IF NOT EXISTS idx_download_tokens_one_per_order
  ON download_tokens(order_id);
