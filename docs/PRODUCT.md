# Product direction

## The smallest useful experience

Open → amount → merchant → ranked cards and a short reason.

No signup wall. Optional "Only my cards" lets a user tick their wallet once. Account login is offered only for cross-device sync. Avoid asking first-time users to enter statements, income, limits, spending history or every rewards balance.

A first result should show the assumed payment route and cap availability. Ask one extra question only when it materially changes the ranking, such as Amazon Prime or online versus UPI. Future versions should show a conditional alternative when the answer is unknown, instead of always requiring another field.

## Is there a market?

There is an existing product category:
- CardPointers provides best-card and offer features: https://cardpointers.com/pro/
- MaxRewards includes best-card recommendations and deal tracking: https://feedback.maxrewards.com/changelog/maxrewards-28-general-release
- PaySmarter describes choosing cards from an existing wallet: https://paysmarter.in/

These are evidence of competing products, not proof that Card Compass will acquire users or earn revenue. No customer interviews, traffic analysis or willingness-to-pay study has been performed for this project.

My assessment: a fast, trustworthy tool can be useful to people with multiple reward cards. People with one card, small reward differences or no interest in optimization may seldom return. The challenge is earning trust and fitting into the moment before payment.

## Differentiation worth testing

- Two required inputs and a quick explanation in rupees.
- Correct exclusions, caps and payment-route handling.
- Visible issuer source and last verification date.
- A useful India-first merchant catalog, including fuel and UPI.
- Clear separation of cash, restricted rewards, surcharges and fees.
- Useful missing-data behavior rather than guessing.
- Optional wallet setup that takes less than a minute.

Do not promise all cards worldwide or guaranteed savings. A headline reward percentage is not a reliable recommendation.

## Proposed validation experiment

These are proposed targets, not observed results or industry benchmarks.

Recruit 20–30 people who own at least three cards. Ask them to use a pilot before real purchases for four weeks. With consent, measure:
1. Time to the first understandable recommendation.
2. Percentage of searches with a supported result.
3. How often recommendations differ from users' default card.
4. Verified benefits received versus estimated benefits.
5. Repeat use without reminders.
6. Whether a small group would pay for cap tracking or offer alerts.

Suggested decision gates: most participants understand results unaided; no material calculation defects in reviewed purchases; at least half voluntarily return in the last two weeks. If people do not return, investigate checkout friction and merchant coverage before adding countries.

## Phased rollout

1. **Pilot**: verified rules for 20–30 widely held Indian cards, key merchants, reliable wallet selection.
2. **Trust**: cap-period handling, card version history, reviews of changed terms, user-reported discrepancies.
3. **Retention**: optional savings history, relevant alerts, installable app and consent-based analytics.
4. **Market validation**: validate each added country with distinct issuer, currency and data-review ownership; validate the process there.
5. **Broader coverage**: expand only with repeatable data rights, verification and support.

The current repository implements a starter experience and an optional account integration. It does not implement all pilot coverage, live ingestion, spending sync or exhaustive global recommendations.

## Possible business models

Keep basic comparisons free. Test paid cap tracking, verified personalized offers or savings history only after repeat usage exists. Affiliate applications are another option, but sponsored compensation must never affect the reward ranking. Clearly separate sponsored placements and card acquisition links.

There is no revenue forecast in this package; conversion, retention, service costs and acquisition costs are unknown.

## Product ambition

The goal is a trusted international card assistant. No number-one market position is claimed. Priorities are verified recommendation accuracy, useful merchant coverage, repeat use, response time and fast resolution of reported errors. The feedback form provides a path for missing-card and incorrect-rule reports.

Current breadth: 69 directory entries, 23 reward-supported products and five countries. Directory size is not a substitute for calculation coverage.

Version 0.5: all listed cards can be selected; missing routes are identified separately. Coral Visa/RuPay and Axis Neo have selected retail calculations. Their point-to-rupee values use explicit illustrative assumptions (INR 0.25 and INR 0.20 respectively), not issuer-guaranteed cashback. Full catalog coverage remains unfinished.

Version 0.6 restores all listed card and merchant selections. Source-check reports do not automatically approve new calculations. The existing feedback service is retained by owner preference; self-hosted SMTP is optional and not configured.
