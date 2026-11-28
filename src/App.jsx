import { memo, useCallback, useEffect, useState } from 'react';
import Preloader from './components/Preloader';
import Sky from './components/Sky';
import Cursor from './components/Cursor';
import EntryGate from './components/EntryGate';
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Process from './components/Process';
import Philosophy from './components/Philosophy';
import Risk from './components/Risk';
import Fund from './components/Fund';
import Performance from './components/Performance';
import Contact from './components/Contact';
import Disclaimer from './components/Disclaimer';
import Footer from './components/Footer';
import InvestorPortal from './components/InvestorPortal';
import { ConfirmProvider } from './components/ConfirmDialog';
import { AuthProvider, useAuth } from './context/AuthContext';
import { hasAcceptedGate, rememberGate } from './lib/gateStorage';
import { initSmoothScroll } from './lib/smoothScroll';

/* ──────────────────────────────────────────────────────────────────────────
   The site — the same flow as the current one:

     preloader → entry gate (notice & confirmation → residency) → the page
     Hero · About · Process · Strategy · Risk · The Fund · Performance ·
     Contact (+ investor sign-in) · Legal disclaimer · Footer
     investor portal (factsheets; admin console) over the page when signed in

   Behind everything: the night sky (Sky.jsx).
   ────────────────────────────────────────────────────────────────────────── */

const PageSections = memo(function PageSections({ onOpenPortal }) {
  return (
    <>
      <About />
      {/* Process comes before Strategy (#philosophy), as on the current site */}
      <Process />
      <Philosophy />
      <Risk />
      <Fund />
      <Performance />
      <Contact onOpenPortal={onOpenPortal} />
      <Disclaimer />
    </>
  );
});

function Site() {
  const [booted, setBooted] = useState(false);
  const [entered, setEntered] = useState(() => hasAcceptedGate());
  // null = gate closed; otherwise { step, residency, dismissible }
  const [gateState, setGateState] = useState(() => (entered ? null : { step: 0, residency: null, dismissible: false }));
  const gateOpen = gateState !== null;
  const [revealed, setRevealed] = useState(false);

  /* The investor portal is only ever rendered for a signed-in visitor; every
     request it makes is checked by the API as well. */
  const { isAuthenticated } = useAuth();
  const [portalOpen, setPortalOpen] = useState(false);
  const showPortal = portalOpen && isAuthenticated;

  useEffect(() => {
    if (!isAuthenticated && portalOpen) setPortalOpen(false);
  }, [isAuthenticated, portalOpen]);

  const blocking = !booted || (gateOpen && !revealed);
  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', blocking);
  }, [blocking]);

  useEffect(() => initSmoothScroll(), []);

  const openGate = useCallback((opts = {}) => {
    setRevealed(false);
    setGateState({ step: opts.step ?? 1, residency: opts.residency ?? null, dismissible: true });
  }, []);

  const handleReveal = useCallback(() => {
    setRevealed(true);
    setEntered(true);
  }, []);

  const handleAccept = useCallback(() => {
    rememberGate();
    setEntered(true);
    setGateState(null);
    setRevealed(false);
  }, []);

  const handleClose = useCallback(() => setGateState(null), []);
  const handleBooted = useCallback(() => setBooted(true), []);
  const openPortal = useCallback(() => setPortalOpen(true), []);
  const closePortal = useCallback(() => setPortalOpen(false), []);

  const live = booted && entered && (!gateOpen || revealed || gateState?.dismissible);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Sky />
      <div className="site" inert={blocking || showPortal}>
        <Header onOpenGate={openGate} onOpenPortal={openPortal} ready={live} />
        <main id="main">
          <Hero ready={live} />
          <PageSections onOpenPortal={openPortal} />
        </main>
        <Footer onOpenGate={openGate} />
      </div>
      {booted && gateOpen && (
        <EntryGate
          key={`${gateState.step}-${gateState.residency}`}
          initialStep={gateState.step}
          initialResidency={gateState.residency}
          dismissible={gateState.dismissible}
          onAccept={handleAccept}
          onReveal={handleReveal}
          onClose={handleClose}
        />
      )}
      {showPortal && <InvestorPortal onClose={closePortal} />}
      {!booted && <Preloader onDone={handleBooted} />}
      <Cursor />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ConfirmProvider>
        <Site />
      </ConfirmProvider>
    </AuthProvider>
  );
}
