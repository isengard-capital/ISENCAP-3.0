import { useEffect, useRef, useState } from 'react';
import { processSection } from '../sectionsContent';
import processSteps from '../processContent';
import { rich } from '../lib/rich';
import { useStoryMode } from '../hooks/useMediaQuery';
import { useScrub, clamp01, smooth } from '../hooks/useScrub';
import { LOGO_TRANSFORM, TOWER } from './BrandLogo';
import SectionHead from './SectionHead';
import './Process.css';

/* ──────────────────────────────────────────────────────────────────────────
   Investment process, as prichard.hu's "Innovative design": the head and the
   stage you are on stay on the left while a tilted phone on the right scrolls
   through the seven stages — the number of companies left falling from
   c.20,000 to a portfolio of 15–30. Each stage holds for a moment, then the
   screen glides on to the next. Phones and "reduce motion" get the stages as
   a simple list.
   ────────────────────────────────────────────────────────────────────────── */

const pad = (n) => String(n).padStart(2, '0');

function useDubaiTime() {
  const make = () => {
    try {
      return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    } catch {
      return '';
    }
  };
  const [t, setT] = useState(make);
  useEffect(() => {
    const id = window.setInterval(() => setT(make()), 20000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

/* one stage, as a page of the phone's screen — or as a card in the list */
function Stage({ s, i, n, as: Tag = 'li', className = '' }) {
  return (
    <Tag className={`stage ${className}`}>
      <p className="stage__no">
        <span>{pad(i + 1)}</span> / {pad(n)} · {s.kicker}
      </p>
      <p className="stage__metric">
        <span className="stage__value grad">{s.metric}</span>
        <span className="stage__unit">{s.metricLabel}</span>
      </p>
      <h3 className="stage__title">{rich(s.title)}</h3>
      <p className="stage__text">{s.text}</p>
      <ul className="stage__chips">
        {s.hud.map((chip) => (
          <li key={chip}>{chip}</li>
        ))}
      </ul>
      <div className="stage__funnel" aria-hidden="true">
        <span style={{ width: s.width }} />
      </div>
    </Tag>
  );
}

function ProcessStory({ steps }) {
  const rootRef = useRef(null);
  const screenRef = useRef(null);
  const phoneRef = useRef(null);
  const n = steps.length;
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const time = useDubaiTime();

  const [, jump] = useScrub(rootRef, n, (p) => {
    // each stage holds, then the screen glides to the next
    const s = p * (n - 1);
    const i = Math.min(n - 2, Math.floor(s));
    const t = s - i;
    const pos = i + smooth(clamp01((t - 0.5) / 0.5));
    if (screenRef.current) screenRef.current.style.transform = `translate3d(0, ${(-pos * 100).toFixed(3)}%, 0)`;
    if (phoneRef.current) {
      phoneRef.current.style.setProperty('--ry', `${(-22 + p * 12).toFixed(2)}deg`);
      phoneRef.current.style.setProperty('--rz', `${(4 - p * 3).toFixed(2)}deg`);
    }
    const a = Math.round(pos);
    if (a !== activeRef.current) {
      activeRef.current = a;
      setActive(a);
    }
  });

  return (
    <div className="proc__pin" ref={rootRef} style={{ '--n': n }}>
      <div className="proc__sticky container">
        <div className="proc__copy">
          <SectionHead id="process-title" lines={['Investment', 'process']} sub={processSection.title} intro={processSection.intro} />
          <p className="proc__note">
            <i aria-hidden="true" />
            {processSection.note}
          </p>
          <div className="proc__now" aria-live="polite">
            <p className="proc__count">
              <span>{pad(active + 1)}</span> / {pad(n)}
            </p>
            <p className="proc__name">{steps[active].kicker}</p>
            <ol className="proc__dots">
              {steps.map((s, i) => (
                <li key={s.short}>
                  <button
                    type="button"
                    className={i === active ? 'is-active' : i < active ? 'is-done' : ''}
                    aria-label={`Stage ${i + 1}: ${s.kicker}`}
                    aria-current={i === active ? 'step' : undefined}
                    onClick={() => jump(i)}
                  />
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="proc__stage" aria-hidden="true">
          <div className="phone" ref={phoneRef}>
            <div className="phone__body">
              <div className="phone__screen">
                <div className="phone__status">
                  <span>{time}</span>
                  <span className="phone__island" />
                  <span className="phone__icons">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
                <div className="phone__app">
                  <svg className="phone__mark" viewBox="34 0 62 168">
                    <g transform={LOGO_TRANSFORM}>
                      <path d={TOWER} />
                    </g>
                  </svg>
                  <span>Investment process</span>
                </div>
                <div className="phone__viewport">
                  <ol className="phone__pages" ref={screenRef}>
                    {steps.map((s, i) => (
                      <Stage key={s.short} s={s} i={i} n={n} className="stage--page" />
                    ))}
                  </ol>
                </div>
                <span className="phone__home" />
              </div>
            </div>
            <span className="phone__shadow" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProcessList({ steps }) {
  const n = steps.length;
  return (
    <div className="container proc__stack">
      <SectionHead id="process-title" lines={['Investment', 'process']} sub={processSection.title} intro={processSection.intro} />
      <p className="proc__note">
        <i aria-hidden="true" />
        {processSection.note}
      </p>
      <ol className="proc__list">
        {steps.map((s, i) => (
          <Stage key={s.short} s={s} i={i} n={n} className="stage--card" />
        ))}
      </ol>
    </div>
  );
}

export default function Process() {
  const story = useStoryMode();
  return (
    <section id="process" className={`proc${story ? ' proc--story' : ''}`} aria-labelledby="process-title">
      {story ? <ProcessStory steps={processSteps} /> : <ProcessList steps={processSteps} />}
    </section>
  );
}
