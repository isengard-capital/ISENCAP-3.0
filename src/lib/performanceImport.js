/* ──────────────────────────────────────────────────────────────────────────
   Statement import — turns a CSV, or a table pasted from Excel, into a
   performance series the admin console can preview and save (identical to
   the current site).

     daily     9-Apr-26 | 1,000.00 | 512.40 | 2,110.2      price / NAV levels
               2026-04-09 | 0.0% | 0.0% | 0.0%              cumulative returns
     monthly   Apr-26 | 8.4% | 6.3% | 6.8%                  monthly returns
     yearly    2023 | 13% | 24% | 15%                       calendar-year returns

   It GUESSES — which column is the fund, whether 8.4 means 8.4% or 840%,
   whether a column is a price level or a return — and every guess comes back
   in `detected`, so the console can show it and let a person override it.
   ────────────────────────────────────────────────────────────────────────── */

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n) => String(n).padStart(2, '0');
const year4 = (y) => {
  const n = Number(y);
  return y.length <= 2 ? 2000 + n : n;
};
const validDay = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};
const monthOf = (s) => MONTHS[String(s).slice(0, 4).toLowerCase()] || MONTHS[String(s).slice(0, 3).toLowerCase()];

/* ── Tables ───────────────────────────────────────────────────────────── */

function detectDelimiter(line) {
  const counts = ['\t', ',', ';', '|'].map((d) => [d, line.split(d).length - 1]);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

/** Quote-aware CSV / TSV → array of string arrays. */
export function parseTable(text) {
  const src = String(text || '').replace(/^﻿/, '');
  const first = src.split(/\r?\n/).find((l) => l.trim()) || '';
  const D = detectDelimiter(first);
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === D) {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      field = '';
      if (row.some((x) => x.trim())) rows.push(row.map((x) => x.trim()));
      row = [];
    } else if (c !== '\r') field += c;
  }
  row.push(field);
  if (row.some((x) => x.trim())) rows.push(row.map((x) => x.trim()));
  return rows;
}

/* ── Dates ────────────────────────────────────────────────────────────── */

/** → { kind: 'day'|'month'|'year', key, ambiguous? } or null */
export function parseDate(raw) {
  const s = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!s) return null;
  let m;

  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/.exec(s))) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    return validDay(y, mo, d) ? { kind: 'day', key: `${y}-${pad(mo)}-${pad(d)}` } : null;
  }
  if ((m = /^(\d{4})[-/.](\d{1,2})$/.exec(s))) {
    const mo = Number(m[2]);
    return mo >= 1 && mo <= 12 ? { kind: 'month', key: `${m[1]}-${pad(mo)}` } : null;
  }
  if ((m = /^(?:CY|FY)?\s?'?(\d{4}|\d{2})$/i.exec(s)) && (/^(CY|FY)/i.test(s) || m[1].length === 4)) {
    const y = year4(m[1]);
    if (y >= 1980 && y <= 2100) return { kind: 'year', key: String(y) };
  }
  // Excel serial day number, as a paste from a date-formatted cell can give
  if ((m = /^(\d{5})(?:\.\d+)?$/.exec(s))) {
    const n = Number(m[1]);
    if (n > 29000 && n < 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
      return { kind: 'day', key: d.toISOString().slice(0, 10) };
    }
  }
  // 9-Apr-26 · 09 Apr 2026 · 9/Apr/2026
  if ((m = /^(\d{1,2})[-\s/.]([A-Za-z]{3,9})[-\s/.,]*('?\d{2}|\d{4})$/.exec(s))) {
    const mo = monthOf(m[2]);
    const y = year4(m[3].replace("'", ''));
    const d = Number(m[1]);
    return mo && validDay(y, mo, d) ? { kind: 'day', key: `${y}-${pad(mo)}-${pad(d)}` } : null;
  }
  // Apr 9, 2026
  if ((m = /^([A-Za-z]{3,9})\.? (\d{1,2}),? (\d{4})$/.exec(s))) {
    const mo = monthOf(m[1]);
    const y = Number(m[3]);
    const d = Number(m[2]);
    return mo && validDay(y, mo, d) ? { kind: 'day', key: `${y}-${pad(mo)}-${pad(d)}` } : null;
  }
  // Apr-26 · April 2026 · Apr'26
  if ((m = /^([A-Za-z]{3,9})\.?[-\s/']*('?\d{2}|\d{4})$/.exec(s))) {
    const mo = monthOf(m[1]);
    return mo ? { kind: 'month', key: `${year4(m[2].replace("'", ''))}-${pad(mo)}` } : null;
  }
  // 09/04/2026 — day first unless that is impossible. Ambiguous rows are counted and reported.
  if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s))) {
    let a = Number(m[1]);
    let b = Number(m[2]);
    const y = year4(m[3]);
    let ambiguous = false;
    if (a > 12 && b <= 12) {
      /* dd/mm */
    } else if (b > 12 && a <= 12) {
      [a, b] = [b, a]; // mm/dd
    } else ambiguous = a !== b;
    return validDay(y, b, a) ? { kind: 'day', key: `${y}-${pad(b)}-${pad(a)}`, ambiguous } : null;
  }
  return null;
}

/* ── Numbers ──────────────────────────────────────────────────────────── */

/** → { value, pct } or null. "(2.0%)" → { value: -2, pct: true } */
export function parseNumber(raw) {
  let s = String(raw ?? '').trim();
  if (!s || /^[-–—]+$/.test(s) || /^n\/?a$/i.test(s)) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[−–]/g, '-').replace(/[$€£\s]/g, '');
  const pct = s.includes('%');
  s = s.replace(/%/g, '');
  // "1.234,5" / "1.234.567" (European) → "1234.5"; "1,234.5" → "1234.5".
  if (/^-?[1-9]\d{0,2}((\.\d{3})+,\d+|(\.\d{3}){2,})$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return { value: neg ? -Math.abs(n) : n, pct };
}

/* ── Columns ──────────────────────────────────────────────────────────── */

const GUESS = {
  f: /isengard|isof|\bfund\b|portfolio|\bnav\b|strategy|mandate|isencap|\bport\b/i,
  s: /spy|s&p|s\s?&\s?p|sp\s?500|spx|\^gspc/i,
  r: /rut|russell|iwm|r2k|\^rut/i,
};

/** Read a table — see buildSeries() for the next step. */
export function readStatement(text) {
  const table = parseTable(text);
  if (!table.length) return { ok: false, error: 'Nothing to read — the file or the paste is empty.' };

  // The header is the first row whose first cell is not a date.
  let start = 0;
  let header = null;
  while (start < Math.min(table.length, 6) && !parseDate(table[start][0])) {
    header = table[start];
    start += 1;
  }
  const body = table.slice(start);
  if (!body.length) return { ok: false, error: 'No rows start with a date. The first column must be the date (or month, or year).' };

  const width = Math.max(...body.map((r) => r.length));
  const columns = Array.from({ length: width }, (_, i) => ({
    index: i,
    name: (header && header[i]) || (i === 0 ? 'Date' : `Column ${i + 1}`),
  }));

  // Granularity by majority vote over the first column.
  const kinds = { day: 0, month: 0, year: 0 };
  let ambiguous = 0;
  const parsed = [];
  let skipped = 0;
  for (const r of body) {
    const d = parseDate(r[0]);
    if (!d) {
      skipped += 1;
      continue;
    }
    kinds[d.kind] += 1;
    if (d.ambiguous) ambiguous += 1;
    parsed.push({ date: d, cells: r });
  }
  const granularity = Object.entries(kinds).sort((a, b) => b[1] - a[1])[0][0];
  const rowsRaw = parsed.filter((p) => p.date.kind === granularity);
  skipped += parsed.length - rowsRaw.length;
  if (!rowsRaw.length) return { ok: false, error: 'No dated rows could be read.' };

  // Which column is which.
  const used = new Set([0]);
  const mapping = {};
  ['f', 's', 'r'].forEach((k) => {
    const hit = columns.find((c) => !used.has(c.index) && header && GUESS[k].test(c.name));
    if (hit) {
      mapping[k] = hit.index;
      used.add(hit.index);
    }
  });
  ['f', 's', 'r'].forEach((k) => {
    if (mapping[k] != null) return;
    const next = columns.find((c) => !used.has(c.index) && rowsRaw.some((p) => parseNumber(p.cells[c.index])));
    if (next) {
      mapping[k] = next.index;
      used.add(next.index);
    } else mapping[k] = -1;
  });

  // What the numbers are.
  const sample = rowsRaw
    .map((p) => parseNumber(p.cells[mapping.f]))
    .filter(Boolean);
  const anyPct =
    sample.some((n) => n.pct) || (header && header.some((h) => /%|pct|percent/i.test(h)));
  const abs = sample.map((n) => Math.abs(n.value)).sort((a, b) => a - b);
  const median = abs.length ? abs[Math.floor(abs.length / 2)] : 0;

  let valueType;
  if (granularity === 'day') valueType = !anyPct && median > 20 ? 'levels' : 'cumulative';
  else valueType = !anyPct && median > 20 ? 'levels' : 'returns';

  const max = abs.length ? abs[abs.length - 1] : 0;
  const units = anyPct || max > 1.5 ? 'percent' : 'decimal';

  return {
    ok: true,
    header,
    granularity,
    columns,
    mapping,
    units,
    valueType,
    rowsRaw,
    ambiguous,
    skipped,
  };
}

/**
 * The series to store, from a read statement and the (confirmed) settings.
 *   granularity day   → { target: 'daily',  rows: [{ d, f, s, r }] }  cumulative decimals
 *   granularity month → { target: 'months', rows: [{ m, f, s, r }] }  monthly returns
 *   granularity year  → { target: 'years',  rows: [{ y, f, s, r }] }  yearly returns
 */
export function buildSeries(read, { mapping = read.mapping, units = read.units, valueType = read.valueType } = {}) {
  const keyName = { day: 'd', month: 'm', year: 'y' }[read.granularity];
  const target = { day: 'daily', month: 'months', year: 'years' }[read.granularity];
  const rows = [...read.rowsRaw]
    .sort((a, b) => (a.date.key < b.date.key ? -1 : 1))
    .map((p) => {
      const out = { [keyName]: p.date.key };
      ['f', 's', 'r'].forEach((k) => {
        const n = mapping[k] >= 0 ? parseNumber(p.cells[mapping[k]]) : null;
        out[k] = n ? n.value : null;
      });
      return out;
    });

  // De-duplicate dates: the last row for a date wins.
  const byKey = new Map(rows.map((r) => [r[keyName], r]));
  const list = [...byKey.values()];
  const scale = units === 'percent' ? 0.01 : 1;
  const ks = ['f', 's', 'r'];

  let out;
  let note = '';
  if (valueType === 'levels') {
    if (target === 'daily') {
      const base = {};
      out = list.map((r) => {
        const o = { d: r.d };
        ks.forEach((k) => {
          if (r[k] != null && base[k] == null && r[k] !== 0) base[k] = r[k];
          o[k] = r[k] != null && base[k] ? r[k] / base[k] - 1 : null;
        });
        return o;
      });
      note = 'Price / NAV levels, rebased to zero on the first row.';
    } else {
      // Period-end levels → period returns. The first row is the base.
      const prev = {};
      out = [];
      list.forEach((r, i) => {
        const o = { [keyName]: r[keyName] };
        ks.forEach((k) => {
          o[k] = r[k] != null && prev[k] ? r[k] / prev[k] - 1 : null;
          if (r[k] != null) prev[k] = r[k];
        });
        if (i > 0) out.push(o);
      });
      note = 'Period-end levels: each row compared with the one before; the first row is the starting level.';
    }
  } else if (valueType === 'returns' && target === 'daily') {
    // Daily returns chained into a cumulative curve.
    const w = { f: 1, s: 1, r: 1 };
    out = list.map((r) => {
      const o = { d: r.d };
      ks.forEach((k) => {
        if (r[k] != null && w[k] != null) w[k] *= 1 + r[k] * scale;
        o[k] = r[k] == null ? null : w[k] - 1;
      });
      return o;
    });
    note = 'Daily returns, chained into a cumulative curve.';
  } else {
    out = list.map((r) => {
      const o = { [keyName]: r[keyName] };
      ks.forEach((k) => {
        o[k] = r[k] == null ? null : r[k] * scale;
      });
      return o;
    });
    note =
      target === 'daily'
        ? `Cumulative return since inception, read as ${units === 'percent' ? 'percent' : 'decimals'}.`
        : `${target === 'months' ? 'Monthly' : 'Calendar-year'} returns, read as ${units === 'percent' ? 'percent' : 'decimals'}.`;
  }

  return { target, keyName, rows: out, note };
}

/** Merge new rows over existing ones by date (new wins), or replace. */
export function mergeRows(existing, incoming, keyName, replace = false) {
  if (replace) return [...incoming];
  const map = new Map((existing || []).map((r) => [r[keyName], r]));
  incoming.forEach((r) => map.set(r[keyName], r));
  return [...map.values()].sort((a, b) => (a[keyName] < b[keyName] ? -1 : 1));
}

/** A template the console offers for download, so the format is never a guess. */
export function templateCsv(kind) {
  if (kind === 'daily') {
    return 'Date,Fund NAV,SPY,^RUT\n2026-04-09,1000.00,512.40,2110.20\n2026-04-10,1004.10,515.02,2121.75\n';
  }
  if (kind === 'years') return 'Year,Fund,SPY,^RUT\n2023,13.0%,24.0%,15.0%\n';
  return 'Month,Fund,SPY,^RUT\nSep-26,1.5%,0.8%,(0.4%)\n';
}
