import { contact, fund, investmentProcess, nav, philosophy } from './content';

/* ──────────────────────────────────────────────────────────────────────────
   Menu order, tab names and section numbers that differ from content.js:
     · "Process" comes before "Philosophy", which is now called "Strategy"
     · "The Fund" and "Performance" are two sections, each with its own tab

   Identical to the current site's file.
   ────────────────────────────────────────────────────────────────────────── */

/* "05" → "06". Anything that is not a plain number is left as it is. */
export function nextIndex(index) {
  const s = String(index ?? '');
  if (!/^\d+$/.test(s)) return index;
  return String(Number(s) + 1).padStart(s.length, '0');
}

const STRATEGY_LABEL = 'Strategy';

function processFirst(items) {
  const list = [...items];
  const p = list.findIndex((item) => item.id === 'philosophy');
  const q = list.findIndex((item) => item.id === 'process');
  if (p >= 0 && q > p) list.splice(p, 0, ...list.splice(q, 1));
  return list;
}

export const siteNav = processFirst(nav).flatMap((item) => {
  if (item.id === 'philosophy') return [{ ...item, label: STRATEGY_LABEL }];
  if (item.id === 'fund') {
    return [
      { ...item, label: 'The Fund' },
      { id: 'performance', label: 'Performance' },
    ];
  }
  return [item];
});

/* Process now comes first, so the two sections swap numbers — the page still
   counts up in order. */
export const processSection = {
  ...investmentProcess,
  index: philosophy.index,
};

export const strategySection = {
  ...philosophy,
  index: investmentProcess.index,
  eyebrow: STRATEGY_LABEL,
};

/* The Fund section — the same copy as before, under its own name. */
export const fundSection = {
  ...fund,
  eyebrow: 'The Fund',
};

/* The Performance section — the track record and the latest factsheet. */
export const performance = {
  index: nextIndex(fund.index),
  eyebrow: 'Performance',
  title: 'Track *record*',
  intro:
    'Before the fund launched, our team ran a segregated mandate. Its figures are below, alongside the latest monthly factsheet for investors.',
};

/* Contact comes after one more section now, so its number moves up by one. */
export const contactIndex = nextIndex(contact.index);
