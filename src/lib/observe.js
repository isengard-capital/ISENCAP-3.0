// One shared IntersectionObserver for every reveal-on-scroll element.
const callbacks = new WeakMap();
let observer = null;

function getObserver() {
  if (observer || typeof window === 'undefined' || !('IntersectionObserver' in window)) return observer;
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cb = callbacks.get(entry.target);
        callbacks.delete(entry.target);
        observer.unobserve(entry.target);
        if (cb) cb();
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  return observer;
}

export function observeOnce(el, cb) {
  const io = getObserver();
  if (!io) {
    cb();
    return () => {};
  }
  callbacks.set(el, cb);
  io.observe(el);
  return () => {
    callbacks.delete(el);
    io.unobserve(el);
  };
}

/* Two-way version: fires true when the element scrolls in and false when it
   leaves again (above or below). */
const toggles = new WeakMap();
let toggleObserver = null;

function getToggleObserver() {
  if (toggleObserver || typeof window === 'undefined' || !('IntersectionObserver' in window)) return toggleObserver;
  toggleObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) toggles.get(entry.target)?.(entry.isIntersecting);
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  return toggleObserver;
}

export function observeToggle(el, cb) {
  const io = getToggleObserver();
  if (!io) {
    cb(true);
    return () => {};
  }
  toggles.set(el, cb);
  io.observe(el);
  return () => {
    toggles.delete(el);
    io.unobserve(el);
  };
}
