// Every factual claim shown on the site lives here with a source and a check date.
// The planned "content freshness" agent reads this file, re-checks each source,
// and opens a pull request when something changed or a fact is older than 90 days.

export const SCHEMES = [
  {
    id: "nps-vatsalya",
    name: "NPS Vatsalya",
    regulator: "PFRDA",
    who: "Any minor who is an Indian citizen (NRI and OCI minors can also enrol)",
    minimum: "₹250 to open and ₹250 per year (guidelines of 7 Jan 2026)",
    maximum: "No upper limit",
    investment: "Market-linked under the NPS framework; up to 75% equity",
    access: "Partial withdrawal of up to 25% of own contributions for education, medical treatment or specified disability",
    at18: "Continue until 21, move to NPS Tier-I, or exit, subject to rules",
    sponsorFunding: "Rules are written around parents and guardians contributing. Whether sponsors, employers or CSR can fund children's accounts at scale is the open policy question.",
    sources: [
      { title: "PFRDA: About NPS Vatsalya", url: "https://pfrda.org.in/web/pfrda/schemes/national-pension-system/nps-vatsalya" },
      { title: "NPS Trust FAQs (updated 16 Jun 2026)", url: "https://npstrust.org.in/sites/default/files/inline-files/FAQs_NPS_Vatsalya_updated_16_06_2026.pdf" },
    ],
    verified: "2026-12-09",
  },
  {
    id: "ssy",
    name: "Sukanya Samriddhi Yojana",
    regulator: "Ministry of Finance (small savings)",
    who: "A girl child under 10, account opened by parent or guardian",
    minimum: "₹250 per year",
    maximum: "₹1.5 lakh per year",
    investment: "Fixed rate notified by the government each quarter (not market-linked)",
    access: "Deposits for 15 years; matures 21 years after opening; partial withdrawal for education after 18",
    at18: "Partial withdrawal for higher education; account runs to maturity",
    sponsorFunding: "Deposits by parent or guardian; no sponsor-funding mechanism.",
    sources: [{ title: "National Savings Institute", url: "https://www.nsiindia.gov.in/" }],
    verified: "2026-12-09",
  },
  {
    id: "ppf-minor",
    name: "PPF (minor's account)",
    regulator: "Ministry of Finance (small savings)",
    who: "A minor, account operated by parent or guardian",
    minimum: "₹500 per year",
    maximum: "₹1.5 lakh per year, combined with the guardian's own PPF",
    investment: "Fixed rate notified by the government each quarter",
    access: "15-year tenure; limited partial withdrawals after the 5th year",
    at18: "Minor becomes the account holder",
    sponsorFunding: "No sponsor-funding mechanism.",
    sources: [{ title: "National Savings Institute", url: "https://www.nsiindia.gov.in/" }],
    verified: "2026-12-09",
  },
];

export const NPS_VATSALYA_UPTAKE = {
  text: "About two years after launch: 4.9 lakh enrolments and ₹403 crore assets under management.",
  source: { title: "Business Today, 19 Sep 2026 (citing PFRDA)", url: "https://www.businesstoday.in/personal-finance/story/nps-vatsalya-completes-two-years-4-9-lakh-accounts-opened-aum-reaches-rs403-crore-556617-2026-09-19" },
  verified: "2026-12-09",
};

export const US_MODEL = {
  points: [
    "The US Treasury creates a “530A” account for each eligible child; parents activate it.",
    "Children born 2025–2028 get a $1,000 federal seed.",
    "Michael and Susan Dell committed $6.25 billion: $250 each for 25 million children born 2016–2024, targeted by ZIP-code median income.",
    "Contributions from governments and charities don't count toward the $5,000 annual family limit; fund fees are capped at 0.1%.",
    "Invest America, a nonprofit, explains the program and convenes donors. It does not hold the money.",
  ],
  sources: [
    { title: "Invest America", url: "https://investamerica.org/" },
    { title: "White House: Dell gift for Trump Accounts", url: "https://www.whitehouse.gov/articles/2025/12/landmark-dell-gift-supercharges-trump-accounts-for-americas-kids" },
    { title: "CBS News explainer", url: "https://www.cbsnews.com/news/trump-accounts-kids-explained" },
  ],
  verified: "2026-12-09",
};

export const POLICY_PROPOSALS = [
  { title: "Let sponsors fund children's accounts", body: "Allow employers, CSR and philanthropy to contribute to children's NPS Vatsalya accounts, kept separate from the guardian's own contributions." },
  { title: "Create accounts before anyone asks", body: "Open a dormant account automatically from a birth record (Civil Registration System) or APAAR student ID, so gifts can land even before a guardian claims it." },
  { title: "Bulk cohort credits", body: "Let a sponsor fund a whole cohort (district × birth year) in one instruction to the central record-keeping agency, instead of one transfer per child." },
  { title: "A public seed for newborns", body: "A small government seed per newborn gives every account a balance from day one, which is what makes claiming worthwhile." },
  { title: "Public transparency", body: "Publish pledged, disbursed and unclaimed amounts by district so unclaimed money becomes a visible target for outreach." },
];
