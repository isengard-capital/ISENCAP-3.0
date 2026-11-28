/* ──────────────────────────────────────────────────────────────────────────
   Investment process — the seven screening stages (identical to the current
   site's file). The section heading, intro and note still come from
   `investmentProcess` in content.js.

   Each step:
     short        label on the stage bar (keep it short)
     kicker       full stage name, above the title
     title        *word* = italic accent
     metric       the count of companies left at this stage
     metricLabel  the small label beside it
     text         the paragraph under it
     hud          chips shown for this stage
     sweep        true = the chips light up one by one
     width        bar length in the simple (stacked) layout

   The star-field animation has one stage per step, in this order.
   ────────────────────────────────────────────────────────────────────────── */

export const processSteps = [
  {
    short: 'Developed',
    kicker: 'Developed markets',
    title: 'Listed in *developed markets*',
    metric: 'c.20,000',
    metricLabel: 'Companies',
    text: 'We start with every company listed in the developed markets.',
    hud: ['Developed markets', 'c.20,000 listed companies'],
    width: '100%',
  },
  {
    short: 'SMIDCap',
    kicker: 'SMIDCap',
    title: 'Small and *mid caps*',
    metric: 'c.15,000',
    metricLabel: 'Companies',
    text: 'Only companies with a market capitalisation below US$15B at the time of investment stay in. The large caps leave the universe.',
    hud: ['Market cap < US$15B', 'Measured at entry'],
    width: '75%',
  },
  {
    short: 'Innovation',
    kicker: 'Disruptive innovation',
    title: 'Tech-enabled, in a *growing industry*',
    metric: '< 750',
    metricLabel: 'Companies',
    text: 'We look for companies that are technology-led or technology-enabled, in industries that are growing.',
    hud: ['Tech or tech-enabled', 'Growing industry'],
    sweep: true,
    width: '42%',
  },
  {
    short: 'Done right',
    kicker: 'Done right',
    title: 'Innovation, *done right*',
    metric: '< 500',
    metricLabel: 'Companies',
    text: 'The business has to be built well: revenue above US$200m, high gross margins, a clean balance sheet and a clear path to free cash flow.',
    hud: ['Revenue > US$200m', 'High gross margin', 'Clean balance sheet', 'Path to FCF'],
    width: '32%',
  },
  {
    short: 'Valuation',
    kicker: 'Attractive valuation',
    title: 'At an *attractive valuation*',
    metric: '< 150',
    metricLabel: 'Companies',
    text: 'Each name has to offer a margin of safety, tested against its peers, comparable companies, a DCF and its platform value.',
    hud: ['Margin of safety', 'Peers & comps', 'DCF', 'Platform value'],
    width: '20%',
  },
  {
    short: 'Catalysts',
    kicker: 'With catalysts',
    title: 'With an identifiable *catalyst*',
    metric: '< 100',
    metricLabel: 'Companies',
    text: 'Every company that remains needs an identifiable catalyst — something that can bring its value to light.',
    hud: ['Identifiable catalyst'],
    width: '14%',
  },
  {
    short: 'Portfolio',
    kicker: 'Portfolio',
    title: 'A concentrated *portfolio*',
    metric: '15–30',
    metricLabel: 'Holdings',
    text: 'The final portfolio is built on conviction and asymmetry, with liquidity and the correlation between positions in view.',
    hud: ['Conviction', 'Asymmetry', 'Liquidity', 'Correlation'],
    width: '8%',
  },
];

export default processSteps;
