import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PerformancePanel from './PerformancePanel';
import {
  getPerformanceAdmin, previewPerformance, reloadPerformance, savePerformance,
} from '../services/performanceService';
import { buildSeries, mergeRows, parseNumber, readStatement, templateCsv } from '../lib/performanceImport';
import { dayLong, isNum, monthShort, pctBr, ratio } from '../lib/performanceFormat';
import './Performance.css';
import './PerformanceAdmin.css';

/* ──────────────────────────────────────────────────────────────────────────
   Admin console → Performance (same behaviour as the current site).

   THE MONTHLY ROUTINE (fund panel)
     1. Add next month       one row: the fund, S&P 500 and Russell 2000 %
        — or —
        Import a statement   drop the CSV, or paste the table from Excel
     2. Check the preview at the bottom — it is exactly what the site shows
     3. Save & publish

   FIGURES ARE TYPED AS PERCENT: 8.4 means 8.4%; −2, (2.0) and (2.0%) all mean
   −2.0%. They are stored as decimals.
   ────────────────────────────────────────────────────────────────────────── */

const KINDS = [
  ['fund', 'Fund · since inception'],
  ['team', 'Team track record · audited'],
];

const PUBLISHED = [
  ['totalReturn', 'Total return', '%'],
  ['cagr', 'CAGR', '%'],
  ['stdevMonthly', 'Std deviation (monthly)', '%'],
  ['sharpe', 'Sharpe ratio', ''],
  ['maxDrawdown', 'Maximum drawdown', '%'],
];

const TOKENS = '{totalReturn} {cagr} {sharpe} {stdevMonthly} {maxDrawdown} {drawdownFrom} {drawdownTo} {vsSpy} {vsRut}';

/* ── decimal ⇄ the percent text in an input ─────────────────────────── */
const toPctText = (v) => (isNum(v) ? String(Math.round(v * 1e6) / 1e4) : '');
const fromPctText = (s) => {
  const n = parseNumber(s);
  return n ? n.value / 100 : null;
};
const toNumText = (v) => (isNum(v) ? String(v) : '');
const fromNumText = (s) => {
  const n = parseNumber(s);
  return n ? n.value : null;
};

/** Stored panel → what the form edits. */
function toForm(raw = {}) {
  const pub = raw.published || {};
  return {
    title: raw.title || '',
    period: raw.period || '',
    audited: !!raw.audited,
    signInRequired: !!raw.signInRequired,
    inception: raw.inception || '',
    sections: {
      table: raw.sections?.table !== false,
      quants: !!raw.sections?.quants,
      notes: !!raw.sections?.notes,
    },
    labels: { fund: raw.labels?.fund || '', spy: raw.labels?.spy || '', rut: raw.labels?.rut || '' },
    riskFree: isNum(raw.riskFree) ? toPctText(raw.riskFree) : '4.8',
    daily: raw.daily || [],
    months: (raw.months || []).map((r) => ({ m: r.m, f: toPctText(r.f), s: toPctText(r.s), r: toPctText(r.r) })),
    years: (raw.years || []).map((r) => ({ y: r.y, f: toPctText(r.f), s: toPctText(r.s), r: toPctText(r.r) })),
    published: {
      totalReturn: toPctText(pub.totalReturn),
      cagr: toPctText(pub.cagr),
      stdevMonthly: toPctText(pub.stdevMonthly),
      sharpe: toNumText(pub.sharpe),
      maxDrawdown: toPctText(pub.maxDrawdown),
      drawdownFrom: pub.drawdownFrom || '',
      drawdownTo: pub.drawdownTo || '',
    },
    callout: raw.callout || '',
    volTitle: raw.volatility?.title || '',
    volPoints: (raw.volatility?.points || []).join('\n'),
    footnote: raw.footnote || '',
    source: raw.source || {},
  };
}

/** What the form edits → the API body. */
function toPayload(form) {
  const p = form.published;
  return {
    title: form.title,
    period: form.period,
    audited: form.audited,
    signInRequired: form.signInRequired,
    inception: form.inception,
    sections: form.sections,
    labels: form.labels,
    riskFree: fromPctText(form.riskFree) ?? 0.048,
    daily: form.daily,
    months: form.months.filter((r) => r.m).map((r) => ({ m: r.m, f: fromPctText(r.f), s: fromPctText(r.s), r: fromPctText(r.r) })),
    years: form.years.filter((r) => r.y).map((r) => ({ y: r.y, f: fromPctText(r.f), s: fromPctText(r.s), r: fromPctText(r.r) })),
    published: {
      totalReturn: fromPctText(p.totalReturn),
      cagr: fromPctText(p.cagr),
      stdevMonthly: fromPctText(p.stdevMonthly),
      sharpe: fromNumText(p.sharpe),
      maxDrawdown: fromPctText(p.maxDrawdown),
      drawdownFrom: p.drawdownFrom,
      drawdownTo: p.drawdownTo,
    },
    callout: form.callout,
    volatility: {
      title: form.volTitle,
      points: form.volPoints.split('\n').map((s) => s.trim()).filter(Boolean),
    },
    footnote: form.footnote,
    source: form.source,
  };
}

const nextMonth = (ym) => {
  if (!/^\d{4}-\d{2}$/.test(ym || '')) {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - 1); // the month just finished
    return d.toISOString().slice(0, 7);
  }
  const [y, m] = ym.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
};

/** Months from the daily curve — to warn when the two disagree. */
function monthsFromDaily(daily) {
  const last = new Map();
  daily.forEach((p) => last.set(p.d.slice(0, 7), p));
  let prev = 0;
  return [...last.entries()].sort().map(([m, p]) => {
    const r = isNum(p.f) ? (1 + p.f) / (1 + prev) - 1 : null;
    if (isNum(p.f)) prev = p.f;
    return { m, f: r };
  });
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ═══════════════════════════════════════════════════════════════════════
   Statement import
   ═══════════════════════════════════════════════════════════════════════ */

function ImportCard({ onApply }) {
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [read, setRead] = useState(null);
  const [opts, setOpts] = useState(null);
  const [replace, setReplace] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const doRead = useCallback((src, name = '') => {
    const r = readStatement(src);
    setRead(r);
    setFileName(name);
    if (r.ok) {
      setOpts({ mapping: { ...r.mapping }, units: r.units, valueType: r.valueType });
      setReplace(r.granularity === 'day');
    } else setOpts(null);
  }, []);

  const onFile = async (file) => {
    if (!file) return;
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) {
      setRead({ ok: false, error: `${file.name} is not a CSV. In Excel: File → Save As → CSV, or copy the cells and paste them below.` });
      return;
    }
    const src = await file.text();
    setText(src);
    doRead(src, file.name);
  };

  const built = useMemo(() => (read?.ok && opts ? buildSeries(read, opts) : null), [read, opts]);
  const targetLabel = { daily: 'Daily series (draws the chart)', months: 'Monthly returns', years: 'Calendar-year returns' };
  const colName = (i) => (i >= 0 ? read.columns[i]?.name : '— none —');
  const showRows = !built
    ? []
    : built.rows.length <= 6
      ? built.rows
      : [...built.rows.slice(0, 3), null, ...built.rows.slice(-3)];

  return (
    <section className="pa-card pa-card--wide">
      <header className="pa-card__head">
        <div>
          <h4>Import a statement</h4>
          <p>
            A CSV, or cells copied straight from Excel. First column the date (daily), month (Apr-26) or year (2023); then
            the fund, S&amp;P 500 and Russell 2000 — as returns, or as price / NAV levels.
          </p>
        </div>
        <div className="pa-templates">
          <span>Templates</span>
          <button type="button" onClick={() => download('performance-monthly.csv', templateCsv('months'))}>Monthly</button>
          <button type="button" onClick={() => download('performance-daily.csv', templateCsv('daily'))}>Daily</button>
          <button type="button" onClick={() => download('performance-years.csv', templateCsv('years'))}>Yearly</button>
        </div>
      </header>

      <div className="pa-import">
        <div
          className={`pa-drop${dragging ? ' is-over' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onFile(e.dataTransfer.files?.[0]);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15v3.5A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5V15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <strong>{fileName || 'Drop a CSV here, or click to choose'}</strong>
          <span>.csv · .tsv · .txt</span>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            hidden
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
        <div className="pa-paste">
          <label htmlFor="pa-paste">…or paste from Excel</label>
          <textarea
            id="pa-paste"
            rows={6}
            spellCheck={false}
            placeholder={'Month\tFund\tSPY\t^RUT\nSep-26\t1.5%\t0.8%\t(0.4%)'}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="button" className="btn btn--outline btn--sm" disabled={!text.trim()} onClick={() => doRead(text, 'Pasted table')}>
            Read table
          </button>
        </div>
      </div>

      {read && !read.ok && <p className="pa-msg pa-msg--error">{read.error}</p>}

      {read?.ok && opts && built && (
        <div className="pa-detect">
          <p className="pa-detect__line">
            Found <strong>{built.rows.length}</strong> {{ day: 'day', month: 'month', year: 'year' }[read.granularity]}{built.rows.length === 1 ? '' : 's'}
            {built.rows.length > 0 && (
              <>
                {' '}from <strong>{built.rows[0][built.keyName]}</strong> to <strong>{built.rows[built.rows.length - 1][built.keyName]}</strong>
              </>
            )}
            {' '}→ <strong>{targetLabel[built.target]}</strong>.
            {read.skipped > 0 && <> {read.skipped} row(s) without a readable date were skipped.</>}
            {read.ambiguous > 0 && (
              <> {read.ambiguous} date(s) like 03/04 could be either order — read day first (3 April).</>
            )}
          </p>

          <div className="pa-detect__grid">
            {[
              ['f', 'Fund column'],
              ['s', 'S&P 500 column'],
              ['r', 'Russell 2000 column'],
            ].map(([k, label]) => (
              <label key={k} className="pa-field">
                <span>{label}</span>
                <select
                  value={opts.mapping[k]}
                  onChange={(e) => setOpts((o) => ({ ...o, mapping: { ...o.mapping, [k]: Number(e.target.value) } }))}
                >
                  <option value={-1}>— none —</option>
                  {read.columns.slice(1).map((c) => (
                    <option key={c.index} value={c.index}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label className="pa-field">
              <span>The numbers are</span>
              <select value={opts.valueType} onChange={(e) => setOpts((o) => ({ ...o, valueType: e.target.value }))}>
                {read.granularity === 'day' ? (
                  <>
                    <option value="levels">Price / NAV levels</option>
                    <option value="cumulative">Cumulative return since start</option>
                    <option value="returns">Daily returns</option>
                  </>
                ) : (
                  <>
                    <option value="returns">{read.granularity === 'month' ? 'Monthly' : 'Yearly'} returns</option>
                    <option value="levels">Period-end levels</option>
                  </>
                )}
              </select>
            </label>
            {opts.valueType !== 'levels' && (
              <label className="pa-field">
                <span>Written as</span>
                <select value={opts.units} onChange={(e) => setOpts((o) => ({ ...o, units: e.target.value }))}>
                  <option value="percent">Percent (8.4 = 8.4%)</option>
                  <option value="decimal">Decimal (0.084 = 8.4%)</option>
                </select>
              </label>
            )}
          </div>

          <p className="pa-detect__note">
            {built.note} Fund ← <em>{colName(opts.mapping.f)}</em>, S&amp;P 500 ← <em>{colName(opts.mapping.s)}</em>, Russell 2000 ←{' '}
            <em>{colName(opts.mapping.r)}</em>.
          </p>

          <table className="pa-mini">
            <thead>
              <tr>
                <th>{built.keyName === 'd' ? 'Date' : built.keyName === 'm' ? 'Month' : 'Year'}</th>
                <th>Fund</th>
                <th>S&amp;P 500</th>
                <th>Russell 2000</th>
              </tr>
            </thead>
            <tbody>
              {showRows.map((r, i) =>
                r === null ? (
                  <tr key={`gap${i}`} className="pa-mini__gap">
                    <td colSpan={4}>…</td>
                  </tr>
                ) : (
                  <tr key={r[built.keyName]}>
                    <td>{r[built.keyName]}</td>
                    <td>{pctBr(r.f, 2)}</td>
                    <td>{pctBr(r.s, 2)}</td>
                    <td>{pctBr(r.r, 2)}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>

          <div className="pa-detect__actions">
            <label className="pa-check">
              <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
              <span>
                Replace the whole {built.target === 'daily' ? 'daily series' : built.target === 'months' ? 'monthly table' : 'year table'}
                <small>Unticked: add these rows, overwriting any with the same date.</small>
              </span>
            </label>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={!built.rows.length}
              onClick={() => {
                onApply(built, { replace, fileName: fileName || 'Imported table' });
                setRead(null);
                setOpts(null);
                setText('');
                setFileName('');
              }}
            >
              Apply to the draft
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   Return grids — months or years, typed as percent
   ═══════════════════════════════════════════════════════════════════════ */

function ReturnGrid({ rows, keyName, onChange, addLabel, onAdd, emptyText }) {
  const set = (i, field, value) => onChange(rows.map((r, j) => (j === i ? { ...r, [field]: value } : r)));
  const remove = (i) => onChange(rows.filter((_, j) => j !== i));
  const bad = (v) => v.trim() !== '' && !parseNumber(v);

  return (
    <div className="pa-grid-wrap">
      {rows.length === 0 ? (
        <p className="pa-empty">{emptyText}</p>
      ) : (
        <table className="pa-grid">
          <thead>
            <tr>
              <th>{keyName === 'm' ? 'Month' : 'Year'}</th>
              <th>Fund %</th>
              <th>S&amp;P 500 %</th>
              <th>Russell 2000 %</th>
              <th aria-label="Remove" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>
                  {keyName === 'm' ? (
                    <input type="month" value={r.m} onChange={(e) => set(i, 'm', e.target.value)} aria-label="Month" />
                  ) : (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={r.y}
                      onChange={(e) => set(i, 'y', e.target.value.replace(/\D/g, ''))}
                      aria-label="Year"
                    />
                  )}
                </td>
                {['f', 's', 'r'].map((k) => (
                  <td key={k}>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={r[k]}
                      className={bad(r[k]) ? 'is-bad' : ''}
                      onChange={(e) => set(i, k, e.target.value)}
                      aria-label={`${r[keyName]} ${k === 'f' ? 'fund' : k === 's' ? 'S&P 500' : 'Russell 2000'} return, percent`}
                    />
                  </td>
                ))}
                <td>
                  <button type="button" className="pa-x" onClick={() => remove(i)} aria-label={`Remove ${r[keyName]}`}>
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button type="button" className="pa-add" onClick={onAdd}>
        + {addLabel}
      </button>
    </div>
  );
}

/* What the website shows under each panel's chart. */
const SECTION_TOGGLES = [
  ['table', 'Performance summary', 'The month-by-month (or year) table vs S&P 500 and Russell 2000'],
  ['quants', 'Portfolio quants', 'Total return, CAGR, standard deviation, Sharpe, drawdown…'],
  ['notes', 'Callout & note', 'The highlighted sentence and the volatility note'],
];

export default function PerformanceAdmin({ onDirtyChange }) {
  const [kind, setKind] = useState('fund');
  const [saved, setSaved] = useState(null); // { fund: view, team: view }
  const [forms, setForms] = useState({});
  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null); // { tone, text }
  const [armReload, setArmReload] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const { panels } = await getPerformanceAdmin();
      setSaved(panels);
      setForms({ fund: toForm(panels.fund?.raw), team: toForm(panels.team?.raw) });
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const form = forms[kind];
  const savedForm = useMemo(() => (saved?.[kind] ? toForm(saved[kind].raw) : null), [saved, kind]);
  const dirty = !!form && JSON.stringify(form) !== JSON.stringify(savedForm);
  const anyDirty = ['fund', 'team'].some((k) => forms[k] && saved?.[k] && JSON.stringify(forms[k]) !== JSON.stringify(toForm(saved[k].raw)));

  useEffect(() => {
    if (onDirtyChange) onDirtyChange(anyDirty);
  }, [anyDirty, onDirtyChange]);

  const setForm = (patch) => setForms((f) => ({ ...f, [kind]: { ...f[kind], ...(typeof patch === 'function' ? patch(f[kind]) : patch) } }));

  // Leaving with unsaved changes asks first.
  useEffect(() => {
    if (!anyDirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [anyDirty]);

  /* ── live preview, computed by the server ─────────────────────────── */
  useEffect(() => {
    if (!form) return undefined;
    const ctrl = new AbortController();
    setPreviewing(true);
    const id = window.setTimeout(async () => {
      try {
        const panel = await previewPerformance(kind, toPayload(form), { signal: ctrl.signal });
        setPreview(panel);
      } catch (err) {
        if (err.code !== 'CANCELLED') setMsg({ tone: 'error', text: `Preview failed: ${err.message}` });
      } finally {
        if (!ctrl.signal.aborted) setPreviewing(false);
      }
    }, 450);
    return () => {
      ctrl.abort();
      window.clearTimeout(id);
    };
  }, [form, kind]);

  /* ── actions ──────────────────────────────────────────────────────── */
  const save = async () => {
    setBusy('save');
    setMsg(null);
    try {
      const { panel, message } = await savePerformance(kind, toPayload(form));
      setSaved((s) => ({ ...s, [kind]: panel }));
      setForms((f) => ({ ...f, [kind]: toForm(panel.raw) }));
      setMsg({ tone: 'ok', text: message || 'Saved.' });
    } catch (err) {
      setMsg({ tone: 'error', text: err.message });
    } finally {
      setBusy('');
    }
  };

  const reload = async () => {
    if (!armReload) {
      setArmReload(true);
      window.setTimeout(() => setArmReload(false), 4000);
      return;
    }
    setArmReload(false);
    setBusy('reload');
    setMsg(null);
    try {
      const { panel, message } = await reloadPerformance(kind);
      setSaved((s) => ({ ...s, [kind]: panel }));
      setForms((f) => ({ ...f, [kind]: toForm(panel.raw) }));
      setMsg({ tone: 'ok', text: message });
    } catch (err) {
      setMsg({ tone: 'error', text: err.message });
    } finally {
      setBusy('');
    }
  };

  const applyImport = (built, { replace, fileName }) => {
    setForm((f) => {
      const source = { fileName, rows: built.rows.length, kind: built.target };
      if (built.target === 'daily') return { daily: mergeRows(f.daily, built.rows, 'd', replace), source };
      const asText = built.rows.map((r) => ({
        [built.keyName]: r[built.keyName],
        f: toPctText(r.f),
        s: toPctText(r.s),
        r: toPctText(r.r),
      }));
      const key = built.target;
      return { [key]: mergeRows(f[key], asText, built.keyName, replace), source };
    });
    setMsg({ tone: 'info', text: `Applied ${built.rows.length} row(s) from ${fileName}. Check the preview, then Save & publish.` });
  };

  /* ── cross-check: daily curve vs typed months ─────────────────────── */
  const mismatch = useMemo(() => {
    if (!form?.daily?.length || !form.months.length) return [];
    const fromDaily = new Map(monthsFromDaily(form.daily).map((r) => [r.m, r.f]));
    return form.months
      .map((r) => ({ m: r.m, typed: fromPctText(r.f), daily: fromDaily.get(r.m) }))
      .filter((x) => isNum(x.typed) && isNum(x.daily) && Math.abs(x.typed - x.daily) > 0.0015);
  }, [form]);

  if (loadError) {
    return (
      <div className="pa">
        <p className="pa-msg pa-msg--error">
          {loadError}{' '}
          <button type="button" className="pa-link" onClick={load}>
            Try again
          </button>
        </p>
      </div>
    );
  }
  if (!form) return <div className="pa pa--loading">Loading performance panels…</div>;

  const comp = preview?.series?.fund || {};
  const computedText = {
    totalReturn: pctBr(comp.totalReturn),
    cagr: pctBr(comp.cagr),
    stdevMonthly: pctBr(comp.stdevMonthly),
    sharpe: ratio(comp.sharpe),
    maxDrawdown: pctBr(comp.maxDrawdown),
  };
  const lastSaved = saved?.[kind]?.updatedAt;

  return (
    <div className="pa">
      <div className="pa-bar">
        <div className="pa-seg" role="tablist" aria-label="Panel">
          {KINDS.map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              className={kind === k ? 'is-on' : ''}
              onClick={() => {
                setKind(k);
                setPreview(null);
                setMsg(null);
              }}
            >
              {label}
              {forms[k] && saved?.[k] && JSON.stringify(forms[k]) !== JSON.stringify(toForm(saved[k].raw)) && (
                <span className="pa-dot" aria-label="unsaved changes" />
              )}
            </button>
          ))}
        </div>
        <div className="pa-bar__status">
          {dirty ? <span className="pa-pill pa-pill--warn">Unsaved changes</span> : <span className="pa-pill">Published</span>}
          {lastSaved && (
            <span className="pa-bar__when">
              Last saved {new Date(lastSaved).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
              {saved?.[kind]?.raw?.updatedByEmail ? ` by ${saved[kind].raw.updatedByEmail}` : ''}
            </span>
          )}
        </div>
        <div className="pa-bar__actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={reload} disabled={!!busy}>
            {armReload ? 'Click again to replace from server file' : 'Reload server file'}
          </button>
          <button type="button" className="btn btn--outline btn--sm" disabled={!dirty || !!busy} onClick={() => setForms((f) => ({ ...f, [kind]: savedForm }))}>
            Discard
          </button>
          <button type="button" className="btn btn--primary btn--sm" disabled={!dirty || !!busy} onClick={save}>
            {busy === 'save' ? 'Saving…' : 'Save & publish'}
          </button>
        </div>
      </div>

      {msg && (
        <p className={`pa-msg pa-msg--${msg.tone}`} role={msg.tone === 'error' ? 'alert' : 'status'}>
          {msg.text}
        </p>
      )}

      <div className="pa-cards">
        <section className="pa-card pa-card--wide pa-show">
          <header className="pa-card__head">
            <div>
              <h4>Show on the website</h4>
              <p>The cumulative chart always shows. Tick what else appears in this panel.</p>
            </div>
          </header>
          <div className="pa-show__row">
            <label className="pa-toggle is-fixed">
              <input type="checkbox" checked disabled />
              <span>
                Cumulative chart
                <small>Always shown</small>
              </span>
            </label>
            {SECTION_TOGGLES.map(([key, label, hint]) => (
              <label key={key} className={`pa-toggle${form.sections[key] ? ' is-on' : ''}`}>
                <input
                  type="checkbox"
                  checked={form.sections[key]}
                  onChange={(e) => setForm((f) => ({ sections: { ...f.sections, [key]: e.target.checked } }))}
                />
                <span>
                  {label}
                  <small>{hint}</small>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="pa-card">
          <header className="pa-card__head">
            <div>
              <h4>Monthly returns</h4>
              <p>Drive the summary table, the totals and the statistics. {kind === 'fund' ? 'Add one row a month.' : 'Optional for the audited record — when present, they draw its cumulative chart.'}</p>
            </div>
          </header>
          <ReturnGrid
            rows={form.months}
            keyName="m"
            onChange={(months) => setForm({ months })}
            addLabel={form.months.length ? `Add ${monthShort(nextMonth(form.months[form.months.length - 1]?.m))}` : 'Add a month'}
            onAdd={() => setForm((f) => ({ months: [...f.months, { m: nextMonth(f.months[f.months.length - 1]?.m), f: '', s: '', r: '' }] }))}
            emptyText="No monthly returns yet."
          />
          {mismatch.length > 0 && (
            <p className="pa-msg pa-msg--warn">
              The daily series and the typed months disagree for {mismatch.map((x) => `${monthShort(x.m)} (${pctBr(x.typed)} typed vs ${pctBr(x.daily)} from daily)`).join(', ')}. The table shows the typed months; the chart shows the daily series.
            </p>
          )}

          <div className="pa-daily">
            <div>
              <strong>Daily series</strong>
              {form.daily.length ? (
                <span>
                  {form.daily.length} points · {dayLong(form.daily[0].d)} – {dayLong(form.daily[form.daily.length - 1].d)}
                </span>
              ) : (
                <span>None — the chart is drawn from month-end points. Import a daily file to draw it day by day.</span>
              )}
            </div>
            {form.daily.length > 0 && (
              <button type="button" className="pa-link" onClick={() => setForm({ daily: [] })}>
                Clear
              </button>
            )}
          </div>
        </section>

        <section className="pa-card">
          <header className="pa-card__head">
            <div>
              <h4>Calendar-year returns</h4>
              <p>
                {kind === 'team'
                  ? 'As audited. Shown as published, and used for the bar chart until a monthly series is added.'
                  : 'Normally left empty — the years are worked out from the months. A year typed here is shown instead.'}
              </p>
            </div>
          </header>
          <ReturnGrid
            rows={form.years}
            keyName="y"
            onChange={(years) => setForm({ years })}
            addLabel="Add a year"
            onAdd={() =>
              setForm((f) => ({
                years: [...f.years, { y: String(Number(f.years[f.years.length - 1]?.y || new Date().getFullYear() - 1) + (f.years.length ? 1 : 0)), f: '', s: '', r: '' }],
              }))
            }
            emptyText="None — worked out from the monthly returns."
          />
        </section>

        <ImportCard onApply={applyImport} />

        <section className="pa-card">
          <header className="pa-card__head">
            <div>
              <h4>Published figures</h4>
              <p>
                Leave blank to show the computed figure. Fill in to show a figure exactly as published{kind === 'team' ? ' / audited' : ''} — the
                computed one is shown beside it as a check.
              </p>
            </div>
          </header>
          <div className="pa-pub">
            {PUBLISHED.map(([key, label, unit]) => (
              <label key={key} className="pa-field pa-field--pub">
                <span>
                  {label} {unit && <small>%</small>}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.published[key]}
                  placeholder={computedText[key]}
                  onChange={(e) => setForm((f) => ({ published: { ...f.published, [key]: e.target.value } }))}
                />
                <em>computed {computedText[key]}</em>
              </label>
            ))}
            <label className="pa-field">
              <span>Drawdown from</span>
              <input
                type="month"
                value={form.published.drawdownFrom}
                onChange={(e) => setForm((f) => ({ published: { ...f.published, drawdownFrom: e.target.value } }))}
              />
            </label>
            <label className="pa-field">
              <span>Drawdown to</span>
              <input
                type="month"
                value={form.published.drawdownTo}
                onChange={(e) => setForm((f) => ({ published: { ...f.published, drawdownTo: e.target.value } }))}
              />
            </label>
            <label className="pa-field">
              <span>
                Risk-free rate for Sharpe <small>% p.a.</small>
              </span>
              <input type="text" inputMode="decimal" value={form.riskFree} onChange={(e) => setForm({ riskFree: e.target.value })} />
            </label>
          </div>
        </section>

        <section className="pa-card pa-card--wide">
          <header className="pa-card__head">
            <div>
              <h4>Wording &amp; visibility</h4>
              <p>
                In the callout and the note you can write <code>{TOKENS}</code> — each is replaced by the figure, so the words never fall out of
                step with the numbers.
              </p>
            </div>
          </header>
          <div className="pa-words">
            <label className="pa-field">
              <span>Panel title</span>
              <input type="text" value={form.title} maxLength={120} onChange={(e) => setForm({ title: e.target.value })} />
            </label>
            <label className="pa-field">
              <span>Period label</span>
              <input type="text" value={form.period} maxLength={80} placeholder="Worked out from the data" onChange={(e) => setForm({ period: e.target.value })} />
            </label>
            {kind === 'fund' && (
              <label className="pa-field">
                <span>Inception date</span>
                <input type="date" value={form.inception} onChange={(e) => setForm({ inception: e.target.value })} />
              </label>
            )}
            {['fund', 'spy', 'rut'].map((k) => (
              <label key={k} className="pa-field">
                <span>{k === 'fund' ? 'Fund name (legend)' : k === 'spy' ? 'S&P 500 label' : 'Russell 2000 label'}</span>
                <input
                  type="text"
                  value={form.labels[k]}
                  maxLength={80}
                  onChange={(e) => setForm((f) => ({ labels: { ...f.labels, [k]: e.target.value } }))}
                />
              </label>
            ))}
            <label className="pa-field pa-field--full">
              <span>Callout</span>
              <textarea rows={3} maxLength={1200} value={form.callout} onChange={(e) => setForm({ callout: e.target.value })} />
            </label>
            <label className="pa-field">
              <span>Note title</span>
              <input type="text" value={form.volTitle} maxLength={120} placeholder="e.g. Distinguishing volatility from risk" onChange={(e) => setForm({ volTitle: e.target.value })} />
            </label>
            <label className="pa-field pa-field--full">
              <span>
                Note points <small>one per line</small>
              </span>
              <textarea rows={4} value={form.volPoints} onChange={(e) => setForm({ volPoints: e.target.value })} />
            </label>
            <label className="pa-field pa-field--full">
              <span>Footnote</span>
              <textarea rows={2} maxLength={1500} value={form.footnote} onChange={(e) => setForm({ footnote: e.target.value })} />
            </label>
            <label className="pa-check">
              <input type="checkbox" checked={form.audited} onChange={(e) => setForm({ audited: e.target.checked })} />
              <span>
                Audited
                <small>Shows the “Audited” badge instead of “Unaudited”.</small>
              </span>
            </label>
            <label className="pa-check">
              <input type="checkbox" checked={form.signInRequired} onChange={(e) => setForm({ signInRequired: e.target.checked })} />
              <span>
                Signed-in investors only
                <small>Visitors see the panel’s title and a sign-in prompt; the figures stay on the server.</small>
              </span>
            </label>
          </div>
        </section>
      </div>

      <div className="pa-preview">
        <div className="pa-preview__head">
          <h4>Live preview</h4>
          <span>{previewing ? 'Updating…' : dirty ? 'Not yet on the website' : 'As on the website'}</span>
        </div>
        <div className="perf-section pa-preview__stage">
          {preview ? (
            <PerformancePanel panel={{ ...preview, locked: false }} index={kind === 'fund' ? '01' : '02'} drawn />
          ) : (
            <div className="perf-skeleton">
              <div />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
