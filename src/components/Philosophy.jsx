import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { strategySection as philosophy } from '../sectionsContent';
import { paras, rich } from '../lib/rich';
import SectionHead from './SectionHead';
import './Philosophy.css';

/* ──────────────────────────────────────────────────────────────────────────
   Strategy (the #philosophy section — the address still works), as
   prichard.hu's "Featured details": the head on the left, round arrow
   buttons on the right, and the three pillars as cards in a row — the one in
   front sharp and lit, its neighbours turned away and dimmed on either side.
   Drag, swipe, the arrows or the arrow keys move between them.
   ────────────────────────────────────────────────────────────────────────── */

const NUMERALS = ['01', '02', '03'];

/* Small line drawings for each pillar — illustrations, not data. */
function PillarGraphic({ kind, id }) {
  const g = `pg-grad-${id}`;
  return (
    <svg className="pg" viewBox="0 0 320 110" aria-hidden="true">
      <defs>
        <linearGradient id={g} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="0.5" stopColor="#06b6d4" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <g className="pg__grid">
        {[22, 55, 88].map((y) => (
          <line key={y} x1="0" x2="320" y1={y} y2={y} />
        ))}
      </g>

      {kind === 'growth' && (
        <>
          <path className="pg__area" d="M4 96 C80 96 120 92 160 72 S250 20 316 12 L316 108 L4 108Z" />
          <path className="pg__line" stroke={`url(#${g})`} d="M4 96 C80 96 120 92 160 72 S250 20 316 12" pathLength="1" />
          <circle className="pg__end" cx="316" cy="12" r="4" />
        </>
      )}

      {kind === 'recovery' && (
        <>
          <line className="pg__mark" x1="160" x2="160" y1="6" y2="104" />
          <path className="pg__line" stroke={`url(#${g})`} d="M4 18 C50 16 72 28 100 56 S140 92 160 90" pathLength="1" />
          <path className="pg__dash" d="M160 90 C212 89 252 70 316 54" />
          <path className="pg__dash pg__dash--faint" d="M160 90 C220 92 262 88 316 84" />
          <path className="pg__line pg__line--late" stroke={`url(#${g})`} d="M160 90 C202 86 240 44 316 16" pathLength="1" />
          <circle className="pg__end" cx="160" cy="90" r="4" />
        </>
      )}

      {kind === 'payoff' && (
        <>
          <line className="pg__axis" x1="0" x2="320" y1="70" y2="70" />
          <line className="pg__mark" x1="150" x2="150" y1="6" y2="104" />
          <path className="pg__loss" d="M4 70 L4 84 L136 84 Q150 84 160 77 L176 70Z" />
          <path className="pg__area" d="M176 70 L316 12 L316 70Z" />
          <path className="pg__line" stroke={`url(#${g})`} d="M4 84 L136 84 Q150 84 160 77 L316 12" pathLength="1" />
          <circle className="pg__end" cx="316" cy="12" r="4" />
        </>
      )}
    </svg>
  );
}

function Pillar({ p, i, offset, onPick }) {
  const front = offset === 0;
  return (
    <li
      className={`pcard${front ? ' is-active' : ''}`}
      style={{ '--o': offset, '--a': Math.abs(offset) }}
      aria-roledescription="slide"
      aria-label={`${i + 1} of 3: ${p.title}`}
      aria-hidden={front ? undefined : 'true'}
      onClick={front ? undefined : onPick}
    >
      <div className="pcard__side">
        <p className="pcard__top">
          <span className="pcard__no grad">{NUMERALS[i]}</span>
          <span className="pcard__plate">{p.plate}</span>
        </p>
        <h3 className="pcard__title">{rich(p.title)}</h3>
        <p className="pcard__lede">{rich(p.lede)}</p>
        <PillarGraphic kind={p.graphic} id={i} />
        <ul className="pcard__tags">
          {p.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      <div className="pcard__body">{paras(p.body, 'pcard__p')}</div>
    </li>
  );
}

export default function Philosophy() {
  const pillars = philosophy.pillars;
  const n = pillars.length;
  const [active, setActive] = useState(0);
  const viewRef = useRef(null);
  const trackRef = useRef(null);

  const go = useCallback((i) => setActive(Math.max(0, Math.min(n - 1, i))), [n]);

  // drag / swipe
  useEffect(() => {
    const view = viewRef.current;
    const track = trackRef.current;
    if (!view || !track) return undefined;
    let x0 = null;
    let dx = 0;
    let id = null;
    const width = () => (track.querySelector('.pcard')?.offsetWidth || 800) * 0.75;
    const down = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      x0 = e.clientX;
      dx = 0;
      id = e.pointerId;
    };
    const move = (e) => {
      if (x0 === null || e.pointerId !== id) return;
      dx = e.clientX - x0;
      if (Math.abs(dx) > 6) {
        track.classList.add('is-dragging');
        track.style.setProperty('--drag', (dx / width()).toFixed(3));
      }
    };
    const up = () => {
      if (x0 === null) return;
      const moved = dx;
      x0 = null;
      track.classList.remove('is-dragging');
      track.style.setProperty('--drag', '0');
      if (Math.abs(moved) > 60) setActive((a) => Math.max(0, Math.min(n - 1, a + (moved < 0 ? 1 : -1))));
    };
    view.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      view.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [n]);

  const onKey = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(active - 1);
    }
  };

  return (
    <section id="philosophy" className="strat sec" aria-labelledby="philosophy-title">
      <div className="container strat__top">
        <SectionHead id="philosophy-title" lines={['Investment', 'strategy']} sub={philosophy.title} intro={philosophy.intro} />
        <div className="strat__arrows">
          <button type="button" className="strat__arrow" aria-label="Previous pillar" disabled={active === 0} onClick={() => go(active - 1)}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <button type="button" className="strat__arrow" aria-label="Next pillar" disabled={active === n - 1} onClick={() => go(active + 1)}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="strat__view"
        ref={viewRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={philosophy.title.replace(/\*/g, '')}
        tabIndex={0}
        onKeyDown={onKey}
      >
        <ol className="strat__track" ref={trackRef} aria-live="polite">
          {pillars.map((p, i) => (
            <Pillar key={p.title} p={p} i={i} offset={i - active} onPick={() => go(i)} />
          ))}
        </ol>
      </div>

      <div className="container strat__foot">
        <ol className="strat__pager">
          {pillars.map((p, i) => (
            <li key={p.plate}>
              <button type="button" className={i === active ? 'is-active' : ''} aria-current={i === active ? 'true' : undefined} onClick={() => go(i)}>
                <span>{NUMERALS[i]}</span>
                {p.plate}
              </button>
            </li>
          ))}
        </ol>
        <p className="strat__roof">
          <span className="divider" aria-hidden="true">
            <span />
          </span>
          {philosophy.roofText}
        </p>
      </div>
    </section>
  );
}
