import { useEffect, useRef } from 'react';
import { focusAreas } from '../content';
import { onScrollFrame } from '../lib/smoothScroll';
import { prefersReducedMotion } from '../lib/motion';
import './Marquee.css';

/* The focus areas, drifting past. It moves faster while the page is
   scrolling and turns round when the reader scrolls back up — so it feels
   pushed by the reader rather than running on its own. */
export default function Marquee() {
  const trackRef = useRef(null);
  const rootRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    const root = rootRef.current;
    if (!track || !root || prefersReducedMotion()) return undefined;
    let x = 0;
    let dir = -1;
    let boost = 0;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let half = track.scrollWidth / 2;

    const stopScroll = onScrollFrame(({ velocity }) => {
      if (Math.abs(velocity) > 0.2) dir = velocity > 0 ? -1 : 1;
      boost = Math.min(14, Math.abs(velocity) * 0.9);
    });
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      boost *= 0.94;
      x += dir * (38 + boost * 26) * dt;
      if (x < -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(root);
    const ro = new ResizeObserver(() => {
      half = track.scrollWidth / 2;
    });
    ro.observe(track);
    return () => {
      stopScroll();
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const loop = [...focusAreas, ...focusAreas];
  return (
    <section className="mq" aria-label="Focus areas" ref={rootRef}>
      <ul className="visually-hidden">
        {focusAreas.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <div className="mq__viewport" aria-hidden="true">
        <div className="mq__track" ref={trackRef}>
          {loop.map((item, i) => (
            <span className={`mq__item${i % 2 ? ' mq__item--alt' : ''}`} key={`${item}-${i}`}>
              {item}
              <span className="mq__dot" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
