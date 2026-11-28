import { useEffect, useRef, useState } from 'react';
import { Award, MapPin, ShieldCheck } from 'lucide-react';
import { about } from '../content';
import { prefersReducedMotion } from '../lib/motion';
import { useInView } from '../hooks/useInView';
import { useStoryMode } from '../hooks/useMediaQuery';
import { useScrub, range, smooth } from '../hooks/useScrub';
import SectionHead from './SectionHead';
import './About.css';

const ICONS = { shield: ShieldCheck, award: Award, pin: MapPin };

/* "c.200+" → { pre: 'c.', n: 200, post: '+' } — so the number can count */
function parseFigure(v) {
  const m = String(v).match(/^(\D*?)(\d[\d,]*)(.*)$/);
  if (!m) return null;
  return { pre: m[1], n: Number(m[2].replace(/,/g, '')), post: m[3] };
}

function Counter({ value }) {
  const [ref, inView] = useInView({ once: true });
  const fig = parseFigure(value);
  const [shown, setShown] = useState(() => (fig && !prefersReducedMotion() ? 0 : fig?.n));
  useEffect(() => {
    if (!inView || !fig || prefersReducedMotion()) return undefined;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / 1600);
      const e = 1 - Math.pow(1 - t, 4);
      setShown(Math.round(fig.n * e));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);
  if (!fig) return <span ref={ref}>{value}</span>;
  return (
    <span ref={ref} aria-label={value}>
      <span aria-hidden="true">
        {fig.pre}
        {shown}
        {fig.post}
      </span>
    </span>
  );
}

/* The firm, in the card that grows to fill the screen */
function Card() {
  const facts = about.facts || [];
  return (
    <div className="acard__inner">
      <p className="acard__accent grad">{about.accent}</p>
      <div className="acard__grid">
        <div className="acard__copy">
          <h3 className="acard__heading">{about.heading}</h3>
          <p>{about.paragraphs[0]}</p>
          <p>
            {about.paragraphs[1]} <span className="acard__highlight">{about.highlight}</span>
          </p>
        </div>
        <div className="acard__side">
          {facts.length > 0 && (
            <dl className="acard__facts">
              {facts.map((fact) => (
                <div className="afact" key={fact.label}>
                  <dt className="afact__label">{fact.label}</dt>
                  <dd>
                    <span className="afact__value">
                      <Counter value={fact.value} />
                    </span>
                    {fact.note && <span className="afact__note">{fact.note}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <ul className="acard__badges">
            {about.badges.map(({ icon, text }) => {
              const Icon = ICONS[icon];
              return (
                <li key={text}>
                  {Icon && <Icon aria-hidden="true" />}
                  {text}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   About, as prichard.hu's "Creativity & Technology": a centred head over the
   night sky, and below it a glowing card that grows as you scroll until it
   fills the screen — where prichard.hu plays a showreel, this card holds the
   firm: its conviction, who we are, the two figures and the badges.
   ────────────────────────────────────────────────────────────────────────── */
export default function About() {
  const story = useStoryMode();
  const rootRef = useRef(null);
  const introRef = useRef(null);
  const cardRef = useRef(null);

  useScrub(rootRef, 1, (p) => {
    if (!story) return;
    const g = smooth(range(p, 0.04, 0.62));
    const fade = smooth(range(p, 0.08, 0.4));
    if (cardRef.current) {
      const s = 0.5 + 0.5 * g;
      cardRef.current.style.transform = `translate3d(-50%, calc(-50% + ${((1 - g) * 27).toFixed(2)}vh), 0) scale(${s.toFixed(4)})`;
      cardRef.current.style.setProperty('--glow', (0.45 + g * 0.55).toFixed(3));
    }
    if (introRef.current) {
      introRef.current.style.opacity = (1 - fade).toFixed(3);
      introRef.current.style.transform = `translate3d(0, ${(-fade * 9).toFixed(2)}vh, 0)`;
    }
  });

  return (
    <section id="about" className={`about${story ? ' about--story' : ''}`} aria-labelledby="about-title">
      <div className="about__pin" ref={rootRef}>
        <div className="about__sticky">
          <div className="about__intro container" ref={introRef}>
            <SectionHead center id="about-title" lines={['About', 'IsenCap']} sub={about.title} intro={about.muted}>
              <span className="divider" aria-hidden="true">
                <span />
              </span>
            </SectionHead>
          </div>
          <div className="acard" ref={cardRef}>
            <Card />
          </div>
        </div>
      </div>
    </section>
  );
}
