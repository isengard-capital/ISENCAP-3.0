import { useEffect, useRef, useState } from 'react';
import { observeOnce, observeToggle } from '../lib/observe';

/**
 * Returns [ref, inView]. By default inView follows the element both ways;
 * pass { once: true } to latch at the first sighting.
 */
export function useInView({ once = false } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    return once ? observeOnce(el, () => setInView(true)) : observeToggle(el, setInView);
  }, [once]);
  return [ref, inView];
}
