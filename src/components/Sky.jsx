import { memo, useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/motion';
import { onScrollFrame } from '../lib/smoothScroll';
import './Sky.css';

/* ──────────────────────────────────────────────────────────────────────────
   The night sky behind every page, as on prichard.hu: a field of stars at
   different depths that twinkle, drift slowly and slide past at their own
   speed as the page scrolls; the odd shooting star; and three soft glows —
   blue, violet and cyan — floating in the dark.

   A plain 2D canvas (no WebGL needed). It sleeps while the tab is hidden and
   holds still for "reduce motion".
   ────────────────────────────────────────────────────────────────────────── */

const TINTS = ['255,255,255', '255,255,255', '255,255,255', '186,230,253', '165,180,252', '103,232,249'];

function makeStars(w, h) {
  const n = Math.round(Math.min(950, Math.max(220, (w * h) / 2100)));
  const stars = [];
  for (let i = 0; i < n; i += 1) {
    const z = Math.pow(Math.random(), 1.7); // most stars far away
    stars.push({
      x: Math.random(),
      y: Math.random(),
      z,
      r: 0.35 + z * 1.25,
      a: 0.25 + z * 0.65,
      tw: Math.random() * Math.PI * 2,
      ts: 0.6 + Math.random() * 1.8,
      tint: TINTS[Math.floor(Math.random() * TINTS.length)],
    });
  }
  return stars;
}

function glowSprite() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(186,230,253,0.55)');
  grad.addColorStop(1, 'rgba(186,230,253,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return c;
}

const Sky = memo(function Sky() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;

    const still = prefersReducedMotion();
    const sprite = glowSprite();
    let w = 0;
    let h = 0;
    let dpr = 1;
    let stars = [];
    let raf = 0;
    let last = 0;
    let scrollY = window.scrollY;
    let mx = 0;
    let my = 0;
    let pmx = 0;
    let pmy = 0;
    let meteor = null;
    let nextMeteor = 3 + Math.random() * 5;
    let t = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = makeStars(w, h);
      if (still) draw(0);
    };

    function draw(dt) {
      ctx.clearRect(0, 0, w, h);
      pmx += (mx - pmx) * Math.min(1, dt * 2.5);
      pmy += (my - pmy) * Math.min(1, dt * 2.5);
      const span = h + 40;
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        if (!still) s.y -= dt * (0.004 + s.z * 0.01); // a slow drift upward
        const par = still ? 0 : scrollY * (0.03 + s.z * 0.16); // nearer stars slide faster
        let y = (s.y * span - par) % span;
        if (y < 0) y += span;
        y -= 20;
        const x = s.x * w + pmx * (4 + s.z * 18);
        const yy = y + pmy * (3 + s.z * 12);
        const tw = still ? 1 : 0.65 + 0.35 * Math.sin(t * s.ts + s.tw);
        const a = s.a * tw;
        if (s.z > 0.82) {
          const size = s.r * 7;
          ctx.globalAlpha = a * 0.9;
          ctx.drawImage(sprite, x - size / 2, yy - size / 2, size, size);
        } else {
          ctx.globalAlpha = a;
          ctx.fillStyle = `rgb(${s.tint})`;
          ctx.fillRect(x, yy, s.r, s.r);
        }
      }

      // a shooting star now and then
      if (!still) {
        nextMeteor -= dt;
        if (!meteor && nextMeteor <= 0) {
          const fromLeft = Math.random() < 0.5;
          meteor = {
            x: fromLeft ? Math.random() * w * 0.5 : w * 0.5 + Math.random() * w * 0.5,
            y: Math.random() * h * 0.45,
            vx: (fromLeft ? 1 : -1) * (520 + Math.random() * 260),
            vy: 190 + Math.random() * 120,
            life: 0,
            max: 0.9 + Math.random() * 0.5,
          };
          nextMeteor = 7 + Math.random() * 9;
        }
        if (meteor) {
          meteor.life += dt;
          meteor.x += meteor.vx * dt;
          meteor.y += meteor.vy * dt;
          const k = meteor.life / meteor.max;
          const fade = Math.sin(Math.min(1, k) * Math.PI);
          const len = 0.14;
          const tx = meteor.x - meteor.vx * len;
          const ty = meteor.y - meteor.vy * len;
          const g = ctx.createLinearGradient(meteor.x, meteor.y, tx, ty);
          g.addColorStop(0, `rgba(255,255,255,${0.85 * fade})`);
          g.addColorStop(0.3, `rgba(103,232,249,${0.35 * fade})`);
          g.addColorStop(1, 'rgba(103,232,249,0)');
          ctx.globalAlpha = 1;
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(meteor.x, meteor.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          if (k >= 1) meteor = null;
        }
      }
      ctx.globalAlpha = 1;
    }

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      t += dt;
      draw(dt);
    };

    const onMove = (e) => {
      mx = e.clientX / w - 0.5;
      my = e.clientY / h - 0.5;
    };
    const onVis = () => {
      if (still) return;
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    const stopScroll = onScrollFrame(({ y }) => {
      scrollY = y;
    });
    if (!still) {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('visibilitychange', onVis);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      stopScroll();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={ref} className="sky__stars" />
      <span className="sky__glow sky__glow--1" />
      <span className="sky__glow sky__glow--2" />
      <span className="sky__glow sky__glow--3" />
    </div>
  );
});

export default Sky;
