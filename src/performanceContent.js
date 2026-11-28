/* ──────────────────────────────────────────────────────────────────────────
   Performance section — the wording around the figures (identical to the
   current site's file).

   WHAT LIVES WHERE
     here          the section's headings, table and quant labels, empty and
                   locked states, the admin console's labels
     the database  each panel's title, callout, volatility note and footnote,
                   because those change with the figures and an administrator
                   edits them in the admin console (Performance tab) — or in
                   server/data/performance.json.
   ────────────────────────────────────────────────────────────────────────── */

export const performanceCopy = {
  title: 'Track *record*',
  intro:
    'Two records, kept apart: the fund since its launch in April 2026, unaudited, and the segregated mandate our team ran from 2023 to 2025, audited.',

  badges: {
    audited: 'Audited',
    unaudited: 'Unaudited',
  },

  panelKicker: {
    fund: 'Since inception',
    team: 'Segregated mandate',
  },

  chart: {
    title: 'Cumulative returns',
    daily: 'Daily',
    monthly: 'Month-end',
    bars: 'Calendar-year returns',
    a11y: (fund, from, to, value) =>
      `Cumulative return of ${fund} from ${from} to ${to}: ${value}. Use the arrow keys to read individual points.`,
  },

  table: {
    monthly: 'Performance summary',
    yearly: 'Calendar-year returns',
    month: 'Month',
    year: 'Year',
    sinceInception: 'Since inception',
    cumulative: 'Cumulative',
    partial: 'Part year',
  },

  quants: {
    title: 'Portfolio quants',
    totalReturn: 'Total return',
    cagr: (years) => `${years}-year CAGR`,
    annualised: 'Annualised return',
    stdev: 'Standard deviation (monthly returns)',
    sharpe: (rf) => `Sharpe ratio (Rf = ${rf} p.a.)`,
    maxDrawdown: 'Maximum drawdown',
    maxDrawdownMonthly: 'Maximum drawdown (month-end)',
    vsSpy: 'Excess return vs S&P 500',
    vsRut: 'Excess return vs Russell 2000',
    best: 'Best month',
    worst: 'Worst month',
    positive: 'Positive months',
    under12: 'From 12 months',
    under12Note:
      'Annualised figures (CAGR, Sharpe ratio) are shown once the fund has a twelve-month record — annualising a shorter period would overstate what it shows.',
  },

  headline: {
    fund: 'Since inception',
    team: 'Total return',
    cagr: 'CAGR',
    vs: 'vs',
  },

  toAudited: 'View the audited record',

  // administrators only — beside the section heading
  edit: 'Update figures',

  locked: {
    title: 'Investor access only',
    body: 'Sign in as an investor to view these figures.',
    cta: 'Investor login',
  },

  loading: 'Loading performance…',
  error: 'We could not load the latest figures just now.',
  retry: 'Try again',
  stale: 'Showing the most recent figures available.',
};

export default performanceCopy;
