import { useEffect, useRef, useState } from 'react';
import { director } from '../lib/scene';
import { onScrollFrame } from '../lib/smoothScroll';
import { contact } from '../content';
import './Hud.css';

/* ──────────────────────────────────────────────────────────────────────────
   HUD — quiet readouts set vertically in the page margins on desktop, where
   no copy ever runs: the chapter you are in (left margin) and, in the right
   margin, how far down the page you are and the time where the team works
   (Dubai and Mauritius share GMT+4).
   ────────────────────────────────────────────────────────────────────────── */

const fmt = (() => {
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return null;
  }
})();

function useClock() {
  const [now, setNow] = useState(() => (fmt ? fmt.format(new Date()) : ''));
  useEffect(() => {
    if (!fmt) return undefined;
    const id = window.setInterval(() => setNow(fmt.format(new Date())), 10000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export default function Hud({ visible }) {
  const [chapter, setChapter] = useState({ no: '', name: '' });
  const time = useClock();
  const barRef = useRef(null);

  useEffect(() => director.onChapter(setChapter), []);
  useEffect(
    () =>
      onScrollFrame(({ progress }) => {
        if (barRef.current) barRef.current.style.transform = `scaleY(${progress.toFixed(4)})`;
      }),
    [],
  );

  return (
    <div className={`hud${visible ? ' is-on' : ''}`} aria-hidden="true">
      <p className="hud__chapter">
        {chapter.no && <span className="hud__no">{chapter.no}</span>}
        <span className="hud__name" key={chapter.name}>
          {chapter.name}
        </span>
      </p>
      <div className="hud__side">
        <span className="hud__track">
          <span className="hud__bar" ref={barRef} />
        </span>
        {time && (
          <p className="hud__clock">
            <span className="hud__dot" />
            <span className="hud__time">{time}</span>
            Dubai and Mauritius, {contact.teamDetail.replace('Both on ', '')}
          </p>
        )}
      </div>
    </div>
  );
}
