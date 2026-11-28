import { Plus } from 'lucide-react';
import { footer, site } from '../content';
import { siteNav as nav } from '../sectionsContent';
import BrandLogo from './BrandLogo';
import './Footer.css';

const LINKS = [{ id: 'top', label: 'Home' }, ...nav, { id: 'legal', label: 'Legal disclaimer' }];

/* The footer — the firm, its office, the sections and the regulatory notes
   in one quiet glass band; then prichard.hu's simple last line: the
   copyright on the left, two small links on the right. */
export default function Footer({ onOpenGate }) {
  const year = new Date().getFullYear();

  return (
    <footer className="ft">
      <div className="container">
        <div className="ft__top">
          <div className="ft__brand">
            <a href="#top" aria-label={`${site.brand} — back to top`} className="ft__logo">
              <BrandLogo decorative brush={false} />
            </a>
            <p className="ft__blurb">{footer.blurb}</p>
            <a href="#contact" className="btn btn--line btn--sm ft__cta">
              Get in touch
            </a>
          </div>

          <div className="ft__col">
            <h2 className="ft__heading">Contact</h2>
            <p className="ft__label">Email</p>
            <a className="ft__value ft__email" href={`mailto:${site.email}`}>
              {site.email}
            </a>
            <p className="ft__label">Registered office</p>
            <address className="ft__value">
              {site.firm}
              {site.address.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
          </div>

          <div className="ft__col">
            <h2 className="ft__heading">Quick links</h2>
            <ul className="ft__links">
              {LINKS.map((link) => (
                <li key={link.id}>
                  <a href={`#${link.id}`}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="ft__col">
            <h2 className="ft__heading">Regulatory</h2>
            {footer.regulatory.map((item) => (
              <details key={item.title} className="ft__reg">
                <summary>
                  {item.title}
                  <Plus aria-hidden="true" />
                </summary>
                <p>{item.text}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="ft__bottom">
          <p className="ft__copy">
            <span className="ft__c" aria-hidden="true">
              ©
            </span>{' '}
            {year} {site.firm} All rights reserved.
          </p>
          <div className="ft__bottom-links">
            <a href="#legal">Legal disclaimer</a>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => onOpenGate({ step: 1 })}>
              Change jurisdiction
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
