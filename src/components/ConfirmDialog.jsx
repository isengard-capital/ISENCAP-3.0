import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import './ConfirmDialog.css';

/* ──────────────────────────────────────────────────────────────────────────
   Confirmation dialog — "are you sure?" in the site's own clothes (same
   behaviour as the current site; new styling in ConfirmDialog.css).

       const confirm = useConfirm();
       const ok = await confirm({ title, body, detail, confirmLabel, cancelLabel });

   The provider sits at the root (App.jsx) so the dialog renders above both
   the site and the portal, never inside whatever is being confirmed.
   ────────────────────────────────────────────────────────────────────────── */

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [options, setOptions] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback(
    (opts = {}) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setOptions(opts);
      }),
    [],
  );

  const settle = useCallback((answer) => {
    const resolve = resolver.current;
    resolver.current = null;
    setOptions(null);
    if (resolve) resolve(answer);
  }, []);

  const value = useMemo(() => ({ confirm }), [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {options && <ConfirmDialog {...options} onSettle={settle} />}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside <ConfirmProvider> (see src/App.jsx).');
  return ctx.confirm;
}

function ConfirmDialog({
  title = 'Are you sure?',
  body,
  detail,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger', // 'danger' | 'accent'
  icon: Icon = AlertTriangle,
  focus, // 'confirm' | 'cancel'
  onSettle,
}) {
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const opener = useRef(null);

  // put focus back where it was when the dialog closes
  useEffect(() => {
    opener.current = document.activeElement;
    return () => {
      const el = opener.current;
      if (el && typeof el.focus === 'function' && document.contains(el)) {
        el.focus({ preventScroll: true });
      }
    };
  }, []);

  // irreversible → focus lands on Cancel, so a stray Enter cannot confirm
  useEffect(() => {
    const wanted = focus || (tone === 'danger' ? 'cancel' : 'confirm');
    const el = wanted === 'confirm' ? confirmRef.current : cancelRef.current;
    el?.focus({ preventScroll: true });
  }, [focus, tone]);

  // hold the page still underneath — unless something else already is
  useEffect(() => {
    const html = document.documentElement;
    const wasLocked = html.classList.contains('is-locked');
    if (!wasLocked) html.classList.add('is-locked');
    return () => {
      if (!wasLocked) html.classList.remove('is-locked');
    };
  }, []);

  // Escape cancels; Tab cycles between the two buttons
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onSettle(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const stops = [cancelRef.current, confirmRef.current].filter(Boolean);
      if (stops.length < 2) return;
      const [first, last] = [stops[0], stops[stops.length - 1]];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onSettle]);

  return (
    <div className="confirm" data-lenis-prevent>
      <button
        type="button"
        className="confirm__backdrop"
        onClick={() => onSettle(false)}
        aria-label={cancelLabel}
        tabIndex={-1}
      />

      <div
        className={`confirm__card confirm__card--${tone}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={body ? 'confirm-body' : undefined}
      >
        <span className="confirm__icon" aria-hidden="true">
          <Icon />
        </span>

        <h2 className="confirm__title" id="confirm-title">
          {title}
        </h2>

        {body && (
          <p className="confirm__body" id="confirm-body">
            {body}
          </p>
        )}

        {detail && <p className="confirm__detail">{detail}</p>}

        <div className="confirm__actions">
          <button type="button" ref={cancelRef} className="confirm__btn confirm__btn--ghost" onClick={() => onSettle(false)}>
            {cancelLabel}
          </button>
          <button type="button" ref={confirmRef} className="confirm__btn confirm__btn--go" onClick={() => onSettle(true)}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmProvider;
