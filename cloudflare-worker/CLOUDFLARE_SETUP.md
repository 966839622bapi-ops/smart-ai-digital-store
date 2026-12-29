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
The current scaffold does not yet create payment orders, verify Razorpay signatures/webhooks, record paid orders, issue tokens, prevent token replay, or enforce per-order download limits. These are mandatory implementation tasks before launch. Add durable order state (for example, Cloudflare D1), verify the gateway payment server-side, and issue a short-lived download token only after a verified successful payment.

## Current state
No R2 bucket has been created by this code change. The Worker has not been deployed. The payment flow is not implemented. Sales and paid downloads must remain disabled.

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
