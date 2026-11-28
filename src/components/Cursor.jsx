import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/* A cyan ring on the pointer and a small dot that trails it (as on
   prichard.hu). The ring opens over anything clickable. Mouse / trackpad
   only; the system cursor stays. */
const CLICKABLE = 'a, button, [role="button"], label, summary, select, .perf-chart svg';

export default function Cursor() {
  const ringRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot || !window.matchMedia?.('(pointer: fine)').matches || prefersReducedMotion()) return undefined;

    let x = -100;
    let y = -100;
    let tx = -100;
    let ty = -100;
    let raf = 0;
    let hover = false;
    let typing = false;

    const both = (cls, on) => {
      ring.classList.toggle(cls, on);
      dot.classList.toggle(cls, on);
    };

    const move = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      both('is-on', true);
      ring.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      const t = e.target;
      const h = !!t?.closest?.(CLICKABLE);
      const tp = !!t?.closest?.('input, textarea');
      if (h !== hover) {
        hover = h;
        ring.classList.toggle('is-hover', h);
      }
      if (tp !== typing) {
        typing = tp;
        both('is-typing', tp);
      }
    };
    const leave = () => both('is-on', false);
    const down = () => ring.classList.add('is-down');
    const up = () => ring.classList.remove('is-down');

    const loop = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      dot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  return (
    <>
      <span className="cursor" ref={ringRef} aria-hidden="true" />
      <span className="cursor-dot" ref={dotRef} aria-hidden="true" />
    </>
  );
}
