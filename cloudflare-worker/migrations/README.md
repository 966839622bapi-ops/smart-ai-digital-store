# D1 database migrations

Apply these migrations to a Cloudflare D1 database only after creating the database and binding it to the Worker.

1. `0001_orders_and_download_tokens.sql` creates the order ledger and hashed download-token table.
2. `0002_one_token_per_order.sql` enforces at most one token row per order. Before applying it to a database that has already received token rows, check for duplicate `order_id` values and reconcile them; the unique index will fail if duplicates exist.

The Worker code uses D1 for order/payment state and download-token authorization. It checks that an order is paid, the token hash and order/product match, the link is not expired or revoked, and the download count remains below its limit.

**Important:** The schema and Worker code are repository scaffolding only until the account owner creates D1, applies both migrations, configures secrets and deploys the Worker. Sales remain hard-disabled in code. The storefront is not connected, and live Razorpay/R2/D1 end-to-end tests have not been completed.
