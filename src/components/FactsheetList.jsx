import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ChevronDown,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { portal } from '../portalContent';
import { downloadFactsheet, listFactsheets, viewFactsheet } from '../services/factsheetService';

/* ──────────────────────────────────────────────────────────────────────────
   FactsheetList — every published factsheet, one collapsible section per
   year, newest first (same behaviour as the current site). The newest year
   opens on arrival; after that the visitor's choice stands. Each row offers
   exactly two actions — open it, or save a copy — both through an
   authenticated request, so the PDF is never a shareable URL.
   ────────────────────────────────────────────────────────────────────────── */

const t = portal.list;

export function formatSize(bytes) {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatDate(value) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function FactsheetList({ refreshKey = 0, onError }) {
  const [rows, setRows] = useState([]);
  const [phase, setPhase] = useState('loading'); // loading | ready | error
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState({});
  const [openYears, setOpenYears] = useState(() => new Set());
  const primed = useRef(false);

  const load = useCallback(async () => {
    setPhase('loading');
    setError(null);
    try {
      const data = await listFactsheets();
      setRows(data.factsheets || []);
      setPhase('ready');
    } catch (err) {
      if (err.code === 'SESSION_EXPIRED' || err.code === 'ACCOUNT_DISABLED') return;
      setError(err.message);
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const act = async (row, kind) => {
    setBusy((b) => ({ ...b, [row.id]: kind }));
    try {
      if (kind === 'view') await viewFactsheet(row.id);
      else await downloadFactsheet(row.id, `Isengard-Factsheet-${row.periodYear}-${String(row.periodMonth).padStart(2, '0')}.pdf`);
    } catch (err) {
      if (err.code !== 'SESSION_EXPIRED' && err.code !== 'ACCOUNT_DISABLED') {
        if (onError) onError(err.message);
        else setError(err.message);
      }
    } finally {
      setBusy((b) => {
        const next = { ...b };
        delete next[row.id];
        return next;
      });
    }
  };

  const years = useMemo(() => {
    const byYear = new Map();
    [...rows]
      .sort((a, b) => b.periodYear - a.periodYear || b.periodMonth - a.periodMonth)
      .forEach((row) => {
        if (!byYear.has(row.periodYear)) byYear.set(row.periodYear, []);
        byYear.get(row.periodYear).push(row);
      });
    return [...byYear.entries()];
  }, [rows]);

  const newestId = years[0]?.[1]?.[0]?.id;

  useEffect(() => {
    if (primed.current || !years.length) return;
    primed.current = true;
    setOpenYears(new Set([years[0][0]]));
  }, [years]);

  const toggleYear = (year) =>
    setOpenYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });

  if (phase === 'loading') {
    return (
      <div className="fs-state" role="status">
        <Loader2 className="fs-state__spin" aria-hidden="true" />
        <p>{t.loading}</p>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="fs-state fs-state--error" role="alert">
        <AlertCircle aria-hidden="true" />
        <p>{error}</p>
        <button type="button" className="btn btn--line btn--sm" onClick={load}>
          <RefreshCw aria-hidden="true" />
          {t.retry}
        </button>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="fs-state">
        <FileText aria-hidden="true" />
        <p>{t.empty}</p>
        <p className="fs-state__hint">{t.emptyHint}</p>
      </div>
    );
  }

  return (
    <div className="fs-list">
      {error && (
        <p className="fs-alert" role="alert">
          <AlertCircle aria-hidden="true" />
          <span>{error}</span>
          <button type="button" className="fs-alert__close" onClick={() => setError(null)} aria-label="Dismiss">
            <X aria-hidden="true" />
          </button>
        </p>
      )}

      {years.map(([year, items]) => {
        const open = openYears.has(year);
        return (
          <section className={`fs-year${open ? ' is-open' : ''}`} key={year}>
            <h3 className="fs-year__head">
              <button
                type="button"
                id={`fs-year-${year}`}
                className="fs-year__toggle"
                aria-expanded={open}
                aria-controls={`fs-panel-${year}`}
                onClick={() => toggleYear(year)}
              >
                <span className="fs-year__label">{year}</span>
                <span className="fs-year__count">
                  {items.length} {items.length === 1 ? 'factsheet' : 'factsheets'}
                </span>
                <ChevronDown className="fs-year__chevron" aria-hidden="true" />
              </button>
            </h3>

            <div
              className="fs-year__panel"
              id={`fs-panel-${year}`}
              role="region"
              aria-labelledby={`fs-year-${year}`}
              inert={!open}
            >
              <div className="fs-year__panelinner">
                <ul className="fs-year__rows">
                  {items.map((row) => {
                    const state = busy[row.id];
                    return (
                      <li className="fs-row" key={row.id}>
                        <span className="fs-row__icon" aria-hidden="true">
                          <span className="fs-row__mon">{MONTH_SHORT[(Number(row.periodMonth) || 1) - 1]}</span>
                          <FileText />
                        </span>

                        <div className="fs-row__main">
                          <p className="fs-row__period">
                            {row.periodLabel}
                            {row.id === newestId && <span className="fs-row__tag">{t.latest}</span>}
                            {row.published === false && <span className="fs-row__tag fs-row__tag--draft">{t.draft}</span>}
                          </p>
                          <p className="fs-row__meta">{formatDate(row.createdAt)}</p>
                          {row.notes && <p className="fs-row__note">{row.notes}</p>}
                        </div>

                        <div className="fs-row__actions">
                          <button type="button" className="fs-row__btn" onClick={() => act(row, 'view')} disabled={!!state}>
                            {state === 'view' ? <Loader2 className="fs-row__spin" aria-hidden="true" /> : <Eye aria-hidden="true" />}
                            <span>{state === 'view' ? t.opening : t.view}</span>
                          </button>
                          <button
                            type="button"
                            className="fs-row__btn fs-row__btn--primary"
                            onClick={() => act(row, 'download')}
                            disabled={!!state}
                          >
                            {state === 'download' ? (
                              <Loader2 className="fs-row__spin" aria-hidden="true" />
                            ) : (
                              <ArrowDownToLine aria-hidden="true" />
                            )}
                            <span>{state === 'download' ? t.downloading : t.download}</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
