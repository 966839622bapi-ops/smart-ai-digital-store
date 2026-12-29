# Cloudflare setup guide — SMART AI DIGITAL STORE

This guide prepares the account-side steps for the private download Worker. It does not activate sales.

## A. Create a private R2 bucket
1. Sign in to the Cloudflare dashboard.
2. Open **R2 Object Storage** and choose **Create bucket**.
3. Use a unique name such as `smart-ai-digital-store-paid-files`.
4. Keep public access disabled. Do not enable an `r2.dev` public URL and do not connect a public custom domain to this bucket.
5. Upload only the five approved PDF files, preserving these exact object names:
   - `01_AI_Tools_Guide_2026.pdf`
   - `02_Digital_Business_Guide_2026.pdf`
   - `03_Online_Earning_Guide_2026.pdf`
   - `04_ChatGPT_Odia_Guide.pdf`
   - `05_AI_Digital_Services_Catalogue.pdf`

Do not upload the ZIP to a public website or public GitHub repository.

## B. Configure and deploy the Worker
The source code is in `cloudflare-worker/`.
1. Replace the placeholder bucket name in `wrangler.toml` with the exact private bucket name.
2. Deploy the Worker as a separate Worker service. Do not overwrite the existing storefront Worker.
3. Bind the R2 bucket to the Worker with binding name exactly `PAID_FILES`.
4. Add a Worker secret named `DOWNLOAD_SIGNING_SECRET` containing a long random value. Do not paste it into GitHub, chat, or browser code.
5. Set the Worker variable `STORE_SALES_ENABLED` to `false`.
6. Keep the hard-coded `SALES_ENABLED = false` in `src/index.js` unchanged.

## C. Safe smoke tests
After deployment:
- Open `https://YOUR-WORKER-DOMAIN/api/health`. Expect JSON with `status: "ok"` and `salesEnabled: false`.
- Open `https://YOUR-WORKER-DOMAIN/api/download` without a token. Expect a disabled response (HTTP 503).
- Do not try to enable sales as part of this smoke test.

## D. Before any sale can be enabled
The Worker source includes payment-order creation, Razorpay signature/webhook verification, D1 order records, and protected token-based downloads, but these routes remain hard-disabled. Payment confirmation uses a transactional D1 batch to mark an order paid and insert its one-time token together. This atomic behavior still requires live D1 integration testing and Razorpay sandbox verification before launch.

## Current state
No R2 bucket has been created by this code change. The Worker has not been deployed. The payment flow is scaffolded in code but remains hard-disabled. Sales and paid downloads must remain disabled.

## Payment API routes now scaffolded (still disabled)
The Worker source now includes:
- `POST /api/create-order`: creates a Razorpay order server-side for one of the five single PDFs at ₹49 (₹4,900 paise) and stores the provider order ID in D1.
- `POST /api/razorpay/webhook`: verifies the exact raw-body webhook HMAC and accepts captured-payment events only when order ID, amount and INR currency match the D1 order.
- `POST /api/confirm-payment`: verifies the Checkout signature, fetches the payment from Razorpay's API, checks captured status/order/amount/currency, marks the order paid, and returns a short-lived signed download URL.
- `GET /api/download`: checks token signature and hash, paid order status, expiry, revocation and download limit before reading the PDF from private R2.

Additional Worker secrets required for a future integration:
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `DOWNLOAD_SIGNING_SECRET`

The Razorpay key ID is public configuration, but set it as a Worker secret/config value for consistency. Never add any secret to GitHub or browser JavaScript.

**Important:** These routes are still blocked by the hard-coded `SALES_ENABLED = false`. Do not change it yet. The storefront frontend is not connected to these endpoints, live D1/R2 bindings have not been configured, and no real Razorpay test transaction has been completed. Bundle checkout is not implemented; only the five individual guide products are mapped. The payment and delivery system is not ready for customers.

## E. Exact Wrangler preparation commands (account owner runs these)

Run these from the `cloudflare-worker/` directory after installing Node.js and Wrangler and logging in with the correct Cloudflare account:

```sh
npx wrangler login
npx wrangler r2 bucket create smart-ai-digital-store-paid-files
npx wrangler d1 create smart-ai-digital-store-orders
```

Copy the D1 `database_id` returned by the create command into `wrangler.toml`; keep the database name exactly aligned with the command above. Replace the R2 placeholder with `smart-ai-digital-store-paid-files`.

Before applying migrations, inspect the target account and database name carefully. Then run:

```sh
npx wrangler d1 migrations apply DB --remote
```

Upload the five approved PDFs to the private bucket using the exact object keys listed in section A. Use the Cloudflare dashboard's R2 upload interface or Wrangler's R2 object put command; do not enable public bucket access. Confirm each object exists in the private bucket before deploying.

Set the required secrets interactively (the commands prompt securely; never put secret values in shell history or repository files):

```sh
npx wrangler secret put DOWNLOAD_SIGNING_SECRET
npx wrangler secret put RAZORPAY_KEY_ID
npx wrangler secret put RAZORPAY_KEY_SECRET
npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
```

Only after the placeholders are replaced and the account owner has reviewed the target Worker name, deploy this separate Worker:

```sh
npx wrangler deploy
```

Then perform the disabled-by-default smoke tests in section C. The health endpoint should report `salesEnabled: false`; all payment/download API routes should remain blocked with HTTP 503. Do not connect the storefront or enable sales during this preparation.

## F. Browser/API CORS contract (prepare only; not enabled)

Before connecting the storefront to this separate Worker:
1. Confirm the exact public storefront origin from the deployed site (scheme + hostname only). Do not guess it from an old deployment URL.
2. Add only that exact origin to a server-side allowlist. Never use `*`, substring matching, reflected arbitrary origins, or credentialed CORS.
3. For browser requests, allow only the required methods (`GET, POST, OPTIONS`) and headers (`Content-Type`, plus any explicitly required payment-provider header); expose no secrets.
4. Handle preflight `OPTIONS` requests consistently, including the same allow-origin decision as the actual request. Reject unknown origins without granting CORS access.
5. Keep `Access-Control-Allow-Credentials` absent/false. Do not store Razorpay secrets or signing secrets in browser code.
6. Test allowed origin, unknown origin, missing Origin, preflight method/header combinations, and disabled API responses before any frontend connection.

This is documentation only. No CORS allowlist or browser-to-Worker connection has been activated. The storefront origin must be verified against the live deployment first.

## G. What has and has not been completed

Repository work has prepared the Worker source, schema migrations, setup instructions and automated regression tests. It has **not** created Cloudflare resources, uploaded private files, configured secrets, deployed this Worker, connected the storefront, or completed Razorpay sandbox/D1/R2 end-to-end tests. Those steps require the store owner's Cloudflare account and must be performed there; no account credentials should be shared in chat.
