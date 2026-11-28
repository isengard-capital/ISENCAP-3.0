import { rich } from '../lib/rich';
import { useInView } from '../hooks/useInView';

/* ──────────────────────────────────────────────────────────────────────────
   Section head, as on prichard.hu: two uppercase lines — the second in the
   cyan → violet gradient — then the section's own title from content.js as a
   plain sentence, and its intro in quieter type.

     lines   ['Investment', 'process']
     sub     the content.js title (its *accents* are kept, set plainly)
     intro   the paragraph under it
   ────────────────────────────────────────────────────────────────────────── */

export default function SectionHead({ id, lines, sub, intro, center = false, className = '', children }) {
  const [ref, inView] = useInView({ once: true });
  const [a, b] = lines;
  return (
    <header ref={ref} className={`sh${center ? ' sh--center' : ''}${inView ? ' is-in' : ''}${className ? ` ${className}` : ''}`}>
      <h2 className="sh__title" id={id}>
        <span className="sh__line">{a}</span>
        {b && <span className="sh__line sh__line--grad grad">{b}</span>}
      </h2>
      {sub && <p className="sh__sub">{rich(sub)}</p>}
      {intro && <p className="sh__intro">{rich(intro)}</p>}
      {children}
    </header>
  );
}
