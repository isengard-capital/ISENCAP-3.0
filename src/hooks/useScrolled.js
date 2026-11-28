import { useEffect, useState } from 'react';
import { onScrollFrame } from '../lib/smoothScroll';

/** true once the page has scrolled past `threshold` px (re-renders only when it flips). */
export function useScrolled(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let last = null;
    return onScrollFrame(({ y }) => {
      const next = y > threshold;
      if (next !== last) {
        last = next;
        setScrolled(next);
      }
    });
  }, [threshold]);
  return scrolled;
}
