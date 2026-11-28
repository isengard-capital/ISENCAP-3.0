import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { disclaimer } from '../content';
import { rich } from '../lib/rich';
import './Disclaimer.css';

/* The legal disclaimer — the first paragraph in view, the rest a click away
   (the full text is always in the page for screen readers once opened). */
export default function Disclaimer() {
  const [first, ...rest] = disclaimer.paragraphs;
  const collapsible = disclaimer.collapsed !== false && rest.length > 0;
  const [open, setOpen] = useState(!collapsible);
  const moreId = useId();

  return (
    <section id="legal" className="legal" aria-labelledby="legal-title">
      <div className="container legal__grid">
        <div className="legal__head">
          <p className="label">{disclaimer.eyebrow}</p>
          <h2 className="legal__title" id="legal-title">
            {rich(disclaimer.title)}
          </h2>
        </div>
        <div className={`legal__body${open ? ' is-open' : ''}`}>
          <p>{first}</p>
          <div className="legal__more" id={moreId}>
            <div className="legal__more-inner" inert={!open}>
              {rest.map((p) => (
                <p key={p.slice(0, 32)}>{p}</p>
              ))}
            </div>
          </div>
          {collapsible && (
            <button type="button" className="legal__toggle" aria-expanded={open} aria-controls={moreId} onClick={() => setOpen((v) => !v)}>
              {open ? disclaimer.showLess : disclaimer.showMore}
              <ChevronDown aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
