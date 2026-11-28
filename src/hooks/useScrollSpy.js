import { useEffect, useState } from 'react';
import { onScrollFrame } from '../lib/smoothScroll';

/**
 * Returns the id of the section currently under the header. Positions are
 * measured only when the layout changes, and React re-renders only when the
 * active section changes.
 */
export function useScrollSpy(ids, offset = 140) {
  const [active, setActive] = useState(null);
  const key = ids.join('|');

  useEffect(() => {
    const list = key.split('|');
    let tops = [];
    let last;
    let current = { y: 0, max: 1, vh: 1 };

    const measure = () => {
      const y = window.scrollY;
      tops = list.map((id) => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + y : Infinity;
      });
    };

    const pick = ({ y, max, vh }) => {
      current = { y, max, vh };
      let id = null;
      tops.forEach((top, i) => {
        if (top - y <= offset) id = list[i];
      });
      if (y >= max - 4 && tops[tops.length - 1] - y < vh) id = list[list.length - 1];
      if (id !== last) {
        last = id;
        setActive(id);
      }
    };

    measure();
    const ro = new ResizeObserver(() => {
      measure();
      pick(current);
    });
    ro.observe(document.body);
    const stop = onScrollFrame(pick);
    return () => {
      stop();
      ro.disconnect();
    };
  }, [key, offset]);

  return active;
}
