/* ──────────────────────────────────────────────────────────────────────────
   ALL WEBSITE COPY AND SETTINGS LIVE IN THIS FILE.
   (The same file as the current site — the alternative design reads it as is.)

   • Edit any text below and the site updates — no component changes needed.
   • Wrap words in *single asterisks* to set them in the italic accent.
   • Wrap words in **double asterisks** to set them in bold.
   • Leave a BLANK LINE inside a body/text string to start a new paragraph.
     Works in hero.lead, philosophy.pillars[].body and risk.*.text.
   ────────────────────────────────────────────────────────────────────────── */

export const site = {
  brand: 'Isengard Capital',
  firm: 'IsenCap Investment Management Inc.',
  fund: 'Isengard SMIDCap Opportunities Fund',
  email: 'contact@isengardcap.com',
  address: [
    '4th Floor, Standard Chartered Tower',
    '19 Bank Street, Cybercity',
    'Ebene 72201',
    'Republic of Mauritius',
  ],
  locations: 'Dubai · Mauritius',
};

/* Entry gate shown before the site. U.S. persons are sent to `usRedirectUrl`. */
export const gate = {
  usRedirectUrl: 'https://finance.yahoo.com/',
  usRedirectLabel: 'Yahoo Finance',
  redirectDelayMs: 3500,
  // 'session' = ask once per browser session · 'local' = remember on this device · 'none' = ask on every visit
  remember: 'session',

  // labels for the step list on the left of the pop-up
  steps: ['Notice & confirmation', 'Residency'],

  // the live market behind the pop-up (desktop): the "drag to explore" notice
  // shown once on a first visit, and the line under the chart on the way in
  dragHint: 'Drag to explore',
  dragHintDetail: 'Hold and drag the chart to look around.',
  dragHintDismiss: 'Got it',
  enteringHint: 'Entering the website',

  notice: {
    // title: 'Welcome to IsenCap Investment Management Inc',
    body:
      'IsenCap Investment Management Inc. manages the Isengard SMIDCap Opportunities Fund, an Expert Fund regulated by the Financial Services Commission (FSC) of Mauritius. The information on this website is intended for professional audiences only.',
    checklistTitle: 'Before you continue, please confirm',
    checklist: ['Your residency jurisdiction', 'Your status as a Relevant Person and acceptance of our legal disclaimer'],
    cta: 'Continue',
  },

  residency: {
    title: 'Select your residency / jurisdiction',
    // body: 'Please read the following carefully and select your residency jurisdiction.',
    options: [
      {
        value: 'non-us',
        label: 'Non-U.S. visitor',
        text:
          'By selecting this option, I hereby confirm that I am **NOT** a resident of the United States of America or a U.S. Person, and that I am not a resident of any jurisdiction whose laws prohibit the solicitation of investment business without registration and/or prohibit the use of any information contained in this website.',
      },
      {
        value: 'us',
        label: 'U.S. resident or U.S. Person',
        text:
          'By selecting this option, I hereby confirm that I **AM** a resident of the United States of America or a U.S. Person, or a resident of a jurisdiction whose laws prohibit the solicitation of investment business without registration and/or prohibit the use of any information contained in this website.',
      },
    ],
    cta: 'Continue',
  },

  restricted: {
    title: 'Not available in your jurisdiction',
    body:
      'The Isengard SMIDCap Opportunities Fund does not solicit and will not accept investments from U.S. persons or U.S. entities, and the information on this website is not directed at them.',
    back: 'I selected this by mistake',
  },

  confirm: {
    title: 'Investor confirmation',
    body:
      'This website is intended solely for Relevant Persons — individuals with professional experience in investment matters. Investment in the Isengard SMIDCap Opportunities Fund is strictly limited to Expert Investors: those making an initial investment of no less than USD 100,000, or qualifying as a sophisticated investor under the Securities Act 2005 of Mauritius.',
    showLegal: 'Read the legal disclaimer',
    hideLegal: 'Hide the legal disclaimer',
    checkbox:
      'I confirm that I am a Relevant Person, I understand that investment in the Fund is limited to Expert Investors, and I have read and accept the Legal Disclaimer.',
    cta: 'Enter website',
  },
};

export const nav = [
  { id: 'about', label: 'About' },
  { id: 'philosophy', label: 'Philosophy' },
  { id: 'process', label: 'Process' },
  { id: 'risk', label: 'Risk' },
  { id: 'fund', label: 'Performance' },
  { id: 'contact', label: 'Contact' },
];

export const hero = {
  eyebrow: 'IsenCap Investment Management Inc.',
  title: ['Focused on the *overlooked.*', 'Disciplined on the *entry.*'],
  lead:
    `We invest in high-quality small and mid-cap companies across developed markets — a segment that often lacks passive flows and institutional sponsorship, creating opportunities to find alpha.

    We are disciplined about the price we pay. Entry valuation is the one variable we control with certainty, so margin of safety comes first.
    `,
  primary: { label: 'Our approach', href: '#philosophy' },
  secondary: { label: 'Get in touch', href: '#contact' },
  card: {
    label: 'Flagship fund',
    year: '2026',
    name: 'Isengard SMIDCap\nOpportunities Fund',
    rows: [
      ['Structure', 'Expert Fund'],
      ['Regulator', 'FSC Mauritius'],
      ['Universe', '< US$15B market cap'],
      ['Focus list', 'c.200+ companies'],
    ],
    link: { label: 'Fund details', href: '#fund' },
  },
};

export const focusAreas = [
  'Small & Mid Caps',
  'Developed Markets',
  'HealthTech',
  'InsurTech',
  'Payments',
  'Crypto',
  'DeFi',
  'SaaS',
  'FinTech',
  'AdTech',
  'Industrials',
  'Consumer Disc',
  'Communication',
  'Consumer Staples',
];

export const about = {
  index: '01',
  eyebrow: 'About us',
  title: 'At IsenCap, we maintain an absolute focus on *the price we pay.*',
  muted:
    'The one thing we can be most confident about in the lifecycle of an investment is the entry valuation.',
  accent: 'Margin of safety, first.',
  // kicker: 'Flagship fund launched',
  // year: '2026',
  heading: 'Who we are',
  paragraphs: [
    'IsenCap Investment Management Inc. is an investment management firm focused on the SMIDCap (small and mid-cap) segment across developed markets. Our flagship vehicle, the Isengard SMIDCap Opportunities Fund, was launched in 2026 and is licensed and regulated as an Expert Fund by the Financial Services Commission (FSC) of Mauritius.',
    'We are a team of experienced investment management professionals, led by CFA charterholders, with a deep passion for fundamental investing and over 30 years of collective experience in global capital markets.',
  ],
  highlight: 'Our team is based in Dubai and Mauritius.',

  /* ── Firm facts ────────────────────────────────────────────────────────
     These two describe the firm and the universe it watches — they are not
     performance, so they sit here rather than with the track record in the
     Performance section (see `stats` below). Remove an entry and the row
     closes up; empty the list and the row disappears altogether. */
  facts: [
    { value: '30+', label: 'Years', note: 'Collective experience in global capital markets' },
    { value: 'c.200+', label: 'Companies', note: 'Focused universe, tracked and evaluated relentlessly' },
  ],

  badges: [
    { icon: 'shield', text: 'Expert Fund · FSC Mauritius' },
    { icon: 'award', text: 'Led by CFA charterholders' },
    { icon: 'pin', text: 'Dubai · Mauritius' },
  ],
};

/* The track record, in the Performance section. PERFORMANCE FIGURES ONLY —
   the team and universe figures now live in `about.facts` above. */
export const stats = {
  items: [
    { value: 49, suffix: '%', label: 'CAGR', note: 'Segregated mandate, CY23–CY25*' },
    { value: 231, suffix: '%', label: 'Total return', note: 'Segregated mandate, CY23–CY25*' },
  ],
  footnote:
    '*Prior to the launch of our flagship fund, the team managed a segregated mandate that delivered a 49% CAGR and a total return of 231% from CY23 to CY25. These figures relate to that mandate and are not the performance of the Isengard SMIDCap Opportunities Fund. Past performance is not indicative of future results.',
};

export const philosophy = {
  index: '02',
  eyebrow: 'Investment strategy',
  title: 'Built on three *pillars.*',
  railLabel: 'Three pillars', // vertical label on the scroll-story progress rail
  roofText: 'Margin of safety', // engraved on the pediment the three pillars hold up
  intro:
    'Our investment universe is built from a rigorous bottom-up research process focused exclusively on the SMIDCap universe (market capitalisation less than $15B at the time of investment). This space often lacks passive flows and institutional sponsorship, thereby creating opportunities to find alpha. Our stringent investment process enables us to narrow a broad opportunity set into a focused universe of c.200+ companies which we track closely and evaluate relentlessly.',
  pillars: [
    {
      icon: 'sparkles',
      plate: 'Innovation', // short label drawn on the plate in the scroll story
      graphic: 'growth',
      title: 'Disruptive Innovation, Done Right',
      lede: 'Management aligned with minority shareholders.',
      body:
        'We invest in high-quality, founder-led technology and technology-enabled businesses operating in growing industries like healthtech, insurtech, payments, crypto, DeFi, etc. Disruption usually comes with heavy cash burn, constant dilution and no visible route to profit. We buy the companies that have moved past that - high gross margins, little or no cash burn, low stock-based compensation, and management aligned with minority shareholders. Many are fallen angels from the 2020-22 IPO class: larger, better businesses at a fraction of their former valuation.',
      tags: ['HealthTech', 'InsurTech', 'Payments', 'Crypto', 'DeFi'],
    },
    {
      icon: 'branch',
      plate: 'Optionality',
      graphic: 'recovery',
      title: 'Free Positive Optionality',
      lede: 'Something has gone wrong — but not everything is lost.',
      body:
        `We like situations where something has gone wrong, but not everything is lost. In many cases, an attractive entry valuation is unlikely to exist without some degree of uncertainty in the investment thesis. We are therefore willing to underwrite businesses facing identifiable challenges, market dislocations, or company-specific issues, provided the core business fundamentals remain intact and the downside risks are identifiable and reflected in the valuation.

These situations can create meaningful valuation compression. We look for changes that can address the underlying issues and unlock meaningful upside over time. The objective is not to avoid all uncertainty, but to ensure that the price we pay adequately compensates us for the issues we are underwriting while retaining substantial upside if the situation improves.`,
      tags: ['Strategic', 'Operational', 'Capital allocation'],
    },
    {
      icon: 'scale',
      plate: 'Asymmetry',
      graphic: 'payoff',
      title: 'High Degree of Asymmetry',
      lede: 'Limited downside, anchored by an attractive entry price.',
      body:
        `We focus on opportunities where downside is limited, while the range of outcomes remains skewed to the upside. The greatest margin of safety comes from the price we pay — the one variable in the lifecycle of an investment that we can control with the greatest certainty.

Being cheap alone does not create asymmetry. We need a price that limits the downside - anchored in net cash, liquidation value or the value of the platform along with more than one route to a re-rating. We test entry value against peers, transaction comparables, a DCF and what it cost to build the business from scratch.
`,
      tags: ['Relative valuation', 'Platform value'],
    },
  ],
};

export const investmentProcess = {
  index: '03',
  eyebrow: 'Investment process',
  title: 'From a broad opportunity set to *a focused universe.*',
  intro:
    'A stringent, research-led process narrows a broad opportunity set into a focused universe of companies that we track closely and evaluate relentlessly.',
  note: 'Bottom-up. Fundamental. Relentless.',
  railLabel: 'Investment process',
  steps: [
    {
      kicker: 'Universe',
      // chips shown over the 3D scene for this step (all taken from the copy on this site)
      hud: ['Developed markets', 'Small & mid caps', 'Market cap < US$15B'],
      metric: '< $15B', // optional big figure shown in the scroll story
      metricLabel: 'Market cap at entry',
      title: 'Developed-market SMIDCaps',
      text: 'Small and mid-cap companies across developed markets, with market capitalisation below US$15B at the time of investment.',
      width: 1,
    },
    {
      kicker: 'Research',
      hud: ['Business quality', 'Capital allocation', 'Cash burn', 'Path to profitability', 'Management alignment'],
      sweep: true, // chips light up one by one as the scan passes through the globe
      title: 'Rigorous bottom-up analysis',
      text: 'Business quality, capital allocation, cash burn, path to profitability and the alignment between management and minority shareholders.',
      width: 0.72,
    },
    {
      kicker: 'Focus list',
      hud: ['c.200+ companies', 'Tracked closely', 'Evaluated quarter-on-quarter'],
      metric: 'QoQ',
      metricLabel: 'Tracked quarter-on-quarter',
      title: 'c.200+ companies',
      text: 'A focused universe that we track closely and evaluate relentlessly, quarter-on-quarter.',
      width: 0.44,
    },
    {
      kicker: 'Portfolio',
      hud: ['≤ 10% per stock at entry', '≤ 20% per subsector', 'Sized to liquidity (ADTV)'],
      metric: '10%',
      metricLabel: 'Max single-stock weight at entry',
      title: 'Asymmetric opportunities',
      text: 'Positions where an attractive entry valuation limits the downside — held within strict diversification and liquidity limits.',
      width: 0.2,
    },
  ],
};

export const risk = {
  index: '04',
  eyebrow: 'Risk management',
  title: 'Discipline, *built in.*',
  intro:
    'Clear limits at entry, liquidity-aware position sizing and Relentless tracking of every investee company.',
  diversification: {
    title: 'Diversification & Correlation Management',
    text:
      `We manage portfolio risk across multiple dimensions — individual names, sectors, subsectors, geographies and underlying risk factors. No individual position will exceed 10% of the portfolio at entry, while sector and subsector limits help prevent excessive concentration in a particular segment of the market.

Diversification extends beyond simply increasing the number of holdings. We actively look for differentiated sources of return and differentiated business drivers. Our endeavor is to minimize the correlation between positions and thus avoid building a portfolio where multiple investments are exposed to the same underlying risk factors.`,
    // Two dials with a number, then one that simply reads "Diversified" on a
    // complete ring. `label` is used on the cards, `short` where space is tight.
    gauges: [
      { value: 10, label: 'Maximum single-stock weight at entry', short: 'Max single-stock weight' },
      { value: 20, label: 'Maximum single-subsector exposure', short: 'Max subsector exposure' },
      {
        text: 'Diversified',
        label: 'Across sectors, geographies & risk factors',
        short: 'Sectors · geographies · factors',
      },
    ],
  },
  liquidity: {
    metric: 'ADTV',
    title: 'Liquidity Management',
    text:
      `We carefully monitor position sizing relative to Average Daily Traded Volume (ADTV) to ensure we can react swiftly to new market developments.
      No position is larger than 10% of average daily volume.
      `,
  },
  diligence: {
    metric: 'QoQ',
    title: 'Continuous due diligence',
    text:
      `Investment theses are not static. We monitor each investee company QoQ and between reporting periods for changes in fundamentals, competitive position, capital allocation, valuation and key operating metrics.

We pay particular attention to divergences between business performance and share-price performance, using these as opportunities to re-assess both the thesis and the appropriate position size.

We reassess position sizes ahead of binary events such as quarterly results.`,
  },

  // desktop scroll story — short labels for the three steps and the text drawn in the scene
  story: {
    railLabel: 'Risk management',
    kickers: ['Diversification', 'Liquidity', 'Diligence'],
    metrics: [
      { value: '10%', label: 'Max single-stock weight at entry' },
      { label: 'Position sizing vs. average daily traded volume' },
      { label: 'Every investee company, every quarter' },
    ],
    tags: [
      ['≤ 10% per stock at entry', '≤ 20% per subsector', 'Sectors · geographies · risk factors'],
      ['Sized to liquidity', 'React swiftly'],
      ['Fundamentals', 'Price-to-performance'],
    ],
    scene: {
      cap: 'MAX 10% PER STOCK',
      sector: 'MAX 20% PER SUBSECTOR',
      liquidity: 'POSITION SIZE vs ADTV',
      quarters: ['Q1', 'Q2', 'Q3', 'Q4'],
    },
  },
};

export const fund = {
  index: '05',
  eyebrow: 'Performance',
  title: 'Isengard SMIDCap *Opportunities Fund*',
  intro:
    'Our flagship vehicle, launched in 2026, is incorporated in the Republic of Mauritius and is licensed and regulated as an Expert Fund by the Financial Services Commission (FSC).',
  badge: 'Expert Fund · FSC Mauritius',
  facts: [
    { label: 'Fund', value: 'Isengard SMIDCap Opportunities Fund' },
    { label: 'Investment manager', value: 'IsenCap Investment Management Inc.' },
    { label: 'Domicile', value: 'Republic of Mauritius' },
    { label: 'Regulator', value: 'Financial Services Commission (FSC), Mauritius' },
    { label: 'Fund category', value: 'Expert Fund' },
    { label: 'Launched', value: 'April 2026' },
    {
      label: 'Investment focus',
      value: 'Small & mid caps across developed markets',
      detail: 'Market capitalisation below US$15B at the time of investment',
    },
    {
      label: 'Eligible investors',
      value: 'Expert Investors',
      detail: 'Minimum initial investment of USD 100,000',
    },
    {
      label: 'Holdings',
      value: '15–30 stocks',
      detail: 'A concentrated portfolio',
    },
    {
      label: 'Instruments',
      value: 'Common equity, LEAPS, warrants and preferreds',
    },
    // Leverage — remove the // on the next five lines if you decide to show it
    // {
    //   label: 'Leverage',
    //   value: 'Up to 25% of NAV',
    //   detail: 'Used opportunistically',
    // },
    { label: 'U.S. persons', value: 'Not accepted' },
  ],
  note:
    'Nothing on this website constitutes an offer to sell or a solicitation of an offer to buy any securities. Any investment decision should be made solely on the basis of the Confidential Private Placement Memorandum (PPM) and other formal offering documents, and only after seeking independent professional advice.',
  cta: { label: 'Request information', href: '#contact' },

  /* The factsheet cell (kept for compatibility with the current site's
     content file; the alternative design keeps factsheets in the portal). */
  factsheet: {
    lockedCta: 'Sign in to view',
    open: 'Open',
    a11yLocked: 'Monthly factsheet — investor access only. Sign in to view.',
    a11yOpen: 'Open the latest monthly factsheet',
    empty: 'No factsheet published yet.',
    previewFailed: 'Preview unavailable — click to open the factsheet.',
    error: 'We could not load the latest factsheet just now.',
    popupBlocked: 'Your browser blocked the new tab. Allow pop-ups for this site, or open it from the investor portal.',
    retry: 'Try again',
  },
};

export const contact = {
  index: '06',
  eyebrow: 'Contact',
  title: 'Get in *touch*',
  intro:
    'Thank you for your interest in IsenCap Investment Management Inc. We would be happy to respond to any questions or suggestions that you may have.',
  officeTitle: 'Registered office',
  teamTitle: 'Where we work',
  teamText: 'Our team is based in Dubai and Mauritius.',
  teamDetail: 'Both on GMT+4',

  // Investor login card
  login: {
    cta: 'Investor login', // header button + mobile menu
    eyebrow: 'Private access',
    title: 'Investor Login',
    subtitle:
      'For investors in the Isengard SMIDCap Opportunities Fund. Sign in with your login credentials to view and download your monthly factsheet.',
    email: 'Email address',
    emailPlaceholder: 'name@company.com',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    capsLock: 'Caps Lock is on',
    submit: 'Sign in',
    submitting: 'Signing in…',
    errors: {
      emailRequired: 'Enter your email address.',
      emailInvalid: 'Enter a valid email address, e.g. name@company.com.',
      passwordRequired: 'Enter your password.',
      generic: 'We couldn’t sign you in. Please check your details and try again.',
    },
    // shown until the backend is connected
    unavailable: 'Online factsheet access is being set up and will be available soon. In the meantime, please contact us by email for your latest factsheet.',
    success: 'Signed in successfully.',
    restricted: 'Access is restricted to registered investors of the Fund.',
    help: 'Trouble signing in? Email',

    // the link under the sign-in button
    forgot: 'Forgot your password?',

    /* ── Forgotten password ──────────────────────────────────────────────
       The three-step card that replaces the sign-in form
       (components/ResetPassword.jsx): email → code → new password.

       `codeBody` puts the address in with {email}, and `resendIn` counts
       down with {s}. Leave those markers in place.

       A NOTE ON `sent`: the API answers the same way whether or not the
       address belongs to an account, so that nobody can use this form to
       find out who our investors are. This sentence has to be true either
       way — do not reword it to promise that an email is on its way. */
    reset: {
      eyebrow: 'Account recovery',
      title: 'Reset your password',
      stepsLabel: 'Password reset progress',
      steps: ['Email', 'Code', 'New password'],

      // step 1
      emailBody:
        'Enter the email address on your investor account and we will send a six-digit verification code to it.',
      sendCta: 'Send verification code',
      sending: 'Sending…',
      sent: 'If that address belongs to an investor account, a code is on its way. It expires in 10 minutes.',

      // step 2
      codeBody: 'Enter the six-digit code sent to {email}. It expires in 10 minutes.',
      codeLabel: 'Verification code',
      codePlaceholder: '000000',
      verifyCta: 'Verify code',
      checking: 'Checking…',
      resendCta: 'Send a new code',
      resendIn: 'You can request another code in {s}s',
      spamHint: 'Not arrived? Check your spam folder.',

      // step 3
      passwordBody: 'Choose a new password for your account. You will use it the next time you sign in.',
      passwordLabel: 'New password',
      passwordPlaceholder: 'Enter a new password',
      passwordRule: 'Between 6 and 10 characters, with no spaces.',
      confirmLabel: 'Confirm new password',
      confirmPlaceholder: 'Enter it once more',
      saveCta: 'Save new password',
      saving: 'Saving…',

      // finished
      doneTitle: 'Password changed',
      doneBody: 'Your password has been changed. You can sign in with it now.',
      doneCta: 'Back to sign in',
      doneNotice: 'Your password has been changed. Sign in with your new password.',

      back: 'Back to sign in',

      errors: {
        emailRequired: 'Enter your email address.',
        emailInvalid: 'Enter a valid email address, e.g. name@company.com.',
        codeLength: 'Enter the six-digit code from your email.',
        passwordRequired: 'Choose a new password.',
        passwordRule: 'Your password must be between 6 and 10 characters.',
        passwordSpaces: 'Your password cannot contain spaces.',
        mismatch: 'The two passwords do not match.',
        generic: 'Something went wrong. Please try again.',
      },
    },
  },
};

export const disclaimer = {
  eyebrow: 'Important information',
  title: 'Legal *disclaimer*',
  // true = show the first paragraph and fold the rest behind a toggle; false = show everything
  collapsed: true,
  showMore: 'Read the full disclaimer',
  showLess: 'Show less',
  paragraphs: [
    'This website and the information contained herein are provided for informational purposes only and are intended solely for Relevant Persons — individuals with professional experience in investment matters — or those to whom it may otherwise be lawfully communicated. Specifically, investment in the Isengard SMIDCap Opportunities Fund is strictly limited to Expert Investors, defined as those making an initial investment of no less than USD 100,000 or qualifying as a sophisticated investor under the Securities Act 2005 of Mauritius.',
    'Nothing on this website constitutes, or shall be construed as, an offer to sell or a solicitation of an offer to buy any securities, nor does it constitute investment, legal, tax, or accounting advice. Any investment decision should be made solely on the basis of the Confidential Private Placement Memorandum (PPM) and other formal offering documents, and only after seeking independent professional advice.',
    'The Fund is incorporated in the Republic of Mauritius and is regulated by the Financial Services Commission (FSC) as an Expert Fund. The Fund does not solicit and will not accept investments from U.S. persons.',
    'Investment in the Fund involves significant risk. The value of investments and the income derived from them may fluctuate, and investors may not recover the full amount invested. Past performance is not indicative of future results. There can be no assurance that the Fund’s investment objective will be achieved.',
    'This website may contain “forward-looking statements” (indicated by words such as “believe,” “expect,” “anticipate,” or “future”). These are based on current assumptions and involve known and unknown risks; actual results may differ materially from those expressed or implied. The Company undertakes no obligation to update these statements. The contents of this website and related documents are confidential and proprietary to IsenCap Investment Management Inc and may not be reproduced, redistributed, or disclosed in whole or in part without prior written consent.',
  ],
};

export const footer = {
  blurb:
    'An investment management firm focused on the SMIDCap (small and mid-cap) segment across developed markets.',
  regulatory: [
    {
      title: 'Isengard SMIDCap Opportunities Fund',
      text: 'Incorporated in the Republic of Mauritius. Licensed and regulated as an Expert Fund by the Financial Services Commission (FSC), Mauritius.',
    },
    {
      title: 'Investor eligibility',
      text: 'Strictly limited to Expert Investors — an initial investment of no less than USD 100,000, or qualifying as a sophisticated investor under the Securities Act 2005 of Mauritius.',
    },
    {
      title: 'U.S. persons',
      text: 'The Fund does not solicit and will not accept investments from U.S. persons.',
    },
  ],
};
