import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { prefersReducedMotion } from './motion';

/* ──────────────────────────────────────────────────────────────────────────
   Site-wide smooth scrolling and in-page navigation (same engine as the
   current site).

   1 · The page itself (Lenis): wheel / trackpad glide. Touch keeps native
       scrolling. Off for reduced motion. Paused while <html> carries
       .is-locked (gate, portal, dialogs) or .is-menu-open.

   2 · ONE frame loop for everything that follows the scroll —
       onScrollFrame(cb) gives { y, max, vh, progress, velocity } per frame.

   3 · Every in-page link (a[href^="#"]) glides there. Short trips glide;
       long trips past the pinned stories (.story-pin) dissolve into a soft
       veil, move underneath and settle as the veil lifts.
   ────────────────────────────────────────────────────────────────────────── */

let lenis = null;
const subscribers = new Set();
const frame = { y: 0, max: 1, vh: 1, progress: 0, velocity: 0 };

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const html = () => document.documentElement;
const isLocked = () => html().classList.contains('is-locked') || html().classList.contains('is-menu-open');
const currentY = () => (lenis ? lenis.animatedScroll : window.scrollY);

/* ── shared frame ───────────────────────────────────────────────────────── */
function measure() {
  frame.vh = window.innerHeight || 1;
  frame.max = Math.max(1, document.documentElement.scrollHeight - frame.vh);
}

function publish() {
  frame.y = currentY();
  frame.progress = clamp(frame.y / frame.max, 0, 1);
  frame.velocity = lenis ? lenis.velocity : 0;
  subscribers.forEach((cb) => cb(frame));
}

/** cb(frame) once per animation frame whenever the page scrolls. Returns an unsubscribe. */
export function onScrollFrame(cb) {
  subscribers.add(cb);
  if (typeof window !== 'undefined') {
    measure();
    frame.y = currentY();
    frame.progress = clamp(frame.y / frame.max, 0, 1);
    cb(frame);
  }
  return () => subscribers.delete(cb);
}

/** The latest shared scroll frame (read-only). */
export function scrollFrame() {
  return frame;
}

/* ── the veil used for long journeys ───────────────────────────────────── */
let veil = null;
function getVeil() {
  if (veil?.isConnected) return veil;
  veil = document.createElement('div');
  veil.className = 'scroll-veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);
  return veil;
}
const wait = (ms) => new Promise((r) => window.setTimeout(r, ms));
const nextFrames = (n) =>
  new Promise((resolve) => {
    const step = () => (n-- <= 0 ? resolve() : requestAnimationFrame(step));
    requestAnimationFrame(step);
  });

let journey = 0;

/** Glide to an absolute Y position. */
export function scrollToY(y, { duration, onComplete, immediate = false } = {}) {
  const from = currentY();
  const distance = Math.abs(y - from);
  const vh = window.innerHeight || 1;
  const d = duration ?? clamp(0.9 + (distance / vh) * 0.32, 0.9, 1.7);
  if (lenis) {
    lenis.scrollTo(y, { duration: d, easing: easeInOutCubic, onComplete, immediate, force: true });
  } else {
    window.scrollTo({ top: y, behavior: immediate || prefersReducedMotion() ? 'auto' : 'smooth' });
    onComplete?.();
  }
}

/** Travel to a Y position (a number, or a function that measures it). */
export async function travelTo(target, { onArrive } = {}) {
  const id = ++journey;
  const at = () => (typeof target === 'function' ? target() : target);
  let y = at();
  const from = currentY();
  const vh = window.innerHeight || 1;
  const distance = Math.abs(y - from);
  if (distance < 2) {
    onArrive?.();
    return;
  }
  const up = y < from;
  const lo = Math.min(y, from);
  const hi = Math.max(y, from);
  const crossesStory = [...document.querySelectorAll('.story-pin')].some((el) => {
    const r = el.getBoundingClientRect();
    const top = r.top + from;
    const bottom = top + r.height;
    if (!up && top >= y - 2) return false;
    return top < hi + vh && bottom > lo;
  });
  if (!lenis || (!up && !crossesStory && distance <= vh * 2.5) || (distance < vh * 0.35 && !crossesStory)) {
    scrollToY(y, { onComplete: onArrive });
    return;
  }

  const v = getVeil();
  v.classList.add('is-on');
  await wait(420);
  if (id !== journey) return;
  html().classList.add('is-jumping');
  lenis.scrollTo(y, { immediate: true, force: true });
  window.dispatchEvent(new CustomEvent('smoothscroll:jump'));
  await nextFrames(3);
  if (id !== journey) {
    html().classList.remove('is-jumping');
    return;
  }
  measure();
  y = at();
  if (Math.abs(currentY() - y) > 1) {
    lenis.scrollTo(y, { immediate: true, force: true });
    window.dispatchEvent(new CustomEvent('smoothscroll:jump'));
    await nextFrames(3);
  }
  html().classList.remove('is-jumping');
  await wait(380);
  if (id !== journey) return;
  const main = document.getElementById('main');
  main?.classList.add('is-arriving');
  await nextFrames(1);
  v.classList.remove('is-on');
  main?.classList.remove('is-arriving');
  window.setTimeout(() => onArrive?.(), 750);
}

/* ── in-page links ─────────────────────────────────────────────────────── */
function targetY(hash) {
  if (hash === '#top' || hash === '#') return { y: 0, el: null };
  let el = null;
  try {
    el = document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    el = null;
  }
  if (!el) return null;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const y = el.getBoundingClientRect().top + currentY() - margin;
  return { y: clamp(y, 0, frame.max), el };
}

function focusSection(el) {
  if (!el) return;
  if (!el.hasAttribute('tabindex')) {
    el.setAttribute('tabindex', '-1');
    el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
  }
  el.focus({ preventScroll: true });
}

export function navigateTo(hash) {
  measure();
  const t = targetY(hash);
  if (!t) return false;
  const url = hash === '#top' ? window.location.pathname + window.location.search : hash;
  try {
    window.history.replaceState(null, '', url);
  } catch {
    /* sandboxed previews */
  }
  travelTo(() => targetY(hash)?.y ?? t.y, { onArrive: () => focusSection(t.el) });
  return true;
}

function onLinkClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href^="#"]');
  if (!a) return;
  const hash = a.getAttribute('href');
  if (!hash || hash.length < 2) return;
  if (a.closest('.gate')) return; // the entry gate handles its own links
  if (hash !== '#top' && !document.getElementById(hash.slice(1))) return;
  e.preventDefault();
  let tries = 0;
  const go = () => {
    if (isLocked() && tries++ < 40) {
      requestAnimationFrame(go);
      return;
    }
    requestAnimationFrame(() => navigateTo(hash));
  };
  go();
}

/* ── set up ────────────────────────────────────────────────────────────── */
export function initSmoothScroll() {
  if (typeof window === 'undefined') return () => {};
  const reduced = prefersReducedMotion();

  if (!reduced && !lenis) {
    lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.9,
      smoothWheel: true,
      syncTouch: false,
      anchors: false,
    });
  }

  measure();
  let lastY = -1;
  let raf = requestAnimationFrame(function loop(time) {
    lenis?.raf(time);
    const y = currentY();
    if (y !== lastY) {
      lastY = y;
      publish();
    }
    raf = requestAnimationFrame(loop);
  });

  const ro = new ResizeObserver(() => {
    measure();
    lastY = -1;
  });
  ro.observe(document.body);
  const onResize = () => {
    measure();
    lastY = -1;
  };
  window.addEventListener('resize', onResize);

  const sync = () => {
    if (!lenis) return;
    if (isLocked()) lenis.stop();
    else lenis.start();
  };
  const mo = new MutationObserver(sync);
  mo.observe(html(), { attributes: true, attributeFilter: ['class'] });
  sync();

  document.addEventListener('click', onLinkClick);

  if (window.location.hash.length > 1) {
    const hash = window.location.hash;
    window.setTimeout(() => !isLocked() && navigateTo(hash), 400);
  }

  return () => {
    document.removeEventListener('click', onLinkClick);
    mo.disconnect();
    ro.disconnect();
    window.removeEventListener('resize', onResize);
    cancelAnimationFrame(raf);
    lenis?.destroy();
    lenis = null;
    veil?.remove();
    veil = null;
  };
}
