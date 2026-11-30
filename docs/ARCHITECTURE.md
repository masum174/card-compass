# Architecture and next steps

## Current implementation

The browser fetches a shared, validated multi-market JSON catalog at startup, with a visible bundled fallback if loading fails. The pure comparison engine applies matched merchant/payment rules, exclusions, a reward cap and a separate fuel-waiver cap. It ranks calculated net values. Unsupported records remain visibly unranked.

Local profiles are stored under separate guest/user keys. Optional Supabase Email Auth provides sessions; one JSON settings row per user stores wallet selection, wallet-only mode and manual cap usage. RLS policies constrain reads and writes to auth.uid(). Account refresh loads the cloud record before enabling writes; failed cloud loads do not silently overwrite it.

The SDK is loaded only if public configuration is provided. No account or external database is provisioned by the download.

## Data required for international coverage

A product identifier must include issuer, issuing country, network, product version and effective dates. Similar card names can have different benefits in different countries.

A production catalog should store:
- ISO country and currency; payment and transaction currency separately.
- Card product, version, network, debit/credit and application availability.
- Merchant IDs/MCC eligibility, channel, region, payment route and exclusions.
- Earn rate, spend rounding, currency units and reward type.
- Point value assumptions and available redemption routes.
- Caps, cap bucket, calendar or statement period, and account usage.
- Fuel waivers, foreign-exchange fees, other surcharges and tax treatment.
- Offer validity window, eligibility, activation and stacking restrictions.
- Source URL, evidence hash, retrieved/reviewed dates and review owner.

Never compare nominal USD points with INR cashback. Normalize only using explicit currency and redemption assumptions. Do not assume an Indian card's rules apply overseas.

The current engine deliberately rejects an explicit unsupported country. Switching a currency symbol is not internationalization. Additional locales require reviewed data and tests before enabling their selector.

## Proposed data update system

Issuer sources or licensed feeds → fetch queue → versioned evidence → extracted draft rules → review and regression tests → published catalog API.

There is no assumed universal public API of all card rewards. Verify source availability and permitted usage issuer by issuer. AI can help extract proposed rules, but calculations should use structured, reviewed data.

Store snapshots and effective dates. A page hash change should create a review task, not immediately replace live rates. Mark stale or uncertain rules in results; withhold unsupported claims. Maintain an audit trail and rollback option.

Use scheduled refresh for public terms. Personal bank offers and remaining reward caps cannot be inferred reliably from public pages; keep those optional user inputs or add a supported, consent-based connection later.

A global service also needs localized merchant mapping, dispute/report flows and operations staff/data partners. Free static hosting does not remove those maintenance costs.

## Low-input ranking improvements

1. Resolve merchant from autocomplete, with transparent category fallback.
2. Infer payment route only when justified; display the assumption.
3. Rank by net usable reward value, with restricted balance/points shown distinctly.
4. Show conditional Prime/cap/offer alternatives if they could change the winner.
5. If the catalog is incomplete, label "highest calculated among supported cards".
6. In all-cards mode, say the user may not own the result; wallet filtering stays optional.
7. Track a chosen card only after a user confirms the transaction, not when they preview it.

## Required acceptance checks before a public account launch

- Deploy a real Supabase test project, apply the schema, and verify sign-in link callbacks on desktop and mobile.
- Confirm user A cannot read, update, insert for, or delete user B's row using direct API requests.
- Test two-user account switching, expiration, offline saves, failed reloads and concurrent devices.
- Complete account deletion/data export and a clear privacy policy for the actual operator.
- Pin or vendor the SDK and review hosted security headers, abuse controls, email delivery and monitoring.
- Add database migration tracking; schema.sql is a one-time bootstrap, not a repeatedly idempotent migration.
- Add recorded rule fixtures and merchant-exclusion/cap-boundary tests before expanding coverage.
- Obtain real device and native browser checks; phone-sized desktop tests are helpful but not a substitute.
- Review archived/stale rules, missing reward paths and restricted reward valuations with pilot users.

Supabase is configured on the deployed site. Real isolated-browser persistence and cross-account RLS checks passed using synthetic users, which were removed without sending emails. Public email delivery still needs custom SMTP. Five-country starter coverage is implemented; exhaustive global coverage and a live issuer feed remain incomplete.

## Test coverage in this starter

Node tests cover ranking, wallet filtering, fuel reward rounding, waiver bounds, full/partial caps, invalid amounts, excluded routes, manual overrides and unsupported countries. Browser checks exercise the no-login flow, optional selection, persistence, search, account-unconfigured state and mobile overflow. Authentication needs the real-service acceptance checks above.

Shared-catalog checks also cover updated calculations, invalid-feed fallback and preservation of wallet selections when new cards appear.

## Version 0.4 implementation

Schema v2 contains a markets array (country, currency, locale and supported merchant routes). Cards reference a single issuing market and credit/debit type. Comparison filters the market before evaluating rewards; mismatched transaction currencies are rejected. There is no cross-currency conversion.

Reward rules can share a capBucket, specify fallbackRate after an accelerated cap, or require an explicit eligibility flag. Tests cover Canadian annual grocery overflow, shared HDFC debit caps and conditional Chase UK debit qualification. Country, wallet selection and eligibility are optional saved profile settings.

Feedback is a standard POST form to FormSubmit, with the public recipient requested by the project owner. It requires owner email activation before delivery can be confirmed. This project does not claim that activation is complete.

Version 0.5: all listed cards can be selected; missing routes are identified separately. Coral Visa/RuPay and Axis Neo have selected retail calculations. Their point-to-rupee values use explicit illustrative assumptions (INR 0.25 and INR 0.20 respectively), not issuer-guaranteed cashback. Full catalog coverage remains unfinished.

Version 0.6 restores all listed card and merchant selections. Source-check reports do not automatically approve new calculations. The existing feedback service is retained by owner preference; self-hosted SMTP is optional and not configured.
