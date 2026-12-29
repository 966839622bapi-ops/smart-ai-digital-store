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

## Current status
The five corrected Odia PDFs and their ZIP have passed local file-integrity, PDF page-count, text-extraction and embedded-font checks. Android-device review has not been confirmed. The current website is a static catalogue; it does not yet provide payment processing or protected paid downloads. No paid PDFs have been added to the public website. Payment activation remains disabled.
