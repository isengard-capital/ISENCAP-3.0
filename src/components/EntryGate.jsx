import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Ban, Check, FileText, Maximize2, ShieldCheck, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { disclaimer, gate, site } from '../content';
import { rich } from '../lib/rich';
import { IS_PREVIEW } from '../lib/env';
import { prefersReducedMotion } from '../lib/motion';
import Roll from './Roll';
import './EntryGate.css';

/* ──────────────────────────────────────────────────────────────────────────
   The gate — the night sky, blurred, with the steps laid over it the way
   prichard.hu lays out its menu and its contact form.

     Step 1  Notice & confirmation — the regulatory notice on the left; on
             the right a glass card with the full legal disclaimer (opens in
             a reading view), the Relevant Person confirmation and the
             gradient "Continue" pill
     Step 2  Residency — two glass cards to choose between: Non-U.S. and U.S.
     Enter   the blur clears and the page comes forward
     U.S.    the restricted notice and the redirect (gate.usRedirectUrl);
             "I selected this by mistake" goes back

   The rules are the current site's, unchanged: the checkbox must be ticked,
   residency must be chosen, the choice is remembered for the session,
   re-opened from the header / footer it is dismissible and starts on the
   residency step. Focus stays inside; Escape closes the reader, then (if
   allowed) the gate.
   ────────────────────────────────────────────────────────────────────────── */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';
const STEP_LABELS = gate.steps ?? ['Notice & confirmation', 'Residency'];
const READER_MS = 700;

export default function EntryGate({ initialStep = 0, initialResidency = null, dismissible = false, onAccept, onReveal, onClose }) {
  const [step, setStep] = useState(initialStep);
  const [residency, setResidency] = useState(initialResidency);
  const [restricted, setRestricted] = useState(false);
  const [agreed, setAgreed] = useState(dismissible || initialStep > 0);
  const [exiting, setExiting] = useState(false);
  const [reader, setReader] = useState('closed'); // closed | open | closing
  const [readLegal, setReadLegal] = useState(false);

  const uiRef = useRef(null);
  const titleRef = useRef(null);
  const readerRef = useRef(null);
  const readerBodyRef = useRef(null);
  const legalBtnRef = useRef(null);
  const progressRef = useRef(null);
  const readerState = useRef('closed');
  readerState.current = reader;
  const exitingRef = useRef(false);
  exitingRef.current = exiting;
  const sentRef = useRef(false);
  const firstRender = useRef(true);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);
  const later = (fn, ms) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };

  const openReader = () => setReader('open');

  const closeReader = useCallback((markRead = false) => {
    if (readerState.current !== 'open') return;
    if (markRead) setReadLegal(true);
    setReader('closing');
    window.setTimeout(() => {
      setReader('closed');
      legalBtnRef.current?.focus({ preventScroll: true });
    }, READER_MS);
  }, []);

  // focus trap, Escape, focus restore
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const onKey = (event) => {
      if (exitingRef.current) return;
      const inReader = readerState.current !== 'closed';
      if (event.key === 'Escape') {
        if (inReader) {
          event.preventDefault();
          closeReader();
          return;
        }
        if (dismissible) onClose?.();
        return;
      }
      const root = inReader ? readerRef.current : uiRef.current;
      if (event.key !== 'Tab' || !root) return;
      const nodes = [...root.querySelectorAll(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null || el.type === 'radio' || el.type === 'checkbox',
      );
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!root.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') previouslyFocused.focus({ preventScroll: true });
    };
  }, [dismissible, onClose, closeReader]);

  useEffect(() => {
    if (uiRef.current) uiRef.current.inert = reader !== 'closed' || !!exiting;
  }, [reader, exiting]);

  // reader opened: start at the top, focus it, track reading progress
  useEffect(() => {
    if (reader !== 'open') return undefined;
    const body = readerBodyRef.current;
    if (!body) return undefined;
    body.scrollTop = 0;
    readerRef.current?.querySelector('.reader__close')?.focus({ preventScroll: true });
    const onScroll = () => {
      const max = body.scrollHeight - body.clientHeight;
      const p = max > 0 ? body.scrollTop / max : 1;
      progressRef.current?.style.setProperty('--read', p.toFixed(4));
    };
    onScroll();
    body.addEventListener('scroll', onScroll, { passive: true });
    return () => body.removeEventListener('scroll', onScroll);
  }, [reader]);

  // new step: focus the heading
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      uiRef.current?.focus({ preventScroll: true });
      return;
    }
    titleRef.current?.focus({ preventScroll: true });
  }, [step, restricted]);

  /* U.S. person: redirect to gate.usRedirectUrl (preview builds stay put). */
  const sendOn = useCallback(() => {
    if (sentRef.current || IS_PREVIEW) return;
    sentRef.current = true;
    window.location.replace(gate.usRedirectUrl);
  }, []);

  const backFromRestricted = useCallback(() => {
    if (sentRef.current) return;
    setRestricted(false);
    setResidency(null);
  }, []);

  useEffect(() => {
    if (!restricted || IS_PREVIEW) return undefined;
    const id = window.setTimeout(sendOn, gate.redirectDelayMs);
    return () => window.clearTimeout(id);
  }, [restricted, sendOn]);

  /* the way in: the leaves part and slide away */
  const enter = () => {
    if (!agreed || exitingRef.current) return;
    setExiting(true);
    exitingRef.current = true;
    if (prefersReducedMotion()) {
      onReveal?.();
      later(() => onAccept?.(), 250);
      return;
    }
    later(() => onReveal?.(), 450);
    later(() => onAccept?.(), 1750);
  };

  const continueFromResidency = () => {
    if (residency === 'non-us') {
      enter();
      return;
    }
    if (residency === 'us') setRestricted(true);
  };

  const activeStep = restricted ? 1 : step;
  const stepKey = restricted ? 'restricted' : `s${step}`;
  const [usOpt, nonUsOpt] = [
    gate.residency.options.find((o) => o.value === 'us'),
    gate.residency.options.find((o) => o.value === 'non-us'),
  ];
  const choices = [nonUsOpt, usOpt].filter(Boolean);

  /* the title's last word in the gradient, as prichard.hu sets its headings */
  const lastWordGrad = (text) => {
    const t = String(text ?? '');
    const k = t.lastIndexOf(' ');
    if (k < 0) return <span className="grad">{t}</span>;
    return (
      <>
        {t.slice(0, k)} <span className="grad">{t.slice(k + 1)}</span>
      </>
    );
  };

  let body;
  if (restricted) {
    body = (
      <div className="gt__card gt__card--restricted">
        <span className="gt__icon" aria-hidden="true">
          <Ban />
        </span>
        <h2 id="gate-title" className="gt__title gt__title--sm" ref={titleRef} tabIndex={-1}>
          {gate.restricted.title}
        </h2>
        <p className="gt__lead">{gate.restricted.body}</p>
        <div className="gt__redirect" role="status">
          <div className="gt__progress" aria-hidden="true">
            <span style={{ animationDuration: `${gate.redirectDelayMs}ms` }} />
          </div>
          <p>
            {IS_PREVIEW
              ? `Preview build — the redirect to ${gate.usRedirectLabel} is switched off here.`
              : gate.restricted.departing ?? `Taking you to ${gate.usRedirectLabel}…`}
          </p>
        </div>
        <div className="gt__row">
          <button type="button" className="gt__back" onClick={backFromRestricted}>
            <ArrowLeft aria-hidden="true" />
            {gate.restricted.back}
          </button>
          <a className="btn btn--line btn--sm" href={gate.usRedirectUrl}>
            Go to {gate.usRedirectLabel}
          </a>
        </div>
      </div>
    );
  } else if (step === 0) {
    body = (
      <div className="gt__two">
        <div className="gt__intro">
          <span className="label">{STEP_LABELS[0]}</span>
          <h2 id="gate-title" className="gt__title" ref={titleRef} tabIndex={-1}>
            {lastWordGrad(gate.notice.title ?? gate.confirm.title)}
          </h2>
          <p className="gt__lead">{gate.notice.body}</p>
          {gate.notice.checklist?.length > 0 && (
            <div className="gt__checklist">
              <p>{gate.notice.checklistTitle}</p>
              <ul>
                {gate.notice.checklist.map((item) => (
                  <li key={item}>
                    <i aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="gt__card">
          <button
            ref={legalBtnRef}
            type="button"
            className={`gt__legal${readLegal ? ' is-read' : ''}`}
            onClick={openReader}
            aria-haspopup="dialog"
            aria-expanded={reader === 'open'}
          >
            <span className="gt__legal-icon" aria-hidden="true">
              {readLegal ? <Check /> : <FileText />}
            </span>
            <span className="gt__legal-label">
              {gate.confirm.showLegal}
              <small>
                {readLegal
                  ? gate.confirm.legalRead ?? 'Opened — you can read it again at any time'
                  : gate.confirm.legalHint ?? 'Opens the full disclaimer in a reading view'}
              </small>
            </span>
            <Maximize2 className="gt__legal-arrow" aria-hidden="true" />
          </button>

          <label className={`gt__check${agreed ? ' is-on' : ''}`}>
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span className="gt__box" aria-hidden="true">
              <Check />
            </span>
            <span className="gt__check-text">{gate.confirm.checkbox}</span>
          </label>

          <button type="button" className="btn btn--primary gt__go is-roll" disabled={!agreed} onClick={() => setStep(1)}>
            <Roll text={gate.notice.cta} />
            <ArrowUpRight aria-hidden="true" />
          </button>
          <p className="gt__hint" aria-hidden="true">
            {!agreed ? 'Tick the confirmation to continue' : ' '}
          </p>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="gt__res">
        <div className="gt__res-head">
          <span className="label">{STEP_LABELS[1]}</span>
          <h2 id="gate-title" className="gt__title gt__title--res" ref={titleRef} tabIndex={-1}>
            {lastWordGrad(gate.residency.title)}
          </h2>
          {gate.residency.body && <p className="gt__lead">{gate.residency.body}</p>}
        </div>
        <div className="gt__choices" role="radiogroup" aria-labelledby="gate-title">
          {choices.map((opt, i) => (
            <label key={opt.value} className={`gt__choice${residency === opt.value ? ' is-on' : ''}`}>
              <input type="radio" name="residency" value={opt.value} checked={residency === opt.value} onChange={() => setResidency(opt.value)} />
              <span className="gt__choice-top">
                <span className="gt__choice-no" aria-hidden="true">
                  {i === 0 ? 'A' : 'B'}
                </span>
                <span className="gt__radio" aria-hidden="true">
                  <Check />
                </span>
              </span>
              <span className="gt__choice-label">{opt.label}</span>
              <span className="gt__choice-text">{rich(opt.text)}</span>
            </label>
          ))}
        </div>
        <div className="gt__row gt__row--res">
          <button type="button" className="gt__back" onClick={() => setStep(0)}>
            <ArrowLeft aria-hidden="true" />
            Back
          </button>
          <span className="gt__hint" aria-hidden="true">
            {!residency ? 'Select an option to continue' : ''}
          </span>
          <button type="button" className="btn btn--primary gt__go gt__go--res is-roll" disabled={!residency} onClick={continueFromResidency}>
            <Roll text={residency === 'us' ? gate.residency.cta : gate.confirm.cta} />
            <ArrowUpRight aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`gt gt--${stepKey}${dismissible ? ' is-dismissible' : ''}${exiting ? ' is-opening' : ''}${reader !== 'closed' ? ' has-reader' : ''}`}>
      <span className="gt__veil" aria-hidden="true" />
      <p className="visually-hidden" role="status" aria-live="polite">
        {exiting ? gate.enteringHint ?? 'Entering the website…' : ''}
      </p>

      <div className="gt__ui" ref={uiRef} role="dialog" aria-modal="true" aria-labelledby="gate-title" tabIndex={-1} data-lenis-prevent>
        <header className="gt__bar">
          <BrandLogo className="gt__logo" title={site.brand} />
          <ol className="gt__steps" aria-label="Steps">
            {STEP_LABELS.map((label, i) => (
              <li
                key={label}
                className={`gt__step${i === activeStep ? ' is-active' : ''}${i < activeStep ? ' is-done' : ''}`}
                aria-current={i === activeStep ? 'step' : undefined}
              >
                <span className="gt__step-no">{i < activeStep ? <Check aria-hidden="true" /> : `0${i + 1}`}</span>
                <span className="gt__step-label">{label}</span>
              </li>
            ))}
          </ol>
          {dismissible ? (
            <button type="button" className="gt__close" onClick={onClose} aria-label="Close">
              <X aria-hidden="true" />
            </button>
          ) : (
            <span className="gt__fund">{site.fund}</span>
          )}
        </header>

        <section className="gt__body" key={stepKey}>
          {body}
        </section>

        <footer className="gt__foot">
          <span>{site.firm}</span>
          <span>{site.email}</span>
        </footer>
      </div>

      {reader !== 'closed' && (
        <div ref={readerRef} className={`reader is-${reader}`} role="dialog" aria-modal="true" aria-labelledby="reader-title">
          <div className="reader__bar">
            <div className="reader__brand">
              <BrandLogo className="reader__logo" decorative brush={false} />
              <span>
                <small>{disclaimer.eyebrow}</small>
                <strong id="reader-title">{rich(disclaimer.title)}</strong>
              </span>
            </div>
            <button type="button" className="reader__close" onClick={() => closeReader()} aria-label="Close the legal disclaimer">
              <X aria-hidden="true" />
            </button>
            <span className="reader__progress" ref={progressRef} aria-hidden="true" />
          </div>

          <div className="reader__body" ref={readerBodyRef} data-lenis-prevent tabIndex={-1}>
            <article className="reader__doc">
              <p className="reader__kicker">
                <ShieldCheck aria-hidden="true" />
                {site.fund} / {site.firm}
              </p>
              <h2 className="reader__title">{rich(disclaimer.title)}</h2>
              <p className="reader__lead">Please read the following carefully before entering the website.</p>
              <ol className="reader__list">
                {disclaimer.paragraphs.map((p, i) => (
                  <li key={p.slice(0, 24)} style={{ '--i': i }}>
                    <span className="reader__num" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <p>{p}</p>
                  </li>
                ))}
              </ol>
              <div className="reader__end">
                <button type="button" className="btn btn--primary reader__done" onClick={() => closeReader(true)}>
                  <Check aria-hidden="true" />
                  {gate.confirm.readerDone ?? 'I have read the disclaimer'}
                </button>
                <p>You will return to the investor confirmation.</p>
              </div>
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
