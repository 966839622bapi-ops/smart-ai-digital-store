# Private download Worker — setup scaffold

This is a separate Cloudflare Worker scaffold. It is deliberately fail-closed: paid downloads return HTTP 503 unless both code and environment flags are enabled. Do not enable either flag yet.

## Required Cloudflare setup
1. Create a new **private** R2 bucket. Do not enable public access or attach an r2.dev public URL.
2. Upload the five corrected PDFs to the bucket using the exact filenames listed in `src/index.js`.
3. Install Wrangler locally and run `npx wrangler login`.
4. Replace `REPLACE_WITH_PRIVATE_R2_BUCKET_NAME` in `wrangler.toml`.
5. From this directory, run `npx wrangler secret put DOWNLOAD_SIGNING_SECRET` and set a long random secret. Never commit it.
6. Deploy this Worker separately from the existing static storefront.

## Important security status
- The Worker currently has only a health endpoint and a signed-token download verifier.
- **Payment order creation, Razorpay signature/webhook verification, durable order records, and download-token issuance are NOT implemented.**
- The download route is intentionally disabled by a hard-coded false switch and the environment flag.
- Do not change the switches until the payment provider's server-side verification and order handling have been implemented and tested.
- Token format expected by the verifier: `base64url(JSON).base64url(HMAC-SHA256(payload-part))`, with JSON fields `product`, `exp` (Unix seconds), and `orderId`. Token issuance must happen only after a verified successful payment, on the server.
- Tokens currently have no one-time-use ledger. Before launch, add durable order/token state (for example, a D1 database) to prevent replay and enforce order ownership/download limits.

## Local checks
Run `npx wrangler dev` from this directory. Check `GET /api/health` and confirm `GET /api/download` returns 503 while sales are disabled.
