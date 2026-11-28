import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, FileText, Loader2, LogOut, ShieldCheck, Users } from 'lucide-react';
import { portal } from '../portalContent';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from './ConfirmDialog';
import { listFactsheets } from '../services/factsheetService';
import { sessionTimeLeft } from '../lib/session';
import { rich } from '../lib/rich';
import BrandLogo from './BrandLogo';
import FactsheetList from './FactsheetList';
import AdminConsole from './AdminConsole';
import './InvestorPortal.css';

/* ──────────────────────────────────────────────────────────────────────────
   InvestorPortal — the factsheet area, as a full-screen layer over the site.
   Same access rules as the current site: only ever mounted for a signed-in
   visitor (guard in App.jsx), and every request carries the session token,
   which the API checks. Investors see the factsheet list; an administrator
   also gets the two console tabs.
   ────────────────────────────────────────────────────────────────────────── */

const t = portal;

// "23h 41m" — how long this session has left
function formatLeft(ms) {
  if (ms <= 0) return '';
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m`;
}

export default function InvestorPortal({ onClose }) {
  const { user, isAdmin, signOut } = useAuth();
  const confirm = useConfirm();

  const [tab, setTab] = useState('factsheets'); // factsheets | manage | users
  const [rows, setRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(isAdmin);
  const [refreshKey, setRefreshKey] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [left, setLeft] = useState(() => sessionTimeLeft());

  const loadRows = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingRows(true);
    try {
      const data = await listFactsheets();
      setRows(data.factsheets || []);
    } catch {
      /* the panel shows its own notice; a failed refresh is not fatal here */
    } finally {
      setLoadingRows(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadRows();
  }, [loadRows, refreshKey]);

  // Lock the page behind the portal, and close on Escape.
  useEffect(() => {
    document.documentElement.classList.add('is-locked');
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('is-locked');
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  useEffect(() => {
    const id = window.setInterval(() => setLeft(sessionTimeLeft()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const handleLogout = async () => {
    const ok = await confirm({ ...portal.confirm.logout, icon: LogOut, focus: 'confirm' });
    if (!ok) return;
    setLeaving(true);
    try {
      await signOut();
    } finally {
      setLeaving(false);
      onClose();
    }
  };

  const changed = useCallback(() => setRefreshKey((k) => k + 1), []);

  const tabs = useMemo(
    () =>
      isAdmin
        ? [
            { id: 'factsheets', label: t.tabs.factsheets, icon: FileText },
            { id: 'manage', label: t.admin.upload.title, icon: ShieldCheck },
            { id: 'users', label: t.tabs.users, icon: Users },
          ]
        : [],
    [isAdmin],
  );

  const initials = (user?.name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const adminView = tab === 'users' || tab === 'manage';

  return (
    /* data-lenis-prevent — lets the wheel reach this scroll container while
       Lenis (stopped behind the portal) would otherwise swallow it. */
    <div className="portal" role="dialog" aria-modal="true" aria-labelledby="portal-title" data-lenis-prevent>
      <div className="portal__backdrop" aria-hidden="true" />

      <div className="portal__sheet">
        <header className="portal__bar">
          <button type="button" className="portal__back" onClick={onClose}>
            <ArrowLeft aria-hidden="true" />
            <span>{t.close}</span>
          </button>

          <BrandLogo className="portal__logo" decorative />

          <div className="portal__who">
            <span className="portal__avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="portal__whotext">
              <span className="portal__wholabel">{t.signedInAs}</span>
              <strong>{user?.name}</strong>
            </span>
          </div>

          <button type="button" className="portal__logout" onClick={handleLogout} disabled={leaving}>
            {leaving ? <Loader2 className="portal__spin" aria-hidden="true" /> : <LogOut aria-hidden="true" />}
            <span>{leaving ? t.loggingOut : t.logoutCta}</span>
          </button>
        </header>

        <div className="portal__body">
          <div className="portal__intro">
            <p className="portal__eyebrow">{adminView ? t.admin.eyebrow : t.eyebrow}</p>
            <h2 className="portal__title" id="portal-title">
              {rich(adminView ? t.admin.title : t.title)}
            </h2>
            <p className="portal__lede">{adminView ? t.admin.intro : t.intro}</p>
            {left > 0 && (
              <p className="portal__session">
                <span className="portal__session-dot" aria-hidden="true" />
                {t.session.remaining} {formatLeft(left)}
              </p>
            )}
          </div>

          {tabs.length > 0 && (
            <nav className="portal__tabs" aria-label="Portal sections">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`portal__tab${tab === id ? ' is-active' : ''}`}
                  onClick={() => setTab(id)}
                  aria-current={tab === id ? 'true' : undefined}
                >
                  <Icon aria-hidden="true" />
                  {label}
                </button>
              ))}
            </nav>
          )}

          {tab === 'factsheets' ? (
            <FactsheetList refreshKey={refreshKey} />
          ) : (
            <AdminConsole
              tab={tab === 'users' ? 'users' : 'factsheets'}
              currentUserId={user?.id}
              rows={rows}
              loading={loadingRows}
              onChanged={changed}
            />
          )}
        </div>
      </div>
    </div>
  );
}
