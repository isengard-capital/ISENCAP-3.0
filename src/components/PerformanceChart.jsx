import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { dayLong, isNum, monthShort, pctBr, pctSigned } from '../lib/performanceFormat';

/* ──────────────────────────────────────────────────────────────────────────
   Performance charts — drawn by hand in SVG (same maths and the same
   keyboard reading as the current site; new colours come from CSS).

     <CumulativeChart>   the fund against the S&P 500 and the Russell 2000,
                         cumulative since the start, closing values at the
                         right edge
     <YearBars>          calendar-year returns, three bars a year

   Keyboard: the chart is focusable; ← → step through the points, Home / End
   jump to either end.
   ────────────────────────────────────────────────────────────────────────── */

export const SERIES = [
  { key: 'f', className: 'perf-s-fund' },
  { key: 's', className: 'perf-s-spy' },
  { key: 'r', className: 'perf-s-rut' },
];

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** Round axis steps: 1%, 2%, 5%, 10%, 20%, 25%, 50%, 100%… */
function niceTicks(min, max, target = 5) {
  const range = max - min || 0.01;
  const raw = range / target;
  const steps = [0.005, 0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5];
  const step = steps.find((s) => s >= raw) || steps[steps.length - 1];
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { ticks, step, lo, hi };
}

const tickLabel = (v, step) => {
  const dp = step < 0.01 ? 1 : 0;
  const x = v * 100;
  return `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(dp)}%`;
};

/* ═══════════════════════════════════════════════════════════════════════
   Cumulative line chart
   ═══════════════════════════════════════════════════════════════════════ */

export function CumulativeChart({ points, labels, granularity, drawn = true, height: heightProp }) {
  const [wrapRef, width] = useWidth();
  const gradId = useId().replace(/:/g, '');
  const [active, setActive] = useState(null);
  const svgRef = useRef(null);

  const compact = width && width < 520;
  const height = heightProp || (compact ? 250 : 330);
  const M = { top: 18, right: compact ? 58 : 70, bottom: 30, left: compact ? 40 : 48 };
  const W = Math.max(0, width - M.left - M.right);
  const H = Math.max(0, height - M.top - M.bottom);

  const model = useMemo(() => {
    const pts = (points || []).filter((p) => p && p.d);
    if (pts.length < 2) return null;
    const t = pts.map((p) => Date.parse(`${p.d}T00:00:00Z`));
    const t0 = t[0];
    const t1 = t[t.length - 1];
    const vals = pts.flatMap((p) => SERIES.map((s) => p[s.key]).filter(isNum));
    const { ticks, step, lo, hi } = niceTicks(Math.min(0, ...vals), Math.max(0, ...vals));
    return { pts, t, t0, t1, ticks, step, lo, hi };
  }, [points]);

  const x = useCallback((ts) => (model ? ((ts - model.t0) / (model.t1 - model.t0 || 1)) * W : 0), [model, W]);
  const y = useCallback((v) => (model ? H - ((v - model.lo) / (model.hi - model.lo || 1)) * H : 0), [model, H]);

  const paths = useMemo(() => {
    if (!model || !W) return {};
    const out = {};
    SERIES.forEach(({ key }) => {
      let d = '';
      let pen = false;
      model.pts.forEach((p, i) => {
        if (!isNum(p[key])) {
          pen = false;
          return;
        }
        d += `${pen ? 'L' : 'M'}${x(model.t[i]).toFixed(1)},${y(p[key]).toFixed(1)}`;
        pen = true;
      });
      out[key] = d;
    });
    const fundPts = model.pts.map((p, i) => [x(model.t[i]), isNum(p.f) ? y(p.f) : null]).filter((q) => q[1] != null);
    if (fundPts.length > 1) {
      const zero = y(0);
      out.area =
        `M${fundPts[0][0].toFixed(1)},${zero.toFixed(1)}` +
        fundPts.map(([a, b]) => `L${a.toFixed(1)},${b.toFixed(1)}`).join('') +
        `L${fundPts[fundPts.length - 1][0].toFixed(1)},${zero.toFixed(1)}Z`;
    }
    return out;
  }, [model, W, x, y]);

  // Month ticks along the bottom, thinned to fit.
  const xTicks = useMemo(() => {
    if (!model || !W) return [];
    const first = new Date(model.t0);
    const months = [];
    let cur = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + (first.getUTCDate() > 1 ? 1 : 0), 1);
    while (cur <= model.t1) {
      months.push(cur);
      const d = new Date(cur);
      cur = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
    }
    const room = Math.max(1, Math.floor(W / (compact ? 54 : 64)));
    const every = [1, 2, 3, 4, 6, 12].find((n) => Math.ceil(months.length / n) <= room) || 12;
    return months
      .filter((m) => {
        const d = new Date(m);
        return every === 1 || d.getUTCMonth() % every === 0;
      })
      .map((m) => ({ t: m, label: monthShort(new Date(m).toISOString().slice(0, 7)) }));
  }, [model, W, compact]);

  // Closing values at the right edge, nudged apart so they never overlap.
  const endLabels = useMemo(() => {
    if (!model || !H) return [];
    const last = {};
    SERIES.forEach(({ key }) => {
      for (let i = model.pts.length - 1; i >= 0; i -= 1) {
        if (isNum(model.pts[i][key])) {
          last[key] = model.pts[i][key];
          break;
        }
      }
    });
    const items = SERIES.filter((s) => isNum(last[s.key]))
      .map((s) => ({ ...s, value: last[s.key], y: y(last[s.key]) }))
      .sort((a, b) => a.y - b.y);
    const GAP = 17;
    for (let i = 1; i < items.length; i += 1) {
      if (items[i].y - items[i - 1].y < GAP) items[i].y = items[i - 1].y + GAP;
    }
    const overflow = items.length ? items[items.length - 1].y - H : 0;
    if (overflow > 0) items.forEach((it) => (it.y -= overflow));
    return items;
  }, [model, H, y]);

  const indexAt = useCallback(
    (px) => {
      if (!model) return null;
      const ts = model.t0 + (px / (W || 1)) * (model.t1 - model.t0);
      let lo = 0;
      let hi = model.t.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (model.t[mid] < ts) lo = mid;
        else hi = mid;
      }
      return ts - model.t[lo] < model.t[hi] - ts ? lo : hi;
    },
    [model, W],
  );

  const onMove = (e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const px = e.clientX - box.left - M.left;
    if (px < -8 || px > W + 8) return setActive(null);
    setActive(indexAt(Math.max(0, Math.min(W, px))));
  };

  const onKey = (e) => {
    if (!model) return;
    const n = model.pts.length;
    const cur = active ?? n - 1;
    const next =
      e.key === 'ArrowRight' ? Math.min(n - 1, cur + 1)
        : e.key === 'ArrowLeft' ? Math.max(0, cur - 1)
          : e.key === 'Home' ? 0
            : e.key === 'End' ? n - 1
              : e.key === 'Escape' ? null
                : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setActive(next);
  };

  if (!model) {
    return <div ref={wrapRef} className="perf-chart perf-chart--empty" style={{ height }} />;
  }

  const p = active != null ? model.pts[active] : null;
  const ax = p ? x(model.t[active]) : 0;
  const tipLeft = p && ax > W * 0.62;
  const last = model.pts[model.pts.length - 1];

  return (
    <div ref={wrapRef} className={`perf-chart${drawn ? ' is-drawn' : ''}`} style={{ height }}>
      {width > 0 && (
        <svg
          ref={svgRef}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          tabIndex={0}
          aria-label={`Cumulative returns from ${dayLong(model.pts[0].d)} to ${dayLong(last.d)}: ${labels?.fund || 'Fund'} ${pctSigned(last.f)}, ${labels?.spy || 'S&P 500'} ${pctSigned(last.s)}, ${labels?.rut || 'Russell 2000'} ${pctSigned(last.r)}. Use the arrow keys to read individual points.`}
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          <defs>
            <linearGradient id={`g${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--perf-fund)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--perf-fund)" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`c${gradId}`}>
              <rect className="perf-reveal" x={-4} y={-M.top} width={W + M.right + 4} height={H + M.top + 8} />
            </clipPath>
          </defs>
          <g transform={`translate(${M.left},${M.top})`}>
            {model.ticks.map((v) => (
              <g key={v} transform={`translate(0,${y(v).toFixed(1)})`}>
                <line x2={W} className={v === 0 ? 'perf-axis-zero' : 'perf-grid'} />
                <text x={-10} dy="0.32em" textAnchor="end" className="perf-tick">
                  {tickLabel(v, model.step)}
                </text>
              </g>
            ))}
            {xTicks.map((tk) => (
              <text key={tk.t} x={x(tk.t)} y={H + 20} textAnchor="middle" className="perf-tick">
                {tk.label}
              </text>
            ))}

            <g clipPath={`url(#c${gradId})`}>
              {paths.area && <path d={paths.area} fill={`url(#g${gradId})`} className="perf-area" />}
              {['r', 's', 'f'].map((k) =>
                paths[k] ? (
                  <path key={k} d={paths[k]} className={`perf-line ${SERIES.find((s) => s.key === k).className}`} />
                ) : null,
              )}
              {granularity === 'monthly' &&
                model.pts.map((pt, i) =>
                  isNum(pt.f) && i > 0 ? (
                    <circle key={pt.d} cx={x(model.t[i])} cy={y(pt.f)} r={2.6} className="perf-dot perf-s-fund" />
                  ) : null,
                )}

              {endLabels.map((it) => (
                <text key={it.key} x={W + 10} y={it.y} dy="0.32em" className={`perf-endlabel ${it.className}`}>
                  {pctBr(it.value)}
                </text>
              ))}
            </g>

            {p && (
              <g className="perf-cursor">
                <line x1={ax} x2={ax} y1={0} y2={H} />
                {SERIES.map(({ key, className }) =>
                  isNum(p[key]) ? <circle key={key} cx={ax} cy={y(p[key])} r={4} className={className} /> : null,
                )}
              </g>
            )}
          </g>
        </svg>
      )}
      {p && (
        <div
          className="perf-tooltip"
          style={{
            left: M.left + ax + (tipLeft ? -14 : 14),
            top: M.top + 6,
            transform: tipLeft ? 'translateX(-100%)' : 'none',
          }}
          aria-hidden="true"
        >
          <div className="perf-tooltip__date">
            {granularity === 'monthly' && active > 0 ? `Month-end · ${dayLong(p.d)}` : active === 0 ? `Start · ${dayLong(p.d)}` : dayLong(p.d)}
          </div>
          {SERIES.map(({ key, className }) => (
            <div key={key} className="perf-tooltip__row">
              <span className={`perf-swatch ${className}`} />
              <span className="perf-tooltip__name">{labels?.[{ f: 'fund', s: 'spy', r: 'rut' }[key]]}</span>
              <span className="perf-tooltip__val">{pctSigned(p[key])}</span>
            </div>
          ))}
        </div>
      )}
      <p className="visually-hidden" aria-live="polite">
        {p ? `${dayLong(p.d)}: ${pctSigned(p.f)}, ${pctSigned(p.s)}, ${pctSigned(p.r)}` : ''}
      </p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   Calendar-year bars
   ═══════════════════════════════════════════════════════════════════════ */

export function YearBars({ years, labels, drawn = true }) {
  const [wrapRef, width] = useWidth();
  const compact = width && width < 520;
  const height = compact ? 250 : 330;
  const M = { top: 26, right: 8, bottom: 30, left: compact ? 40 : 48 };
  const W = Math.max(0, width - M.left - M.right);
  const H = Math.max(0, height - M.top - M.bottom);

  const rows = (years || []).filter((r) => SERIES.some((s) => isNum(r[s.key])));
  const vals = rows.flatMap((r) => SERIES.map((s) => r[s.key]).filter(isNum));
  const { ticks, step, lo, hi } = niceTicks(Math.min(0, ...vals), Math.max(0, ...vals), 4);
  const y = (v) => H - ((v - lo) / (hi - lo || 1)) * H;

  const group = rows.length ? W / rows.length : 0;
  const barW = Math.min(46, (group * 0.72) / 3);
  const gap = Math.min(8, barW * 0.22);

  return (
    <div ref={wrapRef} className={`perf-chart perf-bars${drawn ? ' is-drawn' : ''}`} style={{ height }}>
      {width > 0 && rows.length > 0 && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={rows
            .map((r) => `${r.y}: ${labels?.fund || 'Fund'} ${pctBr(r.f)}, ${labels?.spy || 'S&P 500'} ${pctBr(r.s)}, ${labels?.rut || 'Russell 2000'} ${pctBr(r.r)}`)
            .join('; ')}
        >
          <g transform={`translate(${M.left},${M.top})`}>
            {ticks.map((v) => (
              <g key={v} transform={`translate(0,${y(v).toFixed(1)})`}>
                <line x2={W} className={v === 0 ? 'perf-axis-zero' : 'perf-grid'} />
                <text x={-10} dy="0.32em" textAnchor="end" className="perf-tick">
                  {tickLabel(v, step)}
                </text>
              </g>
            ))}
            {rows.map((r, gi) => {
              const cx = group * gi + group / 2;
              const x0 = cx - (barW * 3 + gap * 2) / 2;
              return (
                <g key={r.y}>
                  {SERIES.map(({ key, className }, si) => {
                    const v = r[key];
                    if (!isNum(v)) return null;
                    const top = y(Math.max(0, v));
                    const h = Math.max(1, Math.abs(y(v) - y(0)));
                    const bx = x0 + si * (barW + gap);
                    return (
                      <g key={key}>
                        <rect
                          x={bx}
                          y={top}
                          width={barW}
                          height={h}
                          rx={3}
                          className={`perf-bar ${className}`}
                          style={{
                            transformOrigin: `${M.left + bx + barW / 2}px ${M.top + y(0)}px`,
                            transitionDelay: `${(gi * 3 + si) * 70}ms`,
                          }}
                        />
                        {barW >= 22 && (
                          <text
                            x={bx + barW / 2}
                            y={v >= 0 ? top - 7 : top + h + 14}
                            textAnchor="middle"
                            className={`perf-barlabel ${className}`}
                          >
                            {pctBr(v, 0)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                  <text x={cx} y={H + 20} textAnchor="middle" className="perf-tick perf-tick--strong">
                    {r.partial ? `${r.y}*` : r.y}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      )}
    </div>
  );
}

/** The key under a chart — the same marks the chart uses. */
export function Legend({ labels }) {
  return (
    <ul className="perf-legend">
      {SERIES.map(({ key, className }) => (
        <li key={key}>
          <span className={`perf-legend__mark ${className}`} aria-hidden="true" />
          {labels?.[{ f: 'fund', s: 'spy', r: 'rut' }[key]]}
        </li>
      ))}
    </ul>
  );
}
