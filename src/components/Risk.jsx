import { useId } from 'react';
import { risk } from '../content';
import { paras } from '../lib/rich';
import { useInView } from '../hooks/useInView';
import SectionHead from './SectionHead';
import './Risk.css';

/* ──────────────────────────────────────────────────────────────────────────
   Risk management — three glass cards, each with an instrument drawn in the
   cyan → violet gradient: two dials and a full ring for the limits, volume
   bars under a ceiling for liquidity, and the quarterly cycle of due
   diligence. Every figure comes from content.js.
   ────────────────────────────────────────────────────────────────────────── */

const TICKS = 60;

function Gauge({ value, text, label, on, index }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const complete = value == null;
  const fill = complete ? 100 : value;
  return (
    <figure className={`gauge${complete ? ' gauge--complete' : ''}`} style={{ '--v': on ? fill : 0, '--d': `${index * 160}ms` }}>
      <div className="gauge__dial">
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#06b6d4" />
              <stop offset="1" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          {Array.from({ length: TICKS }, (_, i) => {
            const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
            const r1 = 72;
            const r2 = i % 5 === 0 ? 78 : 75;
            return (
              <line
                key={i}
                className={`gauge__tick${on && (i / TICKS) * 100 < fill ? ' is-on' : ''}`}
                x1={80 + r1 * Math.cos(a)}
                y1={80 + r1 * Math.sin(a)}
                x2={80 + r2 * Math.cos(a)}
                y2={80 + r2 * Math.sin(a)}
                style={{ '--i': i }}
              />
            );
          })}
          <circle className="gauge__track" cx="80" cy="80" r="60" />
          <circle className="gauge__value" cx="80" cy="80" r="60" pathLength="100" stroke={`url(#${uid}-g)`} />
        </svg>
        {complete ? (
          <span className="gauge__num gauge__num--word">{text}</span>
        ) : (
          <span className="gauge__num">
            <small>Max</small>
            {value}%
          </span>
        )}
      </div>
      <figcaption className="gauge__label">{label}</figcaption>
    </figure>
  );
}

const VOLUME = [0.46, 0.62, 0.4, 0.74, 0.58, 0.9, 0.52, 0.68, 0.44, 0.8, 0.6, 0.72, 0.5, 0.86, 0.64, 0.78];
const QUARTERS = [...(risk.story?.scene?.quarters || ['Q1', 'Q2', 'Q3', 'Q4']), (risk.story?.scene?.quarters || ['Q1'])[0]];

export default function Risk() {
  const { diversification: d, liquidity: l, diligence: g } = risk;
  const [divRef, divOn] = useInView({ once: true });
  const [liqRef, liqOn] = useInView({ once: true });
  const [dilRef, dilOn] = useInView({ once: true });

  return (
    <section id="risk" className="sec risk" aria-labelledby="risk-title">
      <div className="container">
        <SectionHead id="risk-title" lines={['Risk', 'management']} sub={risk.title} intro={risk.intro} />

        <div className="risk__grid">
          <article className={`instr instr--div${divOn ? ' is-on' : ''}`} ref={divRef}>
            <header className="instr__head">
              <span className="instr__k">{risk.story?.kickers?.[0]}</span>
              <h3 className="instr__title">{d.title}</h3>
            </header>
            <div className="gauges">
              {d.gauges.map((gauge, i) => (
                <Gauge key={gauge.label} {...gauge} on={divOn} index={i} />
              ))}
            </div>
            <div className="instr__copy">{paras(d.text, 'instr__p')}</div>
          </article>

          <article className={`instr instr--liq${liqOn ? ' is-on' : ''}`} ref={liqRef}>
            <header className="instr__head">
              <span className="instr__k">{risk.story?.kickers?.[1]}</span>
              <h3 className="instr__title">{l.title}</h3>
            </header>
            <div className="volume" aria-hidden="true">
              <span className="volume__metric">{l.metric}</span>
              <div className="volume__bars">
                {VOLUME.map((h, i) => (
                  <span key={i} className="volume__bar" style={{ '--h': h, '--i': i }} />
                ))}
                <span className="volume__limit">
                  <span>{risk.story?.scene?.liquidity}</span>
                </span>
              </div>
            </div>
            <div className="instr__copy">{paras(l.text, 'instr__p')}</div>
          </article>

          <article className={`instr instr--dil${dilOn ? ' is-on' : ''}`} ref={dilRef}>
            <header className="instr__head">
              <span className="instr__k">{risk.story?.kickers?.[2]}</span>
              <h3 className="instr__title">{g.title}</h3>
            </header>
            <div className="quarters" aria-hidden="true">
              <span className="quarters__metric">{g.metric}</span>
              <ol className="quarters__line">
                {QUARTERS.map((q, i) => (
                  <li key={i} className={i === QUARTERS.length - 1 ? 'is-now' : ''} style={{ '--i': i }}>
                    <span className="quarters__dot" />
                    {q}
                  </li>
                ))}
              </ol>
            </div>
            <div className="instr__copy">{paras(g.text, 'instr__p')}</div>
          </article>
        </div>
      </div>
    </section>
  );
}
