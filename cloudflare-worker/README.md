# SMART AI DIGITAL STORE — Cloudflare Worker

This Worker contains a **disabled-by-default** Razorpay and private-download backend scaffold. It is not live until separately configured and deployed.

## Routes

- `GET /api/health` — health status; reports sales disabled.
- `POST /api/create-order` — creates a Razorpay order for one of five allowlisted guides (₹49 each) and records it in D1.
- `POST /api/razorpay/webhook` — verifies the exact raw-body webhook signature and validates captured payment/order details.
- `POST /api/confirm-payment` — verifies Checkout HMAC and independently fetches the payment from Razorpay before issuing a short-lived download token.
- `GET /api/download?token=...` — verifies the signed token, hashed D1 record, paid order, expiry and download limit, then streams the object from private R2.

All routes except health are blocked by the hard-coded `SALES_ENABLED = false` in `src/index.js`. The environment variable cannot override this code guard. Do not change it until the full checklist has passed.

## Cloudflare setup (not yet completed)

1. Create a **private** R2 bucket; do not enable public access or an `r2.dev` public URL.
2. Upload the five corrected PDFs using the exact filenames in `src/index.js`.
3. Create a D1 database and apply migrations from `migrations/`.
4. Replace the placeholder R2 bucket and D1 database values in `wrangler.toml`.
5. Configure Worker secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `DOWNLOAD_SIGNING_SECRET`.
6. Deploy this Worker separately from the static storefront and test in Razorpay test mode.
7. Connect the storefront only after end-to-end tests pass.

Never commit credentials or place Razorpay secret keys in browser code.

## Local tests

Run `npm test` from this directory using Node.js 22 or a compatible current Node release. These tests cover signature helpers and the disabled-by-default API guard. They do not substitute for Cloudflare D1/R2 integration tests or Razorpay sandbox transactions. The payment-confirmation code uses a transactional D1 batch to couple the paid-state update with token insertion; this behavior still requires a live D1 integration test.

## Current limitations

- Sales and downloads remain disabled in code.
- R2/D1 resources and secrets have not been configured here.
- The storefront is not connected to these API routes.
- Only five individual guides at ₹49 each are allowlisted; the proposed ₹199 bundle is not implemented.
- No live Razorpay test transaction, real download, Android-device check, or production deployment has been verified.\n- A download attempt is counted before the R2 response body finishes streaming; a disconnected client may consume an attempt. Treat the three-attempt limit as conservative until a resumable delivery design is tested.
