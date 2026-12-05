# Card Compass

Mobile-friendly credit and debit card comparisons. Enter an amount and merchant; choose an issuing country once. Wallet selection is optional and all listed cards can be selected.

## 0.11.0 merchant rankings

Explore opens a store-specific ranking in place. Cash/statement values, restricted rewards, points, and unconfirmed partner opportunities are separated. Zudio’s inconsistent published partner eligibility remains conditional; its NeuCoin redemption restriction is explained separately. Westside, Croma and BigBasket have scoped Tata partner rules; shared caps apply and direct-card acceleration never carries into UPI. The historical ICICI DMart offer expired in 2021 and is excluded.

[Merchant review and limitations](docs/MERCHANT-RANKING-REVIEW.md). [Complete rule audit](public/rule-audit.json) covers every listed card, including entries without rules; fetching a source is not financial verification. Rebuild with `node scripts/review-merchant-rules.mjs`, `node scripts/publish-catalog.mjs public/catalog.json` and `node scripts/audit-card-rules.mjs`. Run all tests before publishing.

## 0.10.0 workbook import

Open **More → Indian card directory** to search all 1,320 supplied workbook rows. Imported names, networks, editions and statuses remain unverified assertions unless separately sourced. They are selectable without inventing reward calculations. The workbook is not a verified count of issued Indian products.

The release adds research for 36 products, 74 sourced benefit records, shared golf usage and offline directory support. [Acceptance and limitations](docs/NEXT-PHASE-ACCEPTANCE.md) · [all 640 family research records](docs/india-research-inventory.json).

Reproduce the import with `scripts/extract-india-directory.py INPUT.xlsx data/imports/india-master-directory.json` (Python/openpyxl), then run `node scripts/import-india-directory.mjs`, `node scripts/research-india-benefits.mjs`, `node scripts/publish-catalog.mjs public/catalog.json`, and `node scripts/report-coverage.mjs`. The extraction treats cells as data and never executes workbook content. Review source changes before publishing; this is not automatic financial verification. The original XLSX is unchanged.

## Latest implementation

Version 0.11.0 merchant evidence: docs/MERCHANT-RANKING-REVIEW.md. Version 0.10.0 acceptance evidence and limitations: docs/NEXT-PHASE-ACCEPTANCE.md. Regenerate inventory with `node scripts/report-coverage.mjs`. This release is partial; do not describe the database or Benefits Explorer as exhaustive.

## Card Compass 2.0 implementation

The full requested roadmap is preserved in docs/CARD-COMPASS-2.0-REQUEST.txt. Version 0.8.0 ships the first working foundation, not the entire roadmap. See docs/2.0-STATUS.md for implemented and outstanding work.

New: Home / Compare / Wallet / Explore / More navigation, a searchable category-suggestion merchant directory, optional wallet metadata and manual spending/reward/benefit records, an annual-fee planning calculator, explicit reward priority/overlap validation, dark appearance, and installable offline comparisons. Existing international issuing markets remain available. Personal data is never stored in service-worker caches.

Browser checks: install Playwright separately and run `PLAYWRIGHT_MODULE=/absolute/path/to/playwright TEST_URL=http://localhost:4180 node scripts/test-browser-foundation.cjs` with the local server running. Checks include merchant fallback, wallet metadata, offline reload and mobile overflow. The browser script is optional; unit tests have no dependency installation requirement.

## Current state

- 69 card entries in five issuing markets.
- Calculation paths for all 69 listed products: cash-value estimates where a conversion is recorded; reward units otherwise. These cover standard base and selected category routes, not all benefits.
- Issuer links, review dates, caps, country/currency separation and point-value assumptions are recorded.
- All cards remain selectable. Every selected card gets a calculation, exclusion, unsupported-route explanation or a specific terms/eligibility check. Missing information is never treated as zero rewards.
- Version 0.7: 161 reviewed rule records, fuel-waiver bounds, weekday/weekend rewards, conditional account/variant settings and explicit per-card outcomes.
- Bank HTML/PDF content does not automatically become a trusted financial calculation.

## Run and test

Node.js 20+; Python 3.11+ only for the optional API/tests.

```sh
node server.mjs
node --test tests/*.test.cjs
python3 -m unittest discover -s backend -p 'test_*.py'
```

Local UI: http://localhost:4173 . No npm install is needed for the static app.

## Hosting

The current site is https://masum174.github.io/card-compass/ .

GitHub Actions publishes public/ after pushes to main. GitHub Pages serves static files; it cannot run the Python API. No server is required for published comparisons or the default feedback flow.

## Feedback choices

The default keeps the existing FormSubmit service, as agreed by the owner after discussing the additional server requirement. It sends to masumvali03@gmail.com.

After hosting, submit the form once and confirm the activation email in that inbox. Until activation, delivery is not confirmed. Provider docs: https://formsubmit.co/help . The form retains provider CAPTCHA and a honeypot. Tests intercept provider requests and do not send actual email.

Optional alternatives in public/config.js:
- feedbackMode: 'email' opens a draft in the visitor's mail app; they must press Send.
- feedbackApiUrl: an HTTPS URL to our self-hosted /feedback endpoint overrides the default. See backend/README.md.

The self-hosted API uses SQLite and direct SMTP, without a form-processing vendor. It still needs a backend host and privately configured email transport. No host or SMTP credentials are currently configured.

## Card updates

public/catalog.json (schema v3) is the shared published dataset. Older v2 clients must reject it because they cannot distinguish reward units from currency. On startup the browser fetches it; the bundled fallback is labelled if fetching fails.

```sh
node scripts/check-issuer-sources.mjs
node scripts/publish-catalog.mjs path/to/reviewed-catalog.json
```

The issuer checker fetches known source URLs and saves hashes/statuses to var/issuer-checks/latest.json. It identifies missing references, failed requests and changed pages. Dynamic web content can change hashes without a policy change. It never silently replaces earn rates.

A manual GitHub Actions workflow named Review issuer source changes runs the same check and makes its report available as an artifact. No recurring schedule is installed.

To add rules, check the issuer source, normalize earn/cap/merchant terms, add regression cases, validate and publish. Every card has product evidence and a standard earn calculation; detailed scope is recorded on the card. See docs/reward-review-2026-11-30.md for the reviewed coverage and unresolved source conflicts. No source checker automatically approves changed rates.

## Optional live API

backend/service.py provides:
- GET /catalog: operator-maintained JSON feed or current published file.
- POST /resolve-rules: refreshes that feed and records a missing-rule request.
- POST /feedback: persistent feedback queue and SMTP delivery.

Set rulesApiUrl in public/config.js after hosting. When configured, comparing a missing rule checks the backend and applies newer validated catalog data without losing the wallet. It is a live feed/review workflow, not a universal issuer-page parser. It cannot invent missing rates or guarantee worldwide coverage.

## Optional account login

1. Create your own Supabase project and run supabase/schema.sql once.
2. Enable Email authentication; configure the deployed site URL and redirect allowlist.
3. Add the Supabase project URL and publishable browser key to public/config.js.
4. Redeploy and verify real sign-in, cross-device sync and user isolation.

The deployed site uses the Card Compass Supabase project in Mumbai. The browser configuration contains only a public publishable key. Row-level policies restrict wallet access to its owner. Real-service checks passed for wallet persistence, two isolated browser sessions, cross-user read/write denial and anonymous access denial; synthetic accounts were removed without sending emails.

Email login is a limited preview: Supabase’s built-in sender only delivers to organization team members. Configure custom SMTP before enabling public signup (https://supabase.com/docs/guides/auth/auth-smtp). Site and callback URLs are in supabase/config.toml. Guest selections are copied into a new account when it has no saved cloud wallet; an existing cloud wallet takes precedence. Changes save automatically; other devices load the latest wallet on sign-in, page reload or Reload cloud. Simultaneous changes use the last completed save.

Never put a service-role key, SMTP password, PAN, CVV or OTP into the frontend or repository.

## Structure

- public/: browser UI, catalog, engine, optional account and feedback clients
- scripts/: catalog validation/publication and issuer-source checks
- backend/: optional self-hosted API, SMTP queue and tests
- tests/: model, source-check and catalog checks
- docs/: product direction, architecture and source inventory
- .github/workflows/: deployment and manual issuer-review checks

## Attribution

Developed by Shaik Masumvali 🇮🇳  
Contact: masumvali03@gmail.com
