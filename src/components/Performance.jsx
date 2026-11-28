import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { PenLine } from 'lucide-react';
import PerformancePanel from './PerformancePanel';
import { useAuth } from '../context/AuthContext';
import { useInView } from '../hooks/useInView';
import { performance as section } from '../sectionsContent';
import copy from '../performanceContent';
import snapshot from '../performanceSnapshot.json';
import { getPerformance, readCachedPerformance } from '../services/performanceService';
import SectionHead from './SectionHead';
import './Performance.css';

// Only an administrator ever opens the editor, so visitors never download it.
const PerformanceEditor = lazy(() => import('./PerformanceEditor'));

/* ──────────────────────────────────────────────────────────────────────────
   Performance — two panels, the fund since inception (unaudited) and the
   segregated mandate (audited), never merged. Same data path as the current
   site: GET /api/performance; if the API cannot be reached, the last figures
   this browser saw, then the snapshot bundled with the build. An
   administrator gets "Update figures", which opens the editor.
   ────────────────────────────────────────────────────────────────────────── */

function DrawOnce({ children }) {
  const [ref, inView] = useInView({ once: true });
  return (
    <div ref={ref} className={`perf-reveal-wrap${inView ? ' is-in' : ''}`}>
      {children(inView)}
    </div>
  );
}

export default function Performance() {
  const { isAuthenticated, isAdmin, isReady } = useAuth();
  const [editing, setEditing] = useState(false);
  const [panels, setPanels] = useState(() => readCachedPerformance()?.panels || null);
  const [state, setState] = useState('loading'); // loading | ready | stale | error

  const load = useCallback(async () => {
    setState((s) => (s === 'ready' ? s : 'loading'));
    try {
      const data = await getPerformance();
      setPanels(data.panels || {});
      setState('ready');
    } catch {
      const fallback = readCachedPerformance()?.panels;
      const usable = fallback && Object.keys(fallback).length ? fallback : snapshot.panels;
      setPanels((cur) => (cur && Object.keys(cur).length ? cur : usable));
      setState('stale');
    }
  }, []);

  // load once the session is settled, and again on sign-in / sign-out
  useEffect(() => {
    if (isReady) load();
  }, [isReady, isAuthenticated, load]);

  const closeEditor = useCallback(() => {
    setEditing(false);
    load();
  }, [load]);

  const fundPanel = panels?.fund;
  const team = panels?.team;

  return (
    <section id="performance" className="sec perf-section" aria-labelledby="performance-title" tabIndex={-1}>
      <div className="container">
        <div className="perf-section__head">
          <SectionHead id="performance-title" lines={['Track', 'record']} sub={copy.intro || section.intro} />
          {isAdmin && (
            <button type="button" className="btn btn--line btn--sm perf-edit" onClick={() => setEditing(true)}>
              <PenLine aria-hidden="true" />
              {copy.edit}
            </button>
          )}
        </div>

        {!panels && state === 'loading' && (
          <div className="perf-skeleton" aria-busy="true" aria-live="polite">
            <span className="visually-hidden">{copy.loading}</span>
            <div />
            <div />
          </div>
        )}

        {!panels && state !== 'loading' && (
          <div className="perf-error" role="alert">
            <p>{copy.error}</p>
            <button type="button" className="btn btn--line btn--sm" onClick={load}>
              {copy.retry}
            </button>
          </div>
        )}

        {panels && (
          <div className="perf-panels">
            {state === 'stale' && (
              <p className="perf-stale" role="status">
                {copy.stale}{' '}
                <button type="button" onClick={load}>
                  {copy.retry}
                </button>
              </p>
            )}

            {fundPanel && (
              <DrawOnce>{(inView) => <PerformancePanel id="perf-fund" index="01" panel={fundPanel} drawn={inView} />}</DrawOnce>
            )}

            {team && (
              <DrawOnce>{(inView) => <PerformancePanel id="perf-team" index="02" panel={team} drawn={inView} />}</DrawOnce>
            )}
          </div>
        )}
      </div>

      {editing && isAdmin && (
        <Suspense fallback={null}>
          <PerformanceEditor onClose={closeEditor} />
        </Suspense>
      )}
    </section>
  );
}
