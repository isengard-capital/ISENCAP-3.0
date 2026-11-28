import { useCallback, useEffect, useRef, useState } from 'react';
import { scrollToY } from '../lib/smoothScroll';

/* ──────────────────────────────────────────────────────────────────────────
   useScrub — drives a pinned, scroll-scrubbed section (same contract as the
   current site's hook).

   While the tall section (rootRef) is near the viewport, it reads how far
   through it the visitor has scrolled (0 → 1), eases towards it, writes it
   to --p on the section, calls onFrame(p) every frame, and returns the
   ACTIVE step (0 … steps-1) as React state — which only changes when a step
   boundary is crossed. `lead` / `tail` reserve the first / last part of the
   scroll. jump(i) glides to the middle of step i.
   ────────────────────────────────────────────────────────────────────────── */

const EASE = 0.16;

export function useScrub(rootRef, steps, onFrame, { lead = 0, tail = 0 } = {}) {
  const [active, setActive] = useState(lead > 0 ? -1 : 0);
  const frameRef = useRef(onFrame);
  frameRef.current = onFrame;
  const span = Math.max(0.01, 1 - lead - tail);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;

    let p = -1;
    let raf = 0;
    let visible = false;

    const target = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    };

    const tick = () => {
      raf = 0;
      const t = target();
      p = p < 0 ? t : p + (t - p) * EASE;
      if (Math.abs(t - p) < 0.0004) p = t;
      el.style.setProperty('--p', p.toFixed(4));
      frameRef.current?.(p, { lead, span });
      setActive(p < lead ? -1 : Math.min(steps - 1, Math.floor(((p - lead) / span) * steps)));
      if (visible || p !== t) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(tick);
      },
      { rootMargin: '25% 0px 25% 0px' },
    );
    io.observe(el);
    raf = requestAnimationFrame(tick);

    const onJump = () => {
      p = -1;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('smoothscroll:jump', onJump);

    return () => {
      window.removeEventListener('smoothscroll:jump', onJump);
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [rootRef, steps, lead, span]);

  const jump = useCallback(
    (i) => {
      const el = rootRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      const total = r.height - window.innerHeight;
      const at = i < 0 ? 0 : lead + span * ((i + 0.5) / steps);
      scrollToY(i >= steps ? top + r.height : top + total * at);
    },
    [rootRef, steps, lead, span],
  );

  return [active, jump];
}

/* Small maths helpers shared by the scrubbed visuals. */
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const range = (p, a, b) => clamp01((p - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
