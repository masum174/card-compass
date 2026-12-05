# Merchant rankings and full card rule audit — 0.11.0

Reviewed 5 December 2026. Merchant identity now remains attached throughout a comparison; Explore no longer redirects a Zudio click to a generic retail screen. Every listed merchant has an in-place view, with category suggestions explicitly distinguished from merchant-specific evidence. Unmapped categories need an explicit choice and never select an unrelated merchant.

## Calculations implemented

Eight scoped rules add Tata Neu Plus / Infinity partner earn at Westside, Croma, BigBasket and Zudio. Westside, Croma and BigBasket are in HDFC’s published eligible-brand annexure. Recognized merchant/terminal IDs, eligible non-EMI direct-card purchases, exclusions and reward caps apply. BigBasket shares existing grocery and statement limits; these are not new independent caps. No NeuPass loyalty rewards are stacked. Nominal NeuCoin restricted-value estimates precede issuer per-component integer posting; they are not exact final NeuCoin credits.

Zudio is listed on the official Tata Neu partner marketing page, while HDFC’s published annexure omits it. The view shows its potential partner-rate ranking separately. The user may include that scenario only after confirming transaction-specific eligibility with the issuer/applicable terms. Zudio’s prohibition on redeeming NeuCoins at its stores is displayed separately from earning card rewards. No generic Tata-company inference is used. Card payment and merchant UPI use different rules; Visa is not credit-card UPI.

There is no claim that Tata Neu Plus, Infinity or Axis ACE is universally best. Cash/statement-value ranking and restricted-value ranking are separate, with the applicable amount, route, caps and evidence shown. Points from unrelated programmes are not ranked as rupees. Merchant-specific verified offers require matching store identity; expiry and eligibility still apply. No new active checkout promotion has been certified in this release.

## Official evidence

- [HDFC eligible Tata brands](https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/tata-neu-plus-hdfc-bank-credit-card/pdfs/TATA_Neu_List_Brands.pdf): Westside, Croma, BigBasket; Zudio omitted.
- [Tata Neu partner marketing](https://www.tataneu.com/creditcard/): Zudio listed in partner imagery; Plus / Infinity card partner rates differ. JavaScript-rendered page; source-fetch hashes are not proof of its current product content.
- [Zudio payment terms](https://www.zudio.com/pages/terms-conditions): NeuCoins not accepted for redemption at Zudio.
- [HDFC Plus FAQ, updated October 2026](https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/tata-neu-plus-hdfc-bank-credit-card/pdfs/tata_neu_plus_card_faq.pdf): direct partner earn, merchant-ID qualification, separate UPI rates, 500 monthly UPI ceiling and integer posting.
- [HDFC Infinity terms](https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/tata-neu-plus-hdfc-bank-credit-card/pdfs/tata_neu_infinity_card_tnc.pdf): base/partner components, caps and integer-posting wording. Conflicting rounding wording remains in the conflict inventory.
- [ICICI DMart offer](https://www.icici.bank.in/offers/credit-n-debit-card-ofr/dmart-offer): explicitly expired on 30 June 2021. Search-result snippets advertising 5% must not be treated as current offers.

## Validated examples

Using a INR 1,000 eligible purchase and full caps:

| Store / route | Card | Nominal estimate | Status |
|---|---|---:|---|
| Zudio direct card | Neu Infinity | 15 NeuCoins restricted value | Base scenario |
| Zudio direct card | Neu Infinity | 50 NeuCoins restricted value | Partner eligibility must be confirmed |
| Zudio direct card | Neu Plus | 20 NeuCoins restricted value | Partner eligibility must be confirmed |
| Zudio direct card | Axis ACE | INR 15 | General category estimate |
| Zudio Tata Neu UPI | RuPay Neu Infinity | 15 NeuCoins restricted value | RuPay confirmation and UPI cap apply |
| Westside / Croma direct card | Neu Infinity | 50 NeuCoins restricted value | Eligible partner terminal |
| DMart in-store grocery category | HSBC Live+ Visa Infinite | INR 100 | Grocery MCC and cap availability assumed |

At INR 3,000 DMart spend, the implemented grocery rule returns INR 300 before cap usage; once its shared cap is exhausted, an eligible Axis ACE INR 45 estimate can rank above it. Actual reward eligibility depends on terminal MCC and the exact card programme. These are deterministic regression examples, not a promise of checkout acceptance.

## All-card update status

The machine-readable [rule audit](../public/rule-audit.json) evaluates all 1,374 catalog entries over 131,224 country/category/payment combinations. 177 rules cover 75 products; 1,299 entries still lack calculation rules, including 1,273 imported identities with no issuer evidence. Those entries remain selectable and receive explicit unverified/unavailable outcomes. All-card financial verification is unfinished. No generic rate or copied sibling-card entitlement has been invented for them.

Source monitoring covers issuer/card and merchant evidence URLs and records fetch failures/change candidates for manual review. Fetch success, unchanged hashes and numeric signals do not approve a financial rule. Existing rule verification dates were not globally replaced with today’s date.

## Reliability

93 Node tests validate all-card outcome completeness, scoped merchant isolation, cap sharing/exhaustion, UPI separation, date/offer expiry, unknown merchants and source validation. Nine backend tests remain intact. Browser checks cover desktop / Android-sized / iPhone-sized widths, in-place store rankings, same-profile auth initialization, offline calculations and directory access, wallet migration/persistence and local profile isolation. Real-device certification and a new live Supabase RLS test are not claimed.

## Confirmed release validation

[GitHub Actions run 47515557546](https://github.com/masum174/card-compass/actions/runs/47515557546) passed for commit `38e43df`: 93 Node tests, 9 backend tests, browser checks at 1440, 390 and 375 pixels including offline merchant ranking, and GitHub Pages deployment. Portable Zudio and directory screenshots are in the browser-artifacts download.
