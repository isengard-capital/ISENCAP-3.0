import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Loader2, LogOut } from 'lucide-react';
import { contact, site } from '../content';
import { siteNav as nav } from '../sectionsContent';
import { portal } from '../portalContent';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from './ConfirmDialog';
import { useScrollSpy } from '../hooks/useScrollSpy';
import { onScrollFrame } from '../lib/smoothScroll';
import { rich } from '../lib/rich';
import BrandLogo from './BrandLogo';
import Roll from './Roll';
import './Header.css';

const SECTION_IDS = nav.map((item) => item.id);

/* The jurisdiction switch: this visitor is Non-U.S. (they passed the gate);
   choosing U.S. re-opens the gate at the residency step with U.S. selected. */
function Jurisdiction({ onOpenGate }) {
  return (
    <div className="juris" role="group" aria-label="Visitor jurisdiction">
      <button type="button" className="juris__opt is-active" aria-pressed="true">
        Non-U.S.
      </button>
      <button type="button" className="juris__opt" aria-pressed="false" onClick={() => onOpenGate({ step: 1, residency: 'us' })}>
        U.S.
      </button>
    </div>
  );
}

/* Signed out: "Investor login" → the login card in Contact.
   Signed in: "Factsheets" → the portal, and "Log out" (asks first).
   `variant` = 'link' (the header) or 'pill' (the menu). */
function AuthActions({ variant = 'link', onOpenPortal, onDone }) {
  const { isAuthenticated, signOut } = useAuth();
  const confirm = useConfirm();
  const [leaving, setLeaving] = useState(false);
  const cls = variant === 'pill' ? 'btn btn--primary is-roll' : 'hd__cta link is-roll';

  const handleLogout = async () => {
    const ok = await confirm({ ...portal.confirm.logout, icon: LogOut, focus: 'confirm' });
    if (!ok) return;
    setLeaving(true);
    try {
      await signOut();
    } finally {
      setLeaving(false);
      if (onDone) onDone();
    }
  };

  if (!isAuthenticated) {
    return (
      <a href="#investor-login" className={cls} onClick={onDone}>
        <Roll text={contact.login.cta} />
        <ArrowUpRight aria-hidden="true" />
      </a>
    );
  }

  return (
    <div className={`hd-auth hd-auth--${variant}`}>
      <button
        type="button"
        className={cls}
        onClick={() => {
          if (onDone) onDone();
          onOpenPortal();
        }}
      >
        <Roll text={portal.openCta} />
        <ArrowUpRight aria-hidden="true" />
      </button>
      <button type="button" className="hd__logout" onClick={handleLogout} disabled={leaving}>
        {leaving ? <Loader2 className="hd__spin" aria-hidden="true" /> : <LogOut aria-hidden="true" />}
        <span>{leaving ? portal.loggingOut : portal.logoutCta}</span>
      </button>
    </div>
  );
}

function useClock() {
  const make = () => {
    try {
      return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    } catch {
      return '';
    }
  };
  const [t, setT] = useState(make);
  useEffect(() => {
    const id = window.setInterval(() => setT(make()), 15000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

/* ──────────────────────────────────────────────────────────────────────────
   Header, as on prichard.hu: the mark on the left; the sections in a glass
   pill in the middle (the one you are reading is underlined); "Investor
   login" and the menu button on the right. The menu opens over a blurred
   page: contact and the jurisdiction switch on the left, the sections in
   large type on the right.
   ────────────────────────────────────────────────────────────────────────── */
export default function Header({ onOpenGate, onOpenPortal = () => {}, ready = true }) {
  const active = useScrollSpy(SECTION_IDS);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const barRef = useRef(null);
  const time = useClock();

  useEffect(() => {
    let s = false;
    return onScrollFrame(({ y, progress }) => {
      barRef.current?.style.setProperty('--p', progress.toFixed(4));
      const next = y > 40;
      if (next !== s) {
        s = next;
        setScrolled(next);
      }
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-menu-open', open);
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className={`hd${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}${ready ? ' is-ready' : ''}`}>
        <span className="hd__progress" ref={barRef} aria-hidden="true" />

        <a href="#top" className="hd__brand" aria-label={`${site.brand} — back to top`} onClick={close}>
          <BrandLogo className="hd__logo" decorative />
        </a>

        <nav className="hd__nav" aria-label="Sections">
          <ul>
            {nav.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className={`hd__link${active === item.id ? ' is-active' : ''}`} aria-current={active === item.id ? 'true' : undefined}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hd__right">
          <AuthActions onOpenPortal={onOpenPortal} />
          <button
            type="button"
            className="hd__menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="hd__burger" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      <div id="menu" className={`menu${open ? ' is-open' : ''}`} inert={!open} aria-hidden={!open}>
        <div className="menu__inner">
          <div className="menu__contact">
            <span className="label">{contact.eyebrow}</span>
            <p className="menu__title">{rich(contact.title)}</p>
            <p className="menu__lead">
              {contact.teamText}
              {time && (
                <span className="menu__time">
                  <i aria-hidden="true" />
                  {time} · {contact.teamDetail}
                </span>
              )}
            </p>
            <div className="menu__actions">
              <AuthActions variant="pill" onOpenPortal={onOpenPortal} onDone={close} />
            </div>
            <div className="menu__juris">
              <span className="menu__k">Jurisdiction</span>
              <Jurisdiction
                onOpenGate={(opts) => {
                  close();
                  onOpenGate(opts);
                }}
              />
            </div>
          </div>

          <nav className="menu__nav" aria-label="Primary">
            <ol>
              {nav.map((item, i) => (
                <li key={item.id} style={{ '--i': i }}>
                  <a href={`#${item.id}`} className={`menu__link${active === item.id ? ' is-active' : ''}`} onClick={close}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <p className="menu__foot">
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <span aria-hidden="true">|</span>
            <span>{site.locations}</span>
          </p>
        </div>
      </div>
    </>
  );
}
