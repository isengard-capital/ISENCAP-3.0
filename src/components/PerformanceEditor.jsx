import { useCallback, useEffect, useRef, useState } from 'react';
import PerformanceAdmin from './PerformanceAdmin';

/* ──────────────────────────────────────────────────────────────────────────
   The Performance editor, opened from the "Update figures" button on the
   Performance section (administrators only) — same behaviour as the current
   site. Esc or the close button closes it; with unsaved changes it asks
   first. Every save is checked by the API.
   ────────────────────────────────────────────────────────────────────────── */

export default function PerformanceEditor({ onClose }) {
  const [dirty, setDirty] = useState(false);
  const sheetRef = useRef(null);

  const requestClose = useCallback(() => {
    if (dirty && !window.confirm('You have unsaved changes. Close without saving?')) return;
    onClose();
  }, [dirty, onClose]);

  useEffect(() => {
    const html = document.documentElement;
    const hadLock = html.classList.contains('is-locked');
    const previous = document.activeElement;
    html.classList.add('is-locked');
    sheetRef.current?.focus();
    return () => {
      if (!hadLock) html.classList.remove('is-locked');
      if (previous && typeof previous.focus === 'function') previous.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  return (
    <div className="perf-editor" role="dialog" aria-modal="true" aria-labelledby="perf-editor-title">
      <div className="perf-editor__scrim" onClick={requestClose} aria-hidden="true" />
      <div className="perf-editor__sheet" ref={sheetRef} tabIndex={-1} data-lenis-prevent>
        <header className="perf-editor__head">
          <div>
            <p className="perf-editor__kicker">Administrator</p>
            <h2 id="perf-editor-title">Performance figures</h2>
          </div>
          <button type="button" className="perf-editor__close" onClick={requestClose} aria-label="Close the editor">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="perf-editor__body">
          <PerformanceAdmin onDirtyChange={setDirty} />
        </div>
      </div>
    </div>
  );
}
