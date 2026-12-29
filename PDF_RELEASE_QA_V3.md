# PDF Release QA — Version 3

Date: 2026-12-29

## Automated checks performed

Archive: `SMART_AI_DIGITAL_STORE_5_EBOOKS_ODIA_FIXED_v3.zip`

- ZIP CRC/integrity check: passed.
- PDF entries: exactly 5.
- Each PDF opens with Poppler PDF tools.
- Each PDF has exactly 2 pages.
- Noto Sans Oriya font is embedded in every PDF.
- Extracted text contains substantial Odia Unicode characters in every PDF.

| PDF | Pages | Noto Sans Oriya embedded | Extracted Odia characters |
|---|---:|---|---:|
| 01_AI_Tools_Guide_2026.pdf | 2 | Yes | 1,475 |
| 02_Digital_Business_Guide_2026.pdf | 2 | Yes | 1,607 |
| 03_Online_Earning_Guide_2026.pdf | 2 | Yes | 1,584 |
| 04_ChatGPT_Odia_Guide.pdf | 2 | Yes | 1,607 |
| 05_AI_Digital_Services_Catalogue.pdf | 2 | Yes | 1,451 |

## Important limitations

- These are automated file, font, page-count, and text-extraction checks; they do not prove perfect Odia spelling, grammar, factual accuracy, or rendering on every Android PDF viewer.
- PDF text extraction can split some Odia grapheme sequences even when the rendered page appears connected. The rendered pages were sampled, but all-page human language proofreading remains outstanding.
- Do not treat this QA as authorization to sell the files. Store payment and download routes remain hard-disabled until private storage, Cloudflare D1 integration, Razorpay sandbox verification, and end-to-end tests are complete.
- The ZIP currently contains a top-level `SMART_AI_DIGITAL_STORE_FINAL_v3/` folder with the five PDFs inside.
