# Database schema foundation

Apply `migrations/0001_orders_and_download_tokens.sql` to a Cloudflare D1 database only when the account owner has created that database.

This schema is a foundation, not a complete payment implementation:
- It does not create Razorpay orders.
- It does not verify payment signatures or webhooks.
- It does not issue tokens.
- It does not authorize downloads by itself.

Before launch, implement server-side payment verification and transactional order/token updates. Store only a cryptographic hash of issued tokens in D1. Check payment_status='paid', expiry, revocation, product/order match, and download_count < max_downloads inside an atomic transaction before returning a file. Do not store raw payment secrets or raw download tokens in the database.

Sales remain disabled in the Worker.
