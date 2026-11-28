/* ──────────────────────────────────────────────────────────────────────────
   Number formats for the Performance section — the factsheet conventions
   (identical to the current site):

     8.4%      a positive return
     (2.0%)    a negative one, in brackets, as the deck prints it
     +14.3 pp  a difference between two returns, in percentage points
     1.2       a ratio

   Returns arrive as DECIMALS (0.084) and leave as text.
   ────────────────────────────────────────────────────────────────────────── */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** 0.084 → "8.4%", -0.02 → "(2.0%)" */
export function pctBr(v, dp = 1) {
  if (!isNum(v)) return '—';
  const s = `${Math.abs(v * 100).toFixed(dp)}%`;
  return v < 0 && Math.abs(v * 100) >= 0.5 * 10 ** -dp ? `(${s})` : s;
}

/** 0.084 → "+8.4%" — for chart labels and tooltips, where brackets crowd. */
export function pctSigned(v, dp = 1) {
  if (!isNum(v)) return '—';
  const x = v * 100;
  const sign = x > 0.0000001 ? '+' : x < -0.0000001 ? '−' : '';
  return `${sign}${Math.abs(x).toFixed(dp)}%`;
}

/** Plain, for prose: 0.49 → "49%", 2.311 → "231%", 0.286 → "28.6%". */
export function pctProse(v) {
  if (!isNum(v)) return '—';
  const x = Math.abs(v * 100);
  const dp = x >= 100 ? 0 : 1;
  return `${x.toFixed(dp).replace(/\.0$/, '')}%`;
}

/** 0.1425 → "+14.3 pp" */
export function pp(v, dp = 1) {
  if (!isNum(v)) return '—';
  const x = v * 100;
  return `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(dp)} pp`;
}

export const ratio = (v, dp = 1) => (isNum(v) ? v.toFixed(dp) : '—');

/** "2026-04" → "Apr-26" */
export const monthShort = (ym) =>
  /^\d{4}-\d{2}/.test(ym || '') ? `${MONTHS[Number(ym.slice(5, 7)) - 1]}-${ym.slice(2, 4)}` : ym || '';

/** "2026-04" → "April 2026" */
export const monthLong = (ym) =>
  /^\d{4}-\d{2}/.test(ym || '') ? `${MONTHS_LONG[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}` : ym || '';

/** "2026-04-09" → "9 Apr 2026" */
export const dayLong = (iso) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso || '')
    ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
    : iso || '';

/** The whole record as a span: "Apr-26 to Aug-26". */
export const span = (record) =>
  record?.firstMonth && record?.lastMonth ? `${monthShort(record.firstMonth)} to ${monthShort(record.lastMonth)}` : '';

/** Fills {totalReturn} {cagr} {sharpe} … in a panel's callout or note. */
export function fillTemplate(text, panel) {
  if (!text) return '';
  const h = panel?.headline || {};
  const values = {
    totalReturn: pctProse(h.totalReturn),
    cagr: pctProse(h.cagr),
    sharpe: ratio(h.sharpe),
    stdevMonthly: pctProse(h.stdevMonthly),
    maxDrawdown: pctProse(h.maxDrawdown),
    drawdownFrom: monthShort(h.drawdownFrom),
    drawdownTo: monthShort(h.drawdownTo),
    vsSpy: pp(h.vsSpy),
    vsRut: pp(h.vsRut),
  };
  return String(text).replace(/\{(\w+)\}/g, (m, key) => (key in values ? values[key] : m));
}
