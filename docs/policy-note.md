# Policy note: a sponsor-funded first investment for every Indian child

*Draft for discussion. Independent project; not affiliated with any government body. Facts checked 9 December 2026. Confirm against the linked sources.*

## The opportunity

In 2026 the United States launched "530A" accounts for children. The Treasury creates an account for each eligible child, children born 2025–2028 receive a $1,000 federal seed, and private donors can add money directly. Michael and Susan Dell committed $6.25 billion to give $250 to each of 25 million children born 2016–2024, targeted by ZIP-code income. Contributions from governments and charities do not count toward the family's annual limit. ([Invest America](https://investamerica.org/), [White House](https://www.whitehouse.gov/articles/2025/12/landmark-dell-gift-supercharges-trump-accounts-for-americas-kids), [CBS News](https://www.cbsnews.com/news/trump-accounts-kids-explained))

India already has a comparable vehicle: **NPS Vatsalya**, launched 18 September 2024 and governed by PFRDA guidelines of 7 January 2026. Any minor who is an Indian citizen can join; the minimum is ₹250 to open and ₹250 a year; up to 75% can be invested in equity. ([PFRDA](https://pfrda.org.in/web/pfrda/schemes/national-pension-system/nps-vatsalya), [NPS Trust FAQs](https://npstrust.org.in/sites/default/files/inline-files/FAQs_NPS_Vatsalya_updated_16_06_2026.pdf))

Uptake is low: about 4.9 lakh enrolments and ₹403 crore in assets after two years ([Business Today, citing PFRDA](https://www.businesstoday.in/personal-finance/story/nps-vatsalya-completes-two-years-4-9-lakh-accounts-opened-aum-reaches-rs403-crore-556617-2026-09-19)). The vehicle exists. What's missing is a way for others to fund it and for families to find it.

## What would need to change

1. **Sponsor contributions.** Allow employers, CSR and philanthropic money to be credited to a child's NPS Vatsalya account, recorded separately from the guardian's own contributions. *Open question to verify: what the current guidelines allow for third-party contributions, and whether such contributions would qualify as CSR spend under Schedule VII of the Companies Act.*
2. **Accounts before anyone asks.** Create dormant accounts from an authoritative registry, such as Civil Registration System birth records or APAAR, so a gift can land before a guardian acts. Guardians claim later.
3. **Bulk cohort credits.** Let a sponsor fund a whole cohort (district × birth year) in one instruction to the CRA, with a confirmation file the sponsor can reconcile against.
4. **A public seed (optional).** A small government seed per newborn gives every account a starting balance, which is what makes claiming worth a family's time.
5. **Transparency by default.** Publish pledged, disbursed and unclaimed amounts by district. Unclaimed money then becomes a clear target for outreach by states, schools and anganwadis.

## Risks and trade-offs

* **Lock-in versus need.** Pension-style lock-in protects the money but may not match what poorer families need. NPS Vatsalya's partial withdrawal for education and medical needs is a partial answer.
* **Unclaimed balances.** Auto-created accounts will accumulate unclaimed money. That is a feature only if there is a credible claim and outreach process.
* **Targeting data.** District-level targeting is coarse. Finer targeting needs better data, which raises privacy questions.
* **Political framing.** The US program is closely associated with its sponsoring administration. An Indian version should be framed as non-partisan financial inclusion.

## The sandbox

[The live sandbox](https://raghavendrapara.github.io/invest-india/) shows these flows working end to end with synthetic data: sponsor targeting and pricing, cohort disbursement through an idempotent double-entry ledger, reconciliation against a mock CRA, guardian claim, and a transparency dashboard. Design details are in [architecture.md](architecture.md).
