# Workbook import and issuer research acceptance — 0.10.0

Generated 2026-12-05. **Import complete; comprehensive issuer/variant/benefit verification remains partial.** Counts measure directory records, not confirmed distinct issued cards. The original workbook is unchanged.

## Implemented

All 1320 workbook entries are preserved with row IDs, sheet/row provenance and SHA-256. The Indian directory supports issuer/provider, group, research status, My Cards, text/network/row-ID search, sorting, pagination, wallet add/remove and individual profiles. All entries can be saved; unverified identities cannot generate invented rewards or UPI support. Existing wallet IDs and the 11 international records remain intact. Wallet search is paginated; the engine still checks every applicable entry, with expandable unresolved checks.

This release researched 36 products and adds 74 sourced benefit records. Sources, effective dates, exclusions, conditional spend requirements and unknown network/edition eligibility remain visible. Shared golf round/lesson usage uses one counter. Discontinued Legend lounge access is explicitly zero entitlement. Dated insurance expiry is enforced in the explorer. Standard Chartered Smart statement-cycle caps, Amex Gold point units and RBL World Safari domestic points are implemented; unsupported/historical routes remain explained, not zero-valued.

Weekly source monitoring now includes benefit PDFs. Changes remain manual-review candidates, never automatic financial-rule approval. Cache history and 90-day workflow artifacts are not permanent storage.

## Workbook inventory

| Group | Entries |
|---|---:|
| credit | 1108 |
| debit | 173 |
| other | 39 |

78 issuer/provider labels and 640 issuer/product families as supplied. Exact network and virtual/UPI combinations are not certified. {"issuer-research-pending":589,"partial-product-evidence":51}. Full family-level queue: [india-research-inventory.json](india-research-inventory.json).

## Indian catalog entries by issuer/provider label

| Group | Entries |
|---|---:|
| AU Small Finance Bank | 31 |
| Airtel Payments Bank | 2 |
| American Express | 16 |
| Axis Bank | 133 |
| BOBCARD | 49 |
| BPCL | 1 |
| Bandhan Bank | 11 |
| Bank of Baroda | 10 |
| Bank of India | 11 |
| Bank of Maharashtra | 16 |
| Barclays Bank India | 1 |
| BookMyForex (YES Bank / RBL) | 1 |
| CSB Bank | 5 |
| Canara Bank | 18 |
| Central Bank of India | 25 |
| Citibank India (Axis Migrated) | 1 |
| City Union Bank | 8 |
| Cosmos Co-operative Bank | 5 |
| DBS Bank India | 2 |
| Deutsche Bank India | 1 |
| Dhanlaxmi Bank | 1 |
| ESAF Small Finance Bank | 1 |
| EbixCash | 1 |
| Edenred India | 1 |
| EnKash | 1 |
| Equitas Small Finance Bank | 8 |
| Federal Bank | 27 |
| Fino Payments Bank | 1 |
| HDFC Bank | 169 |
| HPCL | 1 |
| HSBC | 1 |
| HSBC India | 19 |
| Happay (CRED) | 1 |
| ICICI Bank | 135 |
| IDBI Bank | 13 |
| IDFC FIRST Bank | 50 |
| India Post Payments Bank (IPPB) | 1 |
| Indian Bank | 11 |
| Indian Overseas Bank (IOB) | 17 |
| IndianOil (IOCL) | 1 |
| IndusInd Bank | 63 |
| Jammu & Kashmir Bank | 2 |
| Jana Small Finance Bank | 1 |
| Janata Sahakari Bank | 2 |
| Jio Payments Bank | 1 |
| Karnataka Bank | 10 |
| Karur Vysya Bank | 2 |
| Karur Vysya Bank (KVB) | 10 |
| Kotak Mahindra Bank | 73 |
| Niyo (SBM Bank India) | 1 |
| Niyo / Fintech Partner Cards | 2 |
| OneCard | 3 |
| Paytm Payments Bank | 2 |
| Pine Labs (Qwikcilver) | 1 |
| Pine Labs / LivQuik | 1 |
| Pluxee (formerly Sodexo) | 1 |
| Punjab & Sind Bank | 10 |
| Punjab National Bank (PNB) | 25 |
| RBL Bank | 42 |
| RazorpayX | 1 |
| Reliance BP Mobility (Jio-bp) | 1 |
| SBI | 16 |
| SBI Card | 162 |
| SVC Co-operative Bank | 5 |
| Saraswat Bank | 4 |
| Saraswat Co-operative Bank | 1 |
| South Indian Bank | 10 |
| Standard Chartered | 22 |
| Suryoday Small Finance Bank | 1 |
| TJSB Sahakari Bank | 3 |
| Tamilnad Mercantile Bank (TMB) | 6 |
| Thomas Cook India | 2 |
| UCO Bank | 14 |
| Ujjivan Small Finance Bank | 2 |
| Union Bank of India | 15 |
| Unity Small Finance Bank | 3 |
| Utkarsh Small Finance Bank | 1 |
| YES Bank | 34 |
| Zeta (RBL / IDFC) | 1 |

India: 1363; all markets: 1374. 64 Indian products have calculation rules; 1273 imported identities still lack independent issuer research. Names/issuer labels are not a count of licensed financial institutions. Alias links do not certify workbook status/editions.

## Indian merchants

| Group | Entries |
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

99 entries. Merchant category suggestions are not confirmed MCCs or checkout discounts.

## Benefits and offers

| Group | Entries |
|---|---:|
| Complimentary memberships | 1 |
| Concierge | 3 |
| Dining | 1 |
| Domestic airport lounges | 30 |
| Forex | 7 |
| Fuel | 1 |
| Gift vouchers | 2 |
| Golf coaching | 1 |
| Golf games | 1 |
| Groceries | 1 |
| Insurance | 3 |
| International airport lounges | 14 |
| Milestones | 8 |
| Movies and entertainment | 1 |
| Shopping | 2 |
| Welcome and renewal benefits | 7 |

83 conditional benefit records, plus 1 discontinued entitlement; 84 reviewed records total. Multiple benefit records can belong to one product. Product-level research is not exact-variant eligibility. Verified active promotional offers: 0; ongoing benefits are not silently relabelled as active bank offers.

## Conflicts and missing evidence

- **hsbc-cap**: Current Visa Infinite page: INR 1,200 cap; older generic HSBC cashback article: INR 1,000. New variant only is modelled.
- **pinnacle-golf**: Product page lists March 2025 allowances; golf programme has a March 2026 revision. No current golf allowance published by this release.
- **ixigo-online-rate**: Prior review: AU online notice and co-brand benefits disagree (10 versus 5 points per INR 200); a point range is retained.
- **bizpower-redemption**: Prior review: product statement-redemption table and redemption form disagree (INR 0.15 versus INR 0.20); lower product-table value retained.
- **bizgrow-redemption**: Prior review: product statement-redemption table and redemption form disagree (INR 0.20 versus INR 0.25); lower product-table value retained.
- **yes-reserv-forex**: Older marketing lists 1.75%; current KFS increases Reserv forex markup to 2% from 15 June 2026. Current KFS used.
- **yes-marquee-guest-reset**: Guest lounge document lists domestic quota per quarter; September 2026 KFS states two domestic guest visits per calendar year. No guest entitlement published.
- **hdfc-millennia-debit-lounge**: Eligibility subpage still says INR 5,000, while dated January 2026 terms and current main page require INR 10,000 plus voucher. Current dated rule used.
- **rbl-overseas-travel-points**: Marketing says no points overseas; detailed terms allow travel-category international points. No overseas points model published; verify applicable terms.
- **sc-smart-reset**: Smart marketing uses monthly caps, but dated FAQ specifies statement cycle from 25 August 2024; model uses FAQ.
- **idfc-wealth-railway**: Issuer lounge overview says 4 railway visits per quarter; product FAQ says 4 annually. No numeric railway entitlement published.
- **sc-ultimate-network**: Workbook claims Visa; current product page states Mastercard. Workbook variant retained as unverified; no network-specific calculations inherited.
- **workbook-virtual-upi**: Workbook systematically labels Visa/Mastercard/Amex virtual editions as UPI enabled without evidence. These are imported assertions, not verified RuPay credit-card UPI eligibility.

The family inventory lists every unresearched family. Fees, eligibility, network, availability, legacy status and unlisted benefits remain unknown unless separately sourced in a profile. Imported segment and status fields are explicitly workbook claims.

## Tests and reliability

83 Node tests pass locally, including all 1374 products across every supported merchant/payment route, source-row reconciliation, rule boundaries/effective dates, offer expiry, imported UPI claims, benefit expiry and shared quotas. Backend: 9 tests. Browser checks cover 1440/390/375 widths, offline directory/calculation, search beyond the first page, old-wallet migration, imported selection persistence, shared golf persistence, local profile isolation and no horizontal overflow. See the GitHub Pages workflow for the release commit's actual CI outcome and portable screenshots.

## Security limitations and remaining work

- All workbook rows are imported; exact product existence, network/edition and status are not verified for most entries.
- 36 products were researched in this release; this does not mean every benefit of those products was verified.
- Product-level benefit evidence is not proof that a workbook network/edition exists or qualifies.
- Import timestamps are not verification dates. Existing rules retain earlier review dates.
- Public email delivery still requires SMTP configuration.
- Browser tests cover local profile isolation, not live Supabase RLS or real Android/iOS hardware.
- No bank-linked usage, permanent source-history database or server-authorized admin publishing portal.

Remaining: verify all imported product identities and benefits with issuer evidence; reconcile all networks/editions and obsolete products; populate the remaining benefit types and venue directories; complete verified merchant-offer acquisition/checkout confirmation; custom cards/shared limits/upgrades; restricted admin publishing, permanent source history and rollback. No full card numbers, CVVs, PINs or OTPs are collected by these features.

## Confirmed deployed checks

[GitHub Actions run 47513377493](https://github.com/masum174/card-compass/actions/runs/47513377493) passed for commit `7daa00e`: 83 Node tests, 9 backend tests, and Chromium checks at 1440, 390 and 375 pixels, followed by successful GitHub Pages deployment. Screenshots are in the browser-artifacts download.
