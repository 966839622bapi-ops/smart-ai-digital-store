# SMART AI DIGITAL STORE

A mobile-first static catalogue for Odia and English digital learning products.

## Current verified project status
- Responsive storefront catalogue source is present in `index.html`.
- PWA manifest, icon, install prompt and service worker source are present.
- Five guide manuscripts are present in `products/` as editable Markdown drafts.
- Five corrected Odia PDF editions were generated outside this public repository using Noto Sans Oriya.
- Each corrected PDF was checked locally: two pages, Odia text extraction works, and Noto Sans Oriya is embedded.
- The five-PDF ZIP passed a local archive integrity and contents check.
- A launch checklist records completed QA and remaining launch blockers: [STORE_LAUNCH_CHECKLIST.md](./STORE_LAUNCH_CHECKLIST.md).

## Sales status: NOT ACTIVE
The live catalogue is a static website. It does not currently create orders, process payments, verify payment callbacks, or deliver protected paid downloads. Product prices shown on the page are proposed only. No paid order should be accepted until the complete checkout and download flow has been implemented and tested.

## Secure launch requirements
1. Keep final paid PDFs and paid source files out of this public repository.
2. Store paid files in a private object store (for example, a private Cloudflare R2 bucket).
3. Use a server-side Worker/API to create payment orders and verify provider signatures/webhooks.
4. Record verified orders server-side and issue short-lived, order-bound download access only after successful verification.
5. Test successful, failed, duplicate, expired, and unauthorized payment/download cases.
6. Publish accurate contact, privacy, terms, delivery, and refund information before enabling sales.

Never put payment secrets, API private keys, or unrestricted paid-file URLs in this repository or browser-side code.

## Free publishing and PWA
This repository can host a static catalogue. The installable PWA is not a native Play Store app. Actual live deployment and Android installation must be checked separately.

## PDF build workflow
The GitHub Actions workflow builds PDFs from the Markdown drafts using Pandoc and XeLaTeX. Its current Lohit Odia font build is not the same as the separately corrected Noto Sans Oriya PDFs; do not treat a new workflow artifact as the final approved PDFs without checking its output.
