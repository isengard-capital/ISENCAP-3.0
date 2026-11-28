import { Fragment, useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { hero } from '../content';
import { paras, plain, rich, words } from '../lib/rich';
import { onScrollFrame } from '../lib/smoothScroll';
import { prefersReducedMotion } from '../lib/motion';
import Roll from './Roll';
import './Hero.css';

/* ──────────────────────────────────────────────────────────────────────────
   Hero, as on prichard.hu: the whole screen is night sky; the headline sits
   low on the left — its first line large, the accented word in the shimmering
   gradient, the second line lighter beneath it — then the lead, a gradient
   pill button and a link. The flagship fund's card waits on the right, a
   "Scroll" cue in the middle. As the page moves, the hero rises and fades
   faster than the scroll.
   ────────────────────────────────────────────────────────────────────────── */

export default function Hero({ ready }) {
  const innerRef = useRef(null);
  const { card } = hero;
  const [first, second] = hero.title;

  useEffect(() => {
    const el = innerRef.current;
    if (!el || prefersReducedMotion()) return undefined;
    return onScrollFrame(({ y, vh }) => {
      const k = Math.min(1, Math.max(0, y / (vh * 0.85)));
      el.style.transform = `translate3d(0, ${(-y * 0.38).toFixed(1)}px, 0)`;
      el.style.opacity = (1 - k * 1.1).toFixed(3);
    });
  }, []);

  return (
    <section id="top" className={`hero${ready ? ' is-in' : ''}`} aria-label="Introduction">
      <div className="hero__inner container" ref={innerRef}>
        <div className="hero__head">
          <p className="hero__firm">
            <span className="hero__pulse" aria-hidden="true" />
            {hero.eyebrow}
          </p>

          <h1 className="hero__title" aria-label={hero.title.map(plain).join(' ')}>
            <span className="hero__line" aria-hidden="true">
              {words(first).map((w, i, all) => (
                <Fragment key={i}>
                  <span className="hero__mask">
                    <span className={`hero__w${w.em ? ' grad' : ''}`} style={{ '--i': i }}>
                      {w.w}
                    </span>
                  </span>
                  {i < all.length - 1 ? ' ' : null}
                </Fragment>
              ))}
            </span>
            {second && (
              <span className="hero__sub" aria-hidden="true">
                {rich(second)}
              </span>
            )}
          </h1>
        </div>

        <div className="hero__main">
          <div className="hero__lead">{paras(hero.lead, 'hero__p')}</div>

          <div className="hero__ctas">
            <a href={hero.primary.href} className="btn btn--primary is-roll">
              <Roll text={hero.primary.label} />
              <ArrowUpRight aria-hidden="true" />
            </a>
            <a href={hero.secondary.href} className="link is-roll">
              <Roll text={hero.secondary.label} />
              <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </div>

        <aside className="hero__fund" aria-label={card.label}>
          <p className="hero__fund-k">
            <span>{card.label}</span>
            <span className="hero__fund-year">{card.year}</span>
          </p>
          <p className="hero__fund-name">{plain(card.name).replace(/\n/g, ' ')}</p>
          <dl className="hero__fund-rows">
            {card.rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <a href={card.link.href} className="link hero__fund-link">
            {card.link.label}
            <ArrowUpRight aria-hidden="true" />
          </a>
        </aside>
      </div>

      <a href="#about" className="hero__scroll" aria-label="Scroll to the next section">
        <span>Scroll</span>
        <i aria-hidden="true" />
      </a>
    </section>
  );
}
