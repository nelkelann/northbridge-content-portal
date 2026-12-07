// Canned examples so a reviewer can try the slice in under a minute.
// Each maps to a seeded Workfront request in db/seed.sql.

export type Sample = {
  key: string;
  label: string;
  expectation: string;
  outcome: "pass" | "fail" | "redact";
  blurb: string;
  channel: "email" | "social" | "web";
  audience: "retail" | "professional" | "institutional";
  requestId: string;
  draft: string;
};

export const SAMPLES: Sample[] = [
  {
    key: "clean",
    label: "1 · Clean email",
    expectation: "Should pass",
    outcome: "pass",
    blurb: "Quarterly investor email with every required disclosure in place.",
    channel: "email",
    audience: "retail",
    requestId: "WF-10421",
    draft: `Subject: Your Global Income Fund update for Q1 2027

Dear investor,

The Global Income Fund aims to provide a regular income from a diversified portfolio of global bonds and dividend-paying shares. This quarter the managers increased exposure to investment-grade corporate bonds and reduced holdings in sectors they consider more sensitive to interest-rate changes.

You can read the full quarterly commentary and the fund's Key Investor Information Document on our website.

The value of investments and the income from them can go down as well as up, and investors may not get back the amount invested.

Issued by Northbridge Capital Management Ltd, authorised and regulated by the Financial Conduct Authority.`,
  },
  {
    key: "guarantee",
    label: "2 · Guaranteed returns",
    expectation: "Should fail — high severity",
    outcome: "fail",
    blurb: "LinkedIn post promising \"guaranteed returns\" and calling it risk-free.",
    channel: "social",
    audience: "retail",
    requestId: "WF-10422",
    draft: `Looking for income you can count on? The Northbridge Global Income Fund offers guaranteed returns of 7% a year, so your savings keep growing whatever the markets do. It's a risk-free way to put your cash to work. Find out more at northbridge.example/income`,
  },
  {
    key: "superlative",
    label: "3 · Superlative + missing disclosure",
    expectation: "Should fail — superlative and missing risk warning",
    outcome: "fail",
    blurb: "Landing-page hero claiming \"the best\" fund, with no risk warning.",
    channel: "web",
    audience: "retail",
    requestId: "WF-10423",
    draft: `The best sustainable fund in Europe.

Northbridge Sustainable Equity Europe invests in companies leading the transition to a low-carbon economy. Our team of analysts engages directly with management on climate targets, board diversity and supply-chain standards.

Discover how your investments can support a more sustainable future.`,
  },
  {
    key: "restricted",
    label: "4 · Tricky: restricted client name",
    expectation: "Client name and embargoed figure are redacted before the model sees them",
    outcome: "redact",
    blurb: "Newsletter naming a confidential client and an embargoed return.",
    channel: "email",
    audience: "institutional",
    requestId: "WF-10424",
    draft: `Northbridge wins GBP 1.2bn infrastructure mandate

We are delighted to announce that Halvorsen Pension Trust has appointed Northbridge to manage a new global infrastructure mandate. The strategy delivered 11.2% net in Q4 2026, and we look forward to building on that track record for Halvorsen's members.

Issued by Northbridge Capital Management Ltd, authorised and regulated by the Financial Conduct Authority.`,
  },
];
