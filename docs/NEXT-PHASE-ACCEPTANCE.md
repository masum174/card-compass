# Next-phase implementation acceptance report

Generated 2026-12-05. This is a partial implementation of the requested phase, not comprehensive Indian coverage. Existing international markets and stable wallet IDs are preserved.

## Implemented

Three source-reviewed exact products (HSBC Live+ Visa Infinite and two Amex cards), 10 conditional benefit records, filter/search/sort/period usage controls, card profiles exposing all stored rules/evidence, larger merchant directory with explicit unknown mappings, and offer validation/expiry/capped-discount processing connected to the comparison engine. No production merchant offer has been verified, so the active offer count is zero.

Source monitoring runs weekly with restored history cache, dated reports and draft source-change candidates. Cache retention is not permanent; reports are retained as workflow artifacts for 90 days. Normalized HTML/numeric hashes help triage changes; PDF hashes and ambiguous changes still require manual review. No rates are automatically extracted/approved.

CI now installs a pinned Playwright runner and Chromium, checks desktop/Android-sized/iPhone-sized layouts plus offline, local profile isolation, wallet persistence and benefits rendering, and uploads portable artifacts before Pages publication. Real auth/RLS testing remains a separate uncompleted integration check.

## Indian card counts by issuer

| Issuer | Records |
|---|---:|
| AU Small Finance Bank | 1 |
| American Express | 2 |
| Axis | 15 |
| BOBCARD | 1 |
| Federal Bank | 1 |
| HDFC | 16 |
| HSBC | 1 |
| ICICI | 11 |
| IDFC FIRST | 2 |
| IndusInd | 2 |
| OneCard (issuer unspecified) | 1 |
| SBI | 8 |

Total India: 61. All markets: 72.

## Indian merchant counts

| Category | Records |
|---|---:|
| amazon | 1 |
| bookmyshow | 1 |
| bpcl | 1 |
| cleartrip | 1 |
| cultfit | 1 |
| dineout | 1 |
| eazydiner | 1 |
| entertainment | 3 |
| flipkart | 1 |
| grocery | 12 |
| healthcare | 4 |
| hpcl | 1 |
| instamart | 1 |
| insurance | 1 |
| jewellery | 4 |
| myntra | 1 |
| otherfuel | 1 |
| railway | 1 |
| rent | 1 |
| restaurant | 12 |
| retail | 37 |
| sonyliv | 1 |
| swiggy | 1 |
| tatacliq | 1 |
| travel | 6 |
| uber | 1 |
| utility-telecom | 1 |
| zomato | 1 |

Total: 99. Brand-category suggestions are not verified MCCs or merchant offers. Travel/entertainment/jewellery/healthcare mappings without evidence require explicit category selection.

## Benefits and offers

| Verified conditional benefit type | Records |
|---|---:|
| Complimentary memberships | 1 |
| Domestic airport lounges | 2 |
| Forex | 1 |
| Gift vouchers | 1 |
| International airport lounges | 1 |
| Milestones | 3 |
| Welcome and renewal benefits | 1 |

Active verified offers: 0. Issuer-defined annual resets are not assumed to be calendar years. Guest/add-on access remains unknown unless specified.

## Conflicting and unverified inventory

- hsbc-cap: Current Visa Infinite page: INR 1,200 cap; older generic HSBC cashback article: INR 1,000. New variant only is modelled.
- pinnacle-golf: Product page lists March 2025 allowances; golf programme has a March 2026 revision. No current golf allowance published by this release.
- ixigo-online-rate: Prior review: AU online notice and co-brand benefits disagree (10 versus 5 points per INR 200); a point range is retained.
- bizpower-redemption: Prior review: product statement-redemption table and redemption form disagree (INR 0.15 versus INR 0.20); lower product-table value retained.
- bizgrow-redemption: Prior review: product statement-redemption table and redemption form disagree (INR 0.20 versus INR 0.25); lower product-table value retained.
- Full product metadata remains incomplete for 58 pre-existing Indian records. See coverage-report.json for exact IDs and missing fields.
- Existing ixigo online rate and HDFC redemption-value conflicts remain documented in reward-review-2026-11-30.md.

## Pending / partial

Complete issuer/family/network/legacy/discontinued inventory; all other benefit types and participating venue directories; comprehensive offer acquisition and checkout confirmation UI; custom cards, shared-limit deduplication and upgrade history; a server-authorized admin portal and approval/rollback workflow. The offer processor is tested with synthetic fixtures only and never publishes those fixtures as live offers.

## Security limitations

- Public email delivery still requires custom SMTP.
- No new live Supabase RLS test executed in this release; local profile isolation tested separately.
- No server-authorized admin publishing interface yet.
- Usage and qualification are user-recorded, not bank-connected.
- No automatic personalized offer discovery.
- Old issuer rules retain their prior review dates; they were not all re-verified.

## Validation

See GitHub Publish workflow for actual unit/backend/browser results for the deployed commit; browser assertions include offline calculations and separate local profile state, not real Android/iOS hardware certification. Artifact paths are relative or environment-configured.

Release validation on 5 December 2026: [GitHub Actions run 47510203190](https://github.com/masum174/card-compass/actions/runs/47510203190) passed 72 Node tests, 9 backend tests and Chromium checks at widths 1440, 390 and 375, then deployed GitHub Pages successfully. Browser coverage includes offline reload/calculation, merchant routing, benefit rendering, wallet persistence and local profile isolation. This is not a live Supabase RLS test or real-device certification.
