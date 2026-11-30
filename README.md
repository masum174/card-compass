# Card Compass

A mobile-friendly, multi-country credit and debit card comparison project. Users enter **amount + merchant** and see a ranked explanation. No login is required.

## Run locally

Install Node.js 20 or later. No package installation is needed for local mode.

```sh
cd card-compass
node server.mjs
```

Open http://localhost:4173. Alternatively use `npm start` if npm is installed.

Run the calculation tests:

```sh
node --test tests/engine.test.cjs
```

## What works

- Two purchase inputs: amount and where the user will spend. Country is selected once and remembered.
- Rankings across the supported starter catalog, with reward and surcharge-waiver breakdowns.
- Optional payment method, Prime status, exclusions and checkout offers.
- Optional searchable card checklist and "Only compare cards I own".
- Saved browser settings; export/import for local transfer.
- Optional email-link account login and cloud wallet sync, after Supabase setup.
- Card data separated from the calculation engine.
- Remembered country selector, correct local currencies and credit/debit filters.
- Country-specific merchant options, including Indian Swiggy Dineout and EazyDiner/PayEazy.
- Coverage view separates listed-only cards from reward-supported products.
- Feedback form and attribution for Shaik Masumvali.

## Shared updates

The app now fetches public/catalog.json at startup. Publish source-checked rules once to update all visitors on their next visit; saved wallet selections remain separate. See docs/DATA-SOURCES.md for the publishing command, provider research and current gaps. No worldwide feed has been connected.

## Current limits

Current coverage is **69 entries across India, the United States, the United Kingdom, Canada and Singapore**, with selected calculation rules for **22 products**. Both credit and debit products are represented. This is not a complete worldwide database. Missing rules are shown as unranked, never assumed to earn zero. Rules were checked on 30 November 2026; they are not live feeds.

The default all-cards mode may recommend a card a visitor does not own. This is product discovery, not a guarantee of card eligibility or approval. Wallet mode filters to selected entries.

The first version estimates standard eligible transactions. Payment route, available caps, reward redemption value, merchant classification and account-specific offers can change the answer. The app exposes these assumptions rather than promising a guaranteed optimum.

Local mode works now. Real account login needs your Supabase project and site URL. No hosted service was created and no live authentication or database isolation test has been performed against an actual Supabase project.

## Deploy for free

### Netlify

1. Create a Netlify account.
2. Upload the **public** folder using Netlify Drop.
3. Open the generated HTTPS URL on a phone.
4. Add to Home Screen from the browser menu.

For Git-based Netlify deployment, `netlify.toml` sets the publish folder to `public`; there is no build command.

### GitHub Pages

Publish the contents of `public/` as the Pages site. The entry file must be `index.html`. On GitHub Free, a public repository is required. See https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages .

Replace the entire deployed public folder when upgrading from the earlier 24-card version. Uploading an old standalone HTML file will still show its old catalog.

The project files need to remain together: index.html, catalog.js, catalog.json, catalog-validation.js, bootstrap.js, engine.js, app.js, config.js and auth.js. Uploading only index.html is insufficient for this modular version.

## Enable real login

This starter uses optional Supabase email magic links. You do not collect passwords or bank credentials.

1. Create your own Supabase project: https://supabase.com .
2. Run `supabase/schema.sql` in its SQL Editor once.
3. Enable Email authentication. Set Auth URL Configuration / Site URL to your hosted HTTPS origin. Add the exact deployed URL and `http://localhost:4173/` to redirect URLs while developing.
4. Copy the project URL and **publishable browser key** (or legacy anon key) into `public/config.js`.
5. Redeploy.
6. In Account, request a link by email. Open the email link on the same device.
7. Tick cards and optionally enable wallet-only mode; changes save to your account.

Only the publishable browser key belongs in config.js. **Never add a secret key, service_role key, bank password, PAN, CVV or OTP.** Database row-level policies isolate each authenticated user's record.

The Supabase browser client loads from esm.sh only when account configuration is present. Production releases should pin/vendor a reviewed SDK version. Cross-device updates use last completed write wins; there is no real-time collaborative merge. Reload cloud replaces the displayed browser copy. Export first if you need to preserve local changes.

Free service limits and email delivery limits can change; check https://supabase.com/pricing before launch. A paid plan may be needed at scale.

## Project layout

- `public/index.html`: mobile interface
- `public/catalog.js`: starter cards, reward rules, issuer URLs and market metadata
- `public/engine.js`: deterministic reward calculation and ranking
- `public/app.js`: comparison, optional wallet and local storage
- `public/config.js`: public service configuration
- `public/auth.js`: optional login, user-scoped profiles and cloud sync
- `supabase/schema.sql`: wallet table and row-level access policies
- `server.mjs`: dependency-free local static server
- `tests/`: calculation regression checks
- `docs/PRODUCT.md`: positioning, validation and expansion roadmap
- `docs/ARCHITECTURE.md`: data pipeline and internationalization design

The archive excludes local node_modules, caches, screenshots, service credentials and prior spreadsheet builders. Before a public launch, complete the acceptance checklist in docs/ARCHITECTURE.md.

## Feedback email setup

The Feedback form posts to FormSubmit at masumvali03@gmail.com. No SMTP secret is shipped.

1. Host public/ on an HTTPS site.
2. Submit the feedback form once from that hosted site.
3. Open the FormSubmit activation email sent to masumvali03@gmail.com and confirm it.
4. Submit another feedback message and confirm actual inbox delivery.

Email delivery has not been activated or verified by this project update. Browser checks intercepted the form request, so no test email was sent. The form keeps provider reCAPTCHA enabled, includes a honeypot, and explains who receives submitted contact details.

After activation, FormSubmit can provide a random endpoint identifier to replace the email address in the form action. Your requested public contact address remains in the footer.

Provider documentation: https://formsubmit.co/documentation and https://formsubmit.co/help .

## Attribution

Developed by Shaik Masumvali 🇮🇳  
Contact: masumvali03@gmail.com

## Expanded coverage notes

The India directory contains additional source-listed credit and debit products whose reward rules are still pending. Those entries can be selected but are not ranked automatically. Selected rules on 22 products are not a complete implementation of every benefit on those products.

Chase UK debit rewards require monthly qualification and remain unranked unless the user confirms eligibility under Optional payment details. Amazon Barclaycard estimates outside Amazon use the ongoing rate after month 12 and identify the first-year difference. Canadian grocery rules apply the lower base earn rate after their annual accelerated cap.

All international calculations currently assume domestic spending in the selected market's currency. FX fees, conversion and cross-border card use are not implemented.

Version 0.5: unsupported cards are disabled in wallet selection; merchant/payment choices are limited to implemented routes. Coral Visa/RuPay and Axis Neo have selected retail calculations. Their point-to-rupee values use explicit illustrative assumptions (INR 0.25 and INR 0.20 respectively), not issuer-guaranteed cashback. Full catalog coverage remains unfinished.
