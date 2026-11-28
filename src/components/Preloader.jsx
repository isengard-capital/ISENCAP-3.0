import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion';
import { LOGO_TRANSFORM, TOWER } from './BrandLogo';
import './Preloader.css';

/* ──────────────────────────────────────────────────────────────────────────
   Preloader (as on prichard.hu): three streaks of light fly in and meet in
   the middle of the night sky, the Isengard tower lights up where they meet,
   and a thin line fills while the type loads. Then the dark lifts. Quick on
   a second visit in the same session, and with "reduce motion".
   ────────────────────────────────────────────────────────────────────────── */

const SEEN = 'isengard.v3.booted';
const seen = () => {
  try {
    return window.sessionStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
};
const remember = () => {
  try {
    window.sessionStorage.setItem(SEEN, '1');
  } catch {
    /* storage blocked — it simply plays again */
  }
};

export default function Preloader({ onDone }) {
  const [leaving, setLeaving] = useState(false);
  const [quick] = useState(() => seen() || prefersReducedMotion());
  const barRef = useRef(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const MIN = quick ? 450 : 2400;
    const t0 = performance.now();
    let fonts = false;
    let raf = 0;
    let timer = 0;
    (document.fonts?.ready || Promise.resolve()).then(() => {
      fonts = true;
    });
    const safety = window.setTimeout(() => {
      fonts = true;
    }, 4500);

    const loop = (now) => {
      const t = Math.min(1, (now - t0) / MIN);
      const eased = 1 - Math.pow(1 - t, 2.2);
      const p = Math.min(fonts ? 1 : 0.9, eased);
      barRef.current?.style.setProperty('--p', p.toFixed(4));
      if (p >= 1) {
        remember();
        setLeaving(true);
        timer = window.setTimeout(() => doneRef.current?.(), quick ? 350 : 900);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.clearTimeout(safety);
    };
  }, [quick]);

  return (
    <div className={`boot${quick ? ' is-quick' : ''}${leaving ? ' is-leaving' : ''}`} role="status" aria-live="polite">
      <span className="visually-hidden">Loading Isengard Capital</span>
      <div className="boot__stage" aria-hidden="true">
        <span className="boot__streak boot__streak--a" />
        <span className="boot__streak boot__streak--b" />
        <span className="boot__streak boot__streak--c" />
        <span className="boot__flash" />
        <svg className="boot__tower" viewBox="34 0 62 168">
          <g transform={LOGO_TRANSFORM}>
            <path d={TOWER} />
          </g>
        </svg>
      </div>
      <span className="boot__bar" ref={barRef} aria-hidden="true" />
      <span className="boot__name" aria-hidden="true">
        Isengard Capital
      </span>
    </div>
  );
}
