import { Fragment } from 'react';
import { useInView } from '../hooks/useInView';
import { plain, words } from '../lib/rich';

/* A title whose words rise out of their own line, once, as it comes into
   view. The accented words keep their serif italic. */
export function SplitTitle({ as: Tag = 'h2', text, className = '', id, start = 0 }) {
  const [ref, inView] = useInView({ once: true });
  const list = words(text);
  return (
    <Tag ref={ref} id={id} className={`split ${className}${inView ? ' is-in' : ''}`} aria-label={plain(text)}>
      {list.map((w, i) => (
        <Fragment key={i}>
          <span className="split__w" aria-hidden="true">
            <span className="split__i" style={{ '--i': i + start }}>
              {w.em ? <em>{w.w}</em> : w.w}
            </span>
          </span>
          {i < list.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Chapter head: a running head (chapter number and name over a hairline —
   the page is read as a sequence), the title, and the intro.
   ────────────────────────────────────────────────────────────────────────── */
export default function Chapter({ no, name, title, intro, id, dark = false, aside, className = '', children }) {
  return (
    <header className={`chapter${dark ? ' chapter--dark' : ''}${className ? ` ${className}` : ''}`}>
      <p className="chapter__run">
        {no && <span className="chapter__no">{no}</span>}
        <span className="chapter__name">{name}</span>
        {aside && <span className="chapter__aside">{aside}</span>}
      </p>
      <SplitTitle as="h2" className="chapter__title" id={id} text={title} />
      {intro && <p className="chapter__intro">{intro}</p>}
      {children}
    </header>
  );
}
