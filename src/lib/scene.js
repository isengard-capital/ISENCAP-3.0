import { onScrollFrame } from './smoothScroll';

/* ══════════════════════════════════════════════════════════════════════════
   The scene director.

   The page is one continuous journey through the star-chart behind it. Each
   chapter (<section data-scene="…">) asks the chart for a state — which
   formation, how far the filter has narrowed, where it sits, how dark the
   sky is. As the reader scrolls from one chapter into the next, the director
   blends the two states, and everything that follows it eases there:

     · Universe.jsx  — the WebGL chart (reads `director.state` every frame)
     · the sky       — the fixed gradient layers (opacity per chapter)
     · the curtain   — the dark chapters (risk, footer) get a deep-water
                       ground clipped exactly to their box on screen, so a
                       dark chapter's copy is never on a light sky, nor a
                       light chapter's copy on a dark one
     · <html>.is-dark / .is-dark-foot — the header (top edge) and the HUD
                       (bottom edge) switch to light-on-dark while the
                       curtain is under them
     · the HUD       — the chapter marker (onChapter)

   Formations (weights u + p + r = 1)
     u  the universe — a cloud of c.20,000 points; `stage` 0…6 narrows it
        exactly as the investment process does (20,000 → 15–30)
     p  three pillars holding a line — the Strategy chapter
     r  a ring — diversification, in the Risk chapter
   ══════════════════════════════════════════════════════════════════════════ */

export const SCENES = {
  hero: { u: 1, p: 0, r: 0, stage: 0, x: 0.26, y: -0.03, zoom: 0.95, dark: 0, dust: 1, glow: 1, atmos: 0 },
  about: { u: 1, p: 0, r: 0, stage: 0, x: 0.35, y: 0.12, zoom: 0.62, dark: 0, dust: 0.55, glow: 0.75, atmos: 1 },
  process: { u: 1, p: 0, r: 0, stage: 0, x: 0.22, y: 0, zoom: 0.95, dark: 0, dust: 1, glow: 1, atmos: 2, driven: true },
  strategy: { u: 0, p: 1, r: 0, stage: 6, x: 0.25, y: -0.01, zoom: 0.92, dark: 0, dust: 0.8, glow: 1, atmos: 3 },
  risk: { u: 0, p: 0, r: 1, stage: 6, x: 0.25, y: -0.04, zoom: 0.9, dark: 1, dust: 0.7, glow: 1, atmos: 4 },
  fund: { u: 1, p: 0, r: 0, stage: 0, x: 0.38, y: 0.02, zoom: 0.62, dark: 0, dust: 0.2, glow: 0.45, atmos: 5 },
  performance: { u: 1, p: 0, r: 0, stage: 0, x: 0.42, y: 0, zoom: 0.5, dark: 0, dust: 0.05, glow: 0.15, atmos: 5 },
  contact: { u: 1, p: 0, r: 0, stage: 0, x: 0.29, y: 0.02, zoom: 0.84, dark: 0, dust: 0.78, glow: 1, atmos: 6 },
  legal: { u: 1, p: 0, r: 0, stage: 0, x: 0.3, y: 0, zoom: 0.78, dark: 0, dust: 0.4, glow: 0.6, atmos: 6 },
  footer: { u: 1, p: 0, r: 0, stage: 0, x: 0, y: -0.58, zoom: 1.3, dark: 1, dust: 0.55, glow: 0.7, atmos: 7 },
};

const KEYS = ['u', 'p', 'r', 'stage', 'x', 'y', 'zoom', 'dark', 'dust', 'glow'];
const LAYERS = 8;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function blank() {
  const s = { ...SCENES.hero, intro: 0, pillar: 0, atmos: new Array(LAYERS).fill(0) };
  s.atmos[0] = 1;
  return s;
}

const state = blank();
const target = blank();
const listeners = new Set();
let sections = [];
let chapter = { no: '00', name: 'Introduction', scene: 'hero' };
let processStage = 0;
let pillar = 0;
let layers = [];
let curtain = null;
let curtainShown = false;
let started = false;
let raf = 0;
let last = 0;
let narrow = false;

/* On a phone the chart sits behind the copy, so it is centred, raised and
   much quieter — legibility first (quietest behind the long-read chapters). */
const QUIET = { hero: 0.4, strategy: 0.32, risk: 0.42 };
const DROP = { hero: 0.27 };
function adapt(s, key) {
  if (!narrow) return s;
  const q = QUIET[key] ?? 0.5;
  return {
    ...s,
    x: s.x * 0.15,
    y: s.y - (DROP[key] ?? 0.16),
    zoom: s.zoom * 0.78,
    dust: s.dust * q,
    glow: s.glow * (key === 'strategy' ? 0.45 : 0.8),
  };
}

function measure() {
  narrow = window.innerWidth < 760;
  const y = window.scrollY;
  sections = [...document.querySelectorAll('[data-scene]')].map((el) => {
    const r = el.getBoundingClientRect();
    const top = r.top + y;
    return {
      el,
      scene: el.dataset.scene,
      name: el.dataset.chapter || '',
      no: el.dataset.no || '',
      dark: (SCENES[el.dataset.scene]?.dark ?? 0) >= 1,
      top,
      bottom: top + r.height,
    };
  });
}

/* The curtain follows the dark chapter's box exactly (no easing — it has to
   move with the copy), and the header / HUD flip when it is under them. */
function drape(y, vh) {
  let top = vh;
  let bottom = vh;
  for (const s of sections) {
    if (!s.dark) continue;
    const t = s.top - y;
    const b = s.bottom - y;
    if (b > 0 && t < vh) {
      top = Math.max(0, t);
      bottom = Math.min(vh, b);
      break;
    }
  }
  const on = bottom - top > 0.5;
  if (curtain) {
    if (on) {
      curtain.style.clipPath = `inset(${top.toFixed(1)}px 0 ${(vh - bottom).toFixed(1)}px 0)`;
      if (!curtainShown) curtain.style.visibility = 'visible';
    } else if (curtainShown) {
      curtain.style.visibility = 'hidden';
    }
    curtainShown = on;
  }
  const head = 36;
  const foot = vh - 110;
  const html = document.documentElement;
  const darkTop = on && top <= head && bottom >= head;
  const darkFoot = on && top <= foot && bottom >= foot;
  if (darkTop !== html.classList.contains('is-dark')) html.classList.toggle('is-dark', darkTop);
  if (darkFoot !== html.classList.contains('is-dark-foot')) html.classList.toggle('is-dark-foot', darkFoot);
}

function setChapter(next) {
  if (next.scene === chapter.scene && next.name === chapter.name) return;
  chapter = next;
  listeners.forEach((cb) => cb(chapter));
}

/* Where the scroll is → what the chart should be doing. */
function aim({ y, vh }) {
  if (!sections.length) return;
  const c = y + vh * 0.55;
  let i = sections.findIndex((s) => c >= s.top && c < s.bottom);
  if (i < 0) i = c < sections[0].top ? 0 : sections.length - 1;
  const cur = sections[i];
  const prev = sections[i - 1];
  const k = prev ? smoothstep(cur.top - vh * 0.12, cur.top + vh * 0.5, c) : 1;

  const A = adapt(SCENES[prev?.scene] || SCENES.hero, prev?.scene);
  const B = adapt(SCENES[cur.scene] || SCENES.hero, cur.scene);
  const stageOf = (scene, s) => (scene.driven ? processStage : s.stage);

  KEYS.forEach((key) => {
    const a = key === 'stage' ? stageOf(SCENES[prev?.scene] || {}, A) : A[key];
    const b = key === 'stage' ? stageOf(SCENES[cur.scene] || {}, B) : B[key];
    target[key] = a + (b - a) * k;
  });
  target.atmos.fill(0);
  target.atmos[A.atmos] += 1 - k;
  target.atmos[B.atmos] += k;
  target.pillar = pillar;

  const ch = k > 0.5 || !prev ? cur : prev;
  setChapter({ no: ch.no, name: ch.name, scene: ch.scene });
  drape(y, vh);
}

function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
  last = now;

  // ease every value toward its target (frame-rate independent)
  const kSlow = 1 - Math.exp(-dt * 2.6);
  const kStage = 1 - Math.exp(-dt * 3.4);
  KEYS.forEach((key) => {
    const k = key === 'stage' ? kStage : kSlow;
    state[key] += (target[key] - state[key]) * k;
  });
  state.pillar += (target.pillar - state.pillar) * (1 - Math.exp(-dt * 4));
  state.intro += (target.intro - state.intro) * (1 - Math.exp(-dt * 1.6));

  for (let i = 0; i < LAYERS; i += 1) {
    const prevA = state.atmos[i];
    state.atmos[i] += (target.atmos[i] - state.atmos[i]) * (1 - Math.exp(-dt * 3));
    if (layers[i] && Math.abs(state.atmos[i] - prevA) > 0.0005) layers[i].style.opacity = state.atmos[i].toFixed(3);
  }
}

export const director = {
  state,
  target,
  /** projected screen positions the chart publishes for HTML labels */
  anchors: { roof: null, plates: [], visible: 0 },

  start() {
    if (started || typeof window === 'undefined') return () => {};
    started = true;
    measure();
    const stop = onScrollFrame(aim);
    const ro = new ResizeObserver(() => {
      measure();
      aim({ y: window.scrollY, vh: window.innerHeight });
    });
    ro.observe(document.body);
    // jump straight to the right state on load (no slow drift from the hero)
    aim({ y: window.scrollY, vh: window.innerHeight });
    KEYS.forEach((key) => {
      state[key] = target[key];
    });
    for (let i = 0; i < LAYERS; i += 1) state.atmos[i] = target.atmos[i];
    layers.forEach((el, i) => el && (el.style.opacity = state.atmos[i].toFixed(3)));
    raf = requestAnimationFrame(frame);
    return () => {
      stop();
      ro.disconnect();
      cancelAnimationFrame(raf);
      started = false;
    };
  },

  refresh() {
    measure();
    aim({ y: window.scrollY, vh: window.innerHeight });
  },

  bindLayers(els, curtainEl = null) {
    layers = els;
    layers.forEach((el, i) => el && (el.style.opacity = state.atmos[i].toFixed(3)));
    curtain = curtainEl;
    curtainShown = false;
    if (curtain) curtain.style.visibility = 'hidden';
    if (started) aim({ y: window.scrollY, vh: window.innerHeight });
  },

  setProcessStage(v) {
    processStage = clamp(v, 0, 6);
    aim({ y: window.scrollY, vh: window.innerHeight });
  },

  setPillar(i) {
    pillar = clamp(i, 0, 2);
    target.pillar = pillar;
  },

  /** 0 = the chart is not shown, ~0.55 = behind the gate, 1 = home */
  setIntro(v, immediate = false) {
    target.intro = v;
    if (immediate) state.intro = v;
  },

  onChapter(cb) {
    listeners.add(cb);
    cb(chapter);
    return () => listeners.delete(cb);
  },
};

export default director;
