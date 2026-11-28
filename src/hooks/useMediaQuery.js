import { useEffect, useState } from 'react';

/** Live boolean for a CSS media query. */
export function useMediaQuery(query) {
  const get = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  const [matches, setMatches] = useState(get);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

/**
 * True when the pinned, scroll-driven "story" layouts should be used:
 * a wide, tall-enough screen and no reduced-motion preference.
 * Everywhere else the sections fall back to their stacked layout.
 */
export function useStoryMode() {
  const wide = useMediaQuery('(min-width: 1000px) and (min-height: 620px)');
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  return wide && !reduced;
}
