# Shared catalog and coverage

End users do not enter issuer reward rules. The application operator maintains one catalog; every new page load fetches the current published JSON. Wallet selections stay separate, so users do not re-enter them when rules change. Card IDs must remain stable.

## Implemented

- public/catalog.json is the shared multi-country data file.
- public/config.js can point catalogUrl at an HTTPS JSON endpoint/CDN.
- Browser requests bypass its ordinary HTTP cache; the configured server/CDN must also serve current data.
- Startup checks the schema, card references, review metadata, rates and source links before using a response.
- If loading fails, a visible status identifies the bundled starter fallback.
- scripts/publish-catalog.mjs validates a complete reviewed input and atomically replaces catalog.json.
- Updates are checked when the app opens, not while a user is reviewing a transaction.
- This does not automatically ingest issuer changes or add worldwide rules.

To publish:
```sh
node scripts/publish-catalog.mjs path/to/reviewed-catalog.json
node --test tests/*.test.cjs
```
Deploy public/ after publishing. For a separate catalog server, enable CORS for the app origin. Do not put provider secrets into public/config.js; fetching paid feeds belongs in a server-side ingestion job.

## Sources investigated on 30 November 2026

### CardAPI
https://cardapi.dev/docs/quickstart

Its documentation covers US and Canadian product data. A free API key is available; the free response includes only a subset of reward rates. Broader fields and all reward rates depend on the plan. Provider data needs explicit conversion of points-per-unit, cap units, eligibility and category semantics; do not copy multipliers directly into cash percentages.

No CardAPI account/key was created, no subscription purchased and no data imported.

### Miles public catalog
https://askmiles.ai/developers

Documents a free keyless product catalog. Its free schema excludes reward multipliers and other detailed benefit values, so the list alone cannot calculate which card wins. The published API documentation does not establish complete global coverage.

No Miles data has been imported or relabelled as verified rewards.

### StackEasy
https://www.stackeasy.ai/developers/

Describes a US-focused reward database and access/pricing process. Coverage claims belong to the provider and were not independently audited. It is a candidate source, not an active integration.

### Issuer sources
The 23 reward-supported products link to issuer terms in catalog.json. Additional countries need their own verified sources and localized calculation tests.

## What remains for worldwide recommendations

1. Obtain appropriate provider access and confirm coverage and usage rights.
2. Write versioned server-side provider adapters and preserve raw evidence.
3. Review data gaps, reward valuations, merchant taxonomy and cap semantics.
4. Implement and test each market/currency in the engine and UI.
5. Publish reviewed catalogs and show actual coverage and freshness.

Schema v2 and the engine support the five published markets. Adding names without earn rules does not add recommendation coverage. No complete global data feed was found during this research; that is not a claim that none can exist.

A remembered country preference is implemented: country of issue and transaction currency cannot reliably be inferred from amount and merchant alone. Optional wallet selection remains the only way to limit results to cards a user already owns without connecting an account.

## Added issuer-sourced coverage

US: Wells Fargo Active Cash, Capital One Quicksilver and Chase Freedom Unlimited.  
UK: Barclaycard Rewards, Amazon Barclaycard and conditional Chase Debit.  
Canada: American Express SimplyCash and SimplyCash Preferred.  
Singapore: Citi Cash Back+, Standard Chartered Simply Cash and American Express True Cashback.  
India: existing selected rules plus the April 2026 SBI Cashback caps and HDFC EasyShop Platinum debit reward categories.

Additional Indian directory names come from issuer product directories/fee schedules. They are labelled listed-only until rules are verified. See SOURCE-INVENTORY.md for each entry's source and support status.

Version 0.5: all listed cards can be selected; missing routes are identified separately. Coral Visa/RuPay and Axis Neo have selected retail calculations. Their point-to-rupee values use explicit illustrative assumptions (INR 0.25 and INR 0.20 respectively), not issuer-guaranteed cashback. Full catalog coverage remains unfinished.

Version 0.6 restores all listed card and merchant selections. Source-check reports do not automatically approve new calculations. The existing feedback service is retained by owner preference; self-hosted SMTP is optional and not configured.
