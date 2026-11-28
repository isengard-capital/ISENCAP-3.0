import { ArrowUpRight } from 'lucide-react';
import { fund } from '../content';
import { fundSection } from '../sectionsContent';
import { useInView } from '../hooks/useInView';
import { LOGO_TRANSFORM, TOWER } from './BrandLogo';
import Roll from './Roll';
import SectionHead from './SectionHead';
import './Fund.css';

/* ──────────────────────────────────────────────────────────────────────────
   The Fund — the head, the regulator's badge and a gradient button on the
   left with the fund's seal turning slowly beneath; the fund facts on the
   right in a glass card, row by row.
   ────────────────────────────────────────────────────────────────────────── */

const TAU = Math.PI * 2;

function polar(fn, steps = 720) {
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const [x, y] = fn((i / steps) * TAU);
    d += `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`;
  }
  return `${d}Z`;
}

// interlaced waves in a band, and a rosette inside it
const BAND = Array.from({ length: 6 }, (_, k) =>
  polar((t) => {
    const r = 58 + 7 * Math.sin(14 * t + (k * TAU) / 18) + 1.6 * Math.sin(42 * t);
    return [100 + r * Math.cos(t), 100 + r * Math.sin(t)];
  }),
);
const ROSETTE = Array.from({ length: 4 }, (_, k) =>
  polar((t) => {
    const r = 27 + 9 * Math.cos(9 * t + (k * TAU) / 36);
    return [100 + r * Math.cos(t), 100 + r * Math.sin(t)];
  }),
);

function Seal({ text }) {
  const ring = `${text} · ${text} · `;
  return (
    <figure className="seal" aria-label={text}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <path id="seal-ring" d="M100,100 m-84,0 a84,84 0 1,1 168,0 a84,84 0 1,1 -168,0" />
          <linearGradient id="seal-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#06b6d4" />
            <stop offset="0.5" stopColor="#2563eb" />
            <stop offset="1" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        <circle className="seal__edge" cx="100" cy="100" r="97" />
        <circle className="seal__edge seal__edge--in" cx="100" cy="100" r="72" />
        <g className="seal__text">
          <text>
            <textPath href="#seal-ring" startOffset="0">
              {ring}
            </textPath>
          </text>
        </g>
        <g className="seal__band">
          {BAND.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g className="seal__rosette">
          {ROSETTE.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g transform="translate(100 102) scale(0.2) translate(-64 -84)">
          <g transform={LOGO_TRANSFORM} className="seal__tower">
            <path d={TOWER} />
          </g>
        </g>
      </svg>
    </figure>
  );
}

export default function Fund() {
  const [ref, inView] = useInView({ once: true });
  return (
    <section id="fund" className="sec fund" aria-labelledby="fund-title">
      <div className="container fund__grid">
        <div className="fund__intro">
          <SectionHead id="fund-title" lines={['Flagship', 'fund']} sub={fundSection.title} intro={fundSection.intro} />
          <p className="fund__badge">
            <i aria-hidden="true" />
            {fund.badge}
          </p>
          <div className="fund__actions">
            <a className="btn btn--primary is-roll" href={fund.cta.href}>
              <Roll text={fund.cta.label} />
              <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
          <Seal text={fund.badge} />
        </div>

        <div className={`ledger${inView ? ' is-in' : ''}`} ref={ref}>
          <div className="ledger__head">
            <h3>Fund facts</h3>
            <span className="ledger__badge">{fund.badge}</span>
          </div>
          <dl className="ledger__list">
            {fund.facts.map((fact, i) => (
              <div className="ledger__row" key={fact.label} style={{ '--i': i }}>
                <dt>{fact.label}</dt>
                <dd>
                  {fact.value}
                  {fact.detail && <small>{fact.detail}</small>}
                </dd>
              </div>
            ))}
          </dl>
          {fund.note && <p className="ledger__note">{fund.note}</p>}
        </div>
      </div>
    </section>
  );
}
