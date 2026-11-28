import { CumulativeChart, Legend, YearBars } from './PerformanceChart';
import { rich } from '../lib/rich';
import {
  dayLong, fillTemplate, isNum, monthLong, monthShort, pctBr, pp, ratio, span,
} from '../lib/performanceFormat';
import copy from '../performanceContent';

/* ──────────────────────────────────────────────────────────────────────────
   One Performance panel — the fund since inception, or the team's mandate
   (same component and the same data rules as the current site):

     · a monthly record gets a month-by-month summary; a record that arrived
       as calendar years gets the year table
     · a record with a curve gets the cumulative chart; one without gets the
       calendar-year bars — never a curve invented from three annual numbers
     · annualised statistics appear only from twelve months of record
   ────────────────────────────────────────────────────────────────────────── */

const neg = (v) => (isNum(v) && v < 0 ? ' is-neg' : '');

function Badge({ audited }) {
  return (
    <span className={`perf-badge${audited ? ' perf-badge--audited' : ''}`}>
      {audited ? (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 1.5l5.5 2v4.2c0 3.4-2.3 5.9-5.5 6.8C4.8 13.6 2.5 11.1 2.5 7.7V3.5z" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M5.4 8.1l1.8 1.8 3.5-3.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M8 4.8v3.6l2.2 1.4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      )}
      {audited ? copy.badges.audited : copy.badges.unaudited}
    </span>
  );
}

/* ── Header: name, period and the two numbers that matter ─────────────── */

function PanelHead({ panel, index, titleId }) {
  const h = panel.headline || {};
  const rec = panel.record || {};
  const isTeam = panel.kind === 'team';
  const period =
    panel.period ||
    (isTeam ? span(rec) : rec.from ? `${dayLong(panel.inception || rec.from)} – ${dayLong(rec.to)}` : '');
  const sub = isTeam
    ? span(rec)
    : rec.from
      ? `${dayLong(panel.inception || rec.from)} to ${monthLong(rec.lastMonth)}`
      : '';

  return (
    <header className="perf-panel__head">
      <div className="perf-panel__id">
        <div className="perf-panel__kicker">
          <span className="perf-panel__num">{index}</span>
          <span>{copy.panelKicker[panel.kind]}</span>
          <Badge audited={panel.audited} />
        </div>
        <h3 className="perf-panel__title" id={titleId}>{panel.title}</h3>
        <p className="perf-panel__sub">
          {panel.labels?.fund}
          {(sub || period) && <span className="perf-panel__dot" aria-hidden="true">·</span>}
          {sub || period}
        </p>
      </div>

      {!panel.locked && (
        <dl className="perf-kpis">
          <div className="perf-kpi perf-kpi--lead">
            <dt>{isTeam ? copy.headline.team : copy.headline.fund}</dt>
            <dd className={`lnum${neg(h.totalReturn)}`}>{pctBr(h.totalReturn)}</dd>
          </div>
          {isTeam || rec.annualised ? (
            <div className="perf-kpi">
              <dt>{copy.headline.cagr}</dt>
              <dd className={`lnum${neg(h.cagr)}`}>{pctBr(h.cagr)}</dd>
            </div>
          ) : (
            <div className="perf-kpi perf-kpi--rel">
              <dt>{copy.headline.vs}</dt>
              <dd>
                <span className="lnum">{pp(h.vsSpy)}</span> <small>S&amp;P 500</small>
                <br />
                <span className="lnum">{pp(h.vsRut)}</span> <small>Russell 2000</small>
              </dd>
            </div>
          )}
        </dl>
      )}
    </header>
  );
}

/* ── Chart card ──────────────────────────────────────────────────────── */

function ChartCard({ panel, drawn }) {
  const hasCurve = panel.curve?.points?.length > 1;
  const partial = (panel.years || []).find((y) => y.partial);
  return (
    <section className="perf-card perf-card--chart" aria-label={copy.chart.title}>
      <div className="perf-card__head">
        <h4 className="perf-card__title">{hasCurve ? copy.chart.title : copy.chart.bars}</h4>
        {hasCurve && (
          <span className="perf-card__meta">
            {panel.curve.granularity === 'daily' ? copy.chart.daily : copy.chart.monthly}
          </span>
        )}
      </div>
      {hasCurve ? (
        <CumulativeChart points={panel.curve.points} labels={panel.labels} granularity={panel.curve.granularity} drawn={drawn} />
      ) : (
        <YearBars years={panel.years} labels={panel.labels} drawn={drawn} />
      )}
      <Legend labels={panel.labels} />
      {!hasCurve && partial && (
        <p className="perf-card__note">
          * {monthShort(partial.from)} to {monthShort(partial.to)}
        </p>
      )}
    </section>
  );
}

/* ── Summary table: months for a monthly record, else calendar years ─── */

function SummaryTable({ panel }) {
  const monthly = (panel.months || []).length > 0 && panel.kind === 'fund';
  const s = panel.series || {};
  const h = panel.headline || {};
  const rows = monthly ? panel.months : panel.years || [];
  const fullYears = (panel.years || []).filter((y) => !y.partial);
  const showYears = monthly && fullYears.length > 0;

  const Head = ({ first }) => (
    <thead>
      <tr>
        <th scope="col">{first}</th>
        <th scope="col" className="perf-col-fund">{panel.kind === 'team' ? 'Isengard' : 'The Fund'}</th>
        <th scope="col">
          <span className="perf-th-long">S&amp;P 500</span>
          <span className="perf-th-short" aria-hidden="true">SPY</span>
        </th>
        <th scope="col">
          <span className="perf-th-long">Russell 2000</span>
          <span className="perf-th-short" aria-hidden="true">RUT</span>
        </th>
      </tr>
    </thead>
  );
  const Cells = ({ r }) => (
    <>
      <td className={`perf-col-fund lnum${neg(r.f)}`}>{pctBr(r.f)}</td>
      <td className={`lnum${neg(r.s)}`}>{pctBr(r.s)}</td>
      <td className={`lnum${neg(r.r)}`}>{pctBr(r.r)}</td>
    </>
  );

  return (
    <section className="perf-card perf-card--table" aria-label={copy.table.monthly}>
      <div className="perf-card__head">
        <h4 className="perf-card__title">{copy.table.monthly}</h4>
        <span className="perf-card__meta">{span(panel.record)}</span>
      </div>
      <div className="perf-table-wrap">
        <table className="perf-table">
          <Head first={monthly ? copy.table.month : copy.table.year} />
          <tbody>
            {rows.map((r) => (
              <tr key={r.m || r.y}>
                <th scope="row">
                  {monthly ? monthShort(r.m) : r.y}
                  {!monthly && r.partial && <span className="perf-table__tag">{copy.table.partial}</span>}
                </th>
                <Cells r={r} />
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{panel.kind === 'team' ? copy.table.cumulative : copy.table.sinceInception}</th>
              <Cells r={{ f: h.totalReturn, s: s.spy?.totalReturn, r: s.rut?.totalReturn }} />
            </tr>
          </tfoot>
        </table>
      </div>

      {showYears && (
        <div className="perf-table-wrap perf-table-wrap--years">
          <table className="perf-table perf-table--compact">
            <Head first={copy.table.year} />
            <tbody>
              {panel.years.map((r) => (
                <tr key={r.y}>
                  <th scope="row">
                    {r.y}
                    {r.partial && <span className="perf-table__tag">{monthShort(r.from)}–{monthShort(r.to)}</span>}
                  </th>
                  <Cells r={r} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ── Quants ───────────────────────────────────────────────────────────── */

function Quants({ panel }) {
  const h = panel.headline || {};
  const f = panel.series?.fund || {};
  const rec = panel.record || {};
  const rf = `${(panel.riskFree * 100).toFixed(1).replace(/\.0$/, '')}%`;
  const ddMonthly = panel.curve?.granularity !== 'daily' && !h.published?.maxDrawdown;
  const yrs = Math.round((rec.months || 0) / 12);
  const under = <span className="perf-quants__na">{copy.quants.under12}</span>;

  const rows = [[copy.quants.totalReturn, pctBr(h.totalReturn), neg(h.totalReturn)]];
  if (rec.annualised) {
    rows.push([yrs >= 1 ? copy.quants.cagr(yrs) : copy.quants.annualised, pctBr(h.cagr), neg(h.cagr)]);
  } else {
    rows.push([copy.quants.annualised, under]);
  }
  if (panel.kind === 'fund') {
    rows.push([copy.quants.vsSpy, pp(h.vsSpy), neg(h.vsSpy)]);
    rows.push([copy.quants.vsRut, pp(h.vsRut), neg(h.vsRut)]);
  }
  rows.push([copy.quants.stdev, pctBr(h.stdevMonthly)]);
  rows.push([copy.quants.sharpe(rf), rec.annualised ? ratio(h.sharpe) : under]);
  const dd = isNum(h.maxDrawdown) ? (
    <>
      {pctBr(h.maxDrawdown)}
      {h.drawdownFrom && h.drawdownTo && h.maxDrawdown < 0 && (
        <small className="perf-quants__when">
          {monthShort(h.drawdownFrom)} – {monthShort(h.drawdownTo)}
        </small>
      )}
    </>
  ) : '—';
  rows.push([ddMonthly ? copy.quants.maxDrawdownMonthly : copy.quants.maxDrawdown, dd, neg(h.maxDrawdown)]);
  if (panel.kind === 'fund' && f.months) {
    rows.push([copy.quants.best, pctBr(f.best), neg(f.best)]);
    rows.push([copy.quants.worst, pctBr(f.worst), neg(f.worst)]);
    rows.push([copy.quants.positive, `${f.positive} of ${f.months}`]);
  }

  return (
    <section className="perf-card perf-card--quants" aria-label={copy.quants.title}>
      <div className="perf-card__head">
        <h4 className="perf-card__title">{copy.quants.title}</h4>
        <span className="perf-card__meta">{span(rec)}</span>
      </div>
      <dl className="perf-quants">
        {rows.map(([label, value, cls]) => (
          <div key={label} className="perf-quants__row">
            <dt>{label}</dt>
            <dd className={`lnum${cls || ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
      {!rec.annualised && <p className="perf-card__note">{copy.quants.under12Note}</p>}
    </section>
  );
}

/* ── The words: callout and the volatility note ───────────────────────── */

function Notes({ panel, onToAudited, aside }) {
  const callout = fillTemplate(panel.callout, panel);
  const vol = panel.volatility || {};
  const points = (vol.points || []).map((p) => fillTemplate(p, panel)).filter(Boolean);
  return (
    <div className="perf-notes">
      {callout && (
        <div className="perf-callout">
          <p>{rich(callout)}</p>
          {onToAudited && (
            <button type="button" className="perf-callout__link" onClick={onToAudited}>
              {copy.toAudited}
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      )}
      {points.length > 0 && (
        <section className="perf-card perf-card--vol" aria-label={vol.title || undefined}>
          {vol.title && <h4 className="perf-card__title perf-vol__title">{vol.title}</h4>}
          <ul className="perf-vol">
            {points.map((p, i) => (
              <li key={i}>{rich(p)}</li>
            ))}
          </ul>
        </section>
      )}
      {aside}
    </div>
  );
}

/* ── Locked: the frame, a frosted plate, and the way in ───────────────── */

function Locked() {
  return (
    <div className="perf-locked">
      <div className="perf-locked__ghost" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="perf-locked__plate">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8.2 10.5V8a3.8 3.8 0 017.6 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        <p className="perf-locked__title">{copy.locked.title}</p>
        <p className="perf-locked__body">{copy.locked.body}</p>
        <a className="btn btn--outline btn--sm" href="#investor-login">
          {copy.locked.cta}
        </a>
      </div>
    </div>
  );
}

/* Which blocks show is set per panel (admin console → "Show on the website").
   The grid closes up around whatever is switched off. */
const DEFAULT_SHOW = { chart: true, table: true, quants: true, notes: true };

function gridAreas(show) {
  const top = show.table ? "'chart table'" : "'chart chart'";
  if (!show.quants && !show.notes) return top;
  const left = show.quants ? 'quants' : 'notes';
  const right = show.notes ? 'notes' : 'quants';
  return `${top} '${left} ${right}'`;
}

export default function PerformancePanel({ panel, index, id, drawn = true, onToAudited, aside, className = '' }) {
  if (!panel) return null;
  const show = { ...DEFAULT_SHOW, ...(panel.sections || {}) };
  return (
    <article
      id={id}
      className={`perf-panel perf-panel--${panel.kind}${panel.locked ? ' is-locked' : ''} ${className}`}
      aria-labelledby={id ? `${id}-title` : undefined}
      tabIndex={-1}
    >
      <PanelHead panel={panel} index={index} titleId={id ? `${id}-title` : undefined} />
      {panel.locked ? (
        <Locked />
      ) : (
        <div className="perf-panel__grid" style={{ '--perf-areas': gridAreas(show) }}>
          <ChartCard panel={panel} drawn={drawn} />
          {show.table && <SummaryTable panel={panel} />}
          {show.quants && <Quants panel={panel} />}
          {show.notes && <Notes panel={panel} onToAudited={onToAudited} aside={aside} />}
        </div>
      )}
      {panel.footnote && (
        <p className="perf-panel__foot">
          <span>Footnote</span>
          {panel.footnote}
        </p>
      )}
    </article>
  );
}
