# SMART AI DIGITAL STORE — Launch Checklist

## Project identity
- Brand: SMART AI DIGITAL STORE
- Website: https://proud-math-6a3d.966839622bapi.workers.dev/
- GitHub: https://github.com/966839622bapi-ops/smart-ai-digital-store
- Proposed pricing: ₹49 per guide; ₹199 for the five-guide bundle (not live).

## Completed and verified (2026-12-29)
- [x] Initial responsive catalogue page source exists.
- [x] PWA manifest, icon, install prompt and service worker source exist (live deployment still needs verification).
- [x] Five Odia/English Markdown guide drafts exist in `products/`.
- [x] Three free text resources exist in `resources/`.
- [x] Five corrected Odia PDF files were rebuilt outside the public repository using Noto Sans Oriya.
- [x] All five PDFs were checked: 2 pages each; Odia text extracts; Noto Sans Oriya fonts are embedded.
- [x] Five-PDF ZIP archive was created and ZIP integrity/listing check passed.
- [x] A GitHub Actions artifact containing the previous PDF/ZIP build was recovered.

## Still pending — do not launch sales yet
- [ ] Proofread all five guides for Odia spelling, factual accuracy and completeness.
- [ ] Review every PDF on an actual Android device for readability and layout.
- [ ] Ensure paid source manuscripts and final PDFs are stored privately, not in the public repository.
- [ ] Add accurate product descriptions, terms, refund policy, privacy policy and contact details.
- [ ] Complete payment gateway onboarding and required business/KYC verification.
- [ ] Implement server-side payment creation and verification; never expose secret keys in browser code or a public repository.
- [ ] Implement order records and protected post-payment downloads.
- [ ] Test successful payment, failed payment, duplicate callback, expired link and unauthorized download.
- [ ] Verify the live Cloudflare deployment reflects the latest repository changes.
- [ ] Test the website and PWA installation on Android.
- [ ] Native Play Store publication is separate and is not completed by making a PWA.

## Important customer-facing rules
- Do not advertise products as available until PDFs and secure checkout are ready.
- Do not promise guaranteed income or results.
- Show accurate delivery details, contact information and refund terms.
- Do not collect unnecessary personal information.
- Keep all payment buttons and paid checkout disabled until the complete test plan passes.

## Secure download backend scaffold (2026-12-29)
- [x] Added a separate Cloudflare Worker scaffold under `cloudflare-worker/`.
- [x] Added a health endpoint and signed, expiring download-token verification with a fixed product-to-object allowlist.
- [x] Kept the download endpoint fail-closed; sales are hard-disabled in code and environment configuration.
- [x] Added Node.js smoke tests and a GitHub Actions workflow; all three local smoke tests passed (health, fail-closed download, unknown route).
- [x] Write step-by-step Cloudflare private R2 and Worker setup guide (`cloudflare-worker/CLOUDFLARE_SETUP.md`).
- [x] Add a D1 SQL schema foundation for order records and limited/expiring download-token metadata; not yet applied to a live database.
- [ ] Create and bind a private Cloudflare R2 bucket; upload corrected PDFs privately.
- [ ] Deploy and test the Worker separately; deployment has NOT been performed from this repository change.
- [ ] Implement payment order creation, server-side gateway signature/webhook verification, durable order records, token issuance and replay/download-limit controls.
- [ ] Run the full payment/download test matrix before enabling sales.

## Current status
The five corrected Odia PDFs and their ZIP have passed local file-integrity, PDF page-count, text-extraction and embedded-font checks. Android-device review has not been confirmed. The storefront remains a static catalogue. A separate download Worker scaffold now exists in the repository, but it is not deployed and its paid-download route is deliberately disabled. Payment processing and protected delivery are not live. No paid PDFs have been added to the public website. Payment activation remains disabled.

## Razorpay verification groundwork (2026-12-29)
- [x] Added isolated Razorpay Checkout HMAC-SHA256 signature verification helper.
- [x] Added isolated Razorpay webhook HMAC-SHA256 verifier that checks the exact raw request body.
- [x] Added four positive/negative signature tests; all four passed under Node.js 22 locally.
- [ ] Integrate verified webhook processing with D1 order rows and strict order/amount/currency matching.
- [ ] Implement server-side Razorpay order creation and payment confirmation handling.
- [ ] Add durable idempotency, replay prevention, and token issuance only after verified payment.

## Server-side payment and download flow scaffold (2026-12-29)
- [x] Added server-side Razorpay order creation route for the five single guides at ₹49 each.
- [x] Added webhook signature verification and D1 order/amount/currency matching for captured events.
- [x] Added Checkout signature verification plus server-side Razorpay payment fetch before marking an order paid.
- [x] Added short-lived signed download links, hashed-token lookup, paid-order checks, and atomic download-count limit updates.
- [x] Expanded smoke tests to confirm order creation, payment confirmation, webhook, and download routes remain disabled.
- [ ] Run automated GitHub Actions tests and inspect their result.
- [ ] Configure real R2 and D1 resources and Worker secrets in Cloudflare.
- [ ] Connect the storefront UI to the API only after backend configuration and sandbox testing.
- [ ] Perform Razorpay test-mode transactions and full protected-download tests.
- [ ] Implement bundle order and ZIP delivery separately; bundle is not currently supported by the Worker.


## Download-token replay hardening (2026-12-29)
- [x] Prevent repeated payment confirmation from issuing multiple download tokens for the same order.
- [x] Add D1 unique index migration enforcing one token row per order.
- [ ] Apply migration 0002 to the live D1 database after checking for duplicate order tokens.
- [ ] Add a customer support/reissue process for expired or lost download links before sales launch.
- [ ] Run local and GitHub Actions tests; verify real D1 transaction behavior before launch.


## Storefront pre-launch clarity (2026-12-29)
- [x] Added stable product identifiers to the five single-guide catalogue cards to align future checkout integration with the Worker allowlist.
- [x] Clarified that ₹49 / ₹199 are proposed prices only, not active prices or payment requests.
- [x] Explicitly disclosed that the ₹199 bundle checkout and ZIP delivery are not implemented in the backend.
- [x] Added customer-facing pre-purchase notes: paid downloads are unavailable, no payment details are being collected, and guides do not guarantee income.
- [ ] Add verified business contact details, privacy policy, terms and refund policy before any sales launch.
- [x] Compared the five catalogue descriptions against extracted text from the five corrected PDFs; revised the descriptions to reflect each guide’s actual topics.\n- [ ] Complete a full human Odia proofreading pass for spelling, grammar and factual accuracy before sales launch.


## Policy draft preparation (2026-12-29)
- [x] Created draft Privacy Policy, Terms & Conditions and Refund Policy pages with Odia/English explanations.
- [x] Added footer links to the policy drafts and clearly labelled them as drafts.
- [ ] Replace all business identity, address and contact placeholders with verified details.
- [ ] Review policies for applicable Indian consumer, privacy and digital-commerce requirements before publication.
- [ ] Publish final policies only after review; keep payment activation disabled until all launch checks pass.


## PDF content QA pass (2026-12-29)
- [x] Extracted and reviewed text from all five final PDFs; each file has 2 pages and extractable Odia text.
- [x] Confirmed embedded Odia fonts in all five PDFs.
- [x] Found and corrected a count mismatch in the ChatGPT Odia Guide: section 9 said 10 prompts but listed only 5; added five more practical prompts and regenerated the PDF.
- [x] Rebuilt the five-PDF ZIP and verified archive integrity and exactly five PDF entries.
- [ ] Native Odia-language human proofreading remains recommended for spelling, idiom and factual nuance before sales launch.
- [ ] Recheck the regenerated ZIP on an Android device when practical; do not accept paid orders until delivery has been tested end-to-end.


## Payment/token consistency hardening (2026-12-29)
- [x] Changed payment confirmation to use a D1 transactional batch for the paid-order update and download-token insert.
- [x] Made token insertion conditional on the matching order being marked paid with the same provider payment ID.
- [ ] Verify D1 batch rollback and uniqueness behavior against a real test database before launch.
- [ ] Decide whether download attempts consumed by interrupted streams are acceptable; currently the attempt is counted before streaming completes.

### D1 settlement response guard (29 Dec 2026)
- Added a pure unit-tested guard requiring both D1 batch statements to report a changed row before payment confirmation returns a download URL.
- Added tests for successful update+insert, zero-row token insert, zero-row paid update, and empty/missing batch results.
- GitHub Actions run for the latest test commit was not returned; do not treat CI as passed.
- Still pending: run the full Node test suite in CI and verify D1 batch rollback/unique-index behavior against a real Cloudflare D1 database before enabling sales.

### Download-token SQL correction (29 Dec 2026)
- Corrected the token INSERT ... SELECT statement so its selected value count matches the six target columns; the previous SQL had one extra selected expression and would fail when confirmation reached token insertion.
- Payment remains hard-disabled. This SQL correction still needs execution against a real D1 database and end-to-end sandbox verification before sales can be enabled.

### SQLite schema regression tests (29 Dec 2026)
- Added Python standard-library SQLite tests that apply both D1 migrations and exercise the exact paid-order UPDATE and download-token INSERT ... SELECT SQL.
- Coverage: valid token creation, mismatched payment ID creates no token, and the unique order index rejects a second token.
- GitHub Actions now runs both Node tests and the SQLite regression tests.
- The connector did not return a workflow run for the latest push commit; CI execution remains unverified. SQLite tests are a local SQLite compatibility check, not a substitute for Cloudflare D1 integration or Razorpay sandbox tests.

### PDF Version 3 automated QA (29 Dec 2026)
- Rechecked the v3 ZIP: CRC integrity passed and exactly five PDF entries are present.
- All five PDFs open, have two pages each, embed Noto Sans Oriya, and contain extracted Odia Unicode text.
- Added `PDF_RELEASE_QA_V3.md` with per-file counts and limitations.
- Remaining: full Odia proofreading and Android viewer compatibility are not proven by automated checks. Do not enable sales based on this QA alone.

### Settlement regression tests — verified (29 Dec 2026)
- Expanded SQLite tests: wrong amount cannot mark an order paid; failed orders cannot be settled.
- Local Python unittest execution: 5 tests passed.
- GitHub Actions run #31 for commit `6125fbadedb652a94636316ead82f0aa278ad8f3`: completed successfully. Node test step and Python SQLite test step both succeeded.
- Scope limitation: CI validates Node unit tests and SQLite-compatible schema/query behavior. It does not prove Cloudflare D1 production behavior, Razorpay sandbox payment, R2 file delivery, or end-to-end checkout.
- Sales remain hard-disabled.

### Cloudflare account setup runbook (29 Dec 2026)
- [x] Added exact Wrangler preparation commands for private R2 bucket creation, D1 database creation, remote migration application, secret configuration, and separate Worker deployment.
- [x] Clarified that payment endpoints are scaffolded in code but remain hard-disabled.
- [ ] Account owner must create the actual R2/D1 resources, upload all five PDFs privately, configure secrets, and deploy the separate Worker.
- [ ] Verify the health endpoint and disabled API responses on the deployed Worker before any checkout integration.
- [ ] Complete live D1, R2, and Razorpay test-mode transactions/downloads. Do not enable sales before all tests pass.

### Storefront/backend integration safety checks (29 Dec 2026)
- [x] Added automated regression tests confirming all five single-product IDs match the backend allowlist.
- [x] Added a test confirming the unsupported bundle remains explicitly marked as unsupported.
- [x] Added tests confirming product cards have no checkout controls and the storefront continues to disclose that proposed prices are not active payment requests.
- [x] GitHub Actions Worker scaffold tests passed in run #35 for storefront regression-test commit `400b9590c49ca47c0ce0c153c74307a2a007f5a8` (Node.js and Python/SQLite workflow); checklist-only commit `902e4c1d73cdc2a134dfc461be58e9835996bf04` did not trigger a run because it changed no workflow-path files.
- [x] Documented the strict allowed-origin CORS contract in `cloudflare-worker/CLOUDFLARE_SETUP.md` (documentation only; no origin is configured yet).
- [ ] After separate Worker deployment, verify the live storefront origin and implement/test its exact CORS allowlist before any browser-to-Worker API connection. Do not use wildcard origins with credentialed requests.
- [ ] Keep checkout disconnected until D1/R2 setup, Razorpay test-mode, and protected-download tests are complete.


### Storefront regression CI confirmation (29 Dec 2026)
- [x] GitHub Actions run #35 completed successfully for commit `400b9590c49ca47c0ce0c153c74307a2a007f5a8`.
- [x] The run covers the storefront/backend product-ID alignment, unsupported bundle marker, absence of checkout controls, and proposed-price/payment disclosure tests, alongside the existing Node and SQLite tests.
- [ ] Live Cloudflare D1/R2 and Razorpay sandbox end-to-end tests remain outstanding; CI success does not authorize sales activation.

- CORS setup contract documented in commit `e3dbee6703e036d4bcf6aa2f4311e3eb66803447`; actual CORS remains unconfigured until the deployed storefront origin and separate Worker endpoint are verified.


### Deployment-readiness regression tests (29 Dec 2026)
- [x] Added six automated checks for the disabled-by-default deployment guard, exact D1/R2 binding names, explicit unconfigured resource placeholders, both D1 migrations, private R2 and strict CORS documentation, and required secret-name documentation.
- [x] GitHub Actions run #37 completed successfully for commit `bcc04ccd37328d7095ccd7e8913e16465bc539d2`.
- [ ] These are repository/configuration checks only. Actual Cloudflare R2/D1 resources, secrets, deployment, live D1 behavior and Razorpay sandbox transactions remain unconfigured/unverified.
- [ ] Keep payment and download routes disabled until end-to-end tests are completed.
