import { useLayoutEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowBigUp,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { contact, site } from '../content';
import { portal } from '../portalContent';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from './ConfirmDialog';
import Reveal from './Reveal';
import Field from './LoginField';
import ResetPassword from './ResetPassword';
import './InvestorLogin.css';
import './InvestorLogin.auth.css';
import './InvestorLogin.reset.css';

/* ──────────────────────────────────────────────────────────────────────────
   InvestorLogin — the investor portal sign-in card. Same behaviour as the
   current site (validation, caps-lock hint, caret-safe show/hide password,
   API errors, signed-in panel, forgotten-password swap); new styling.
   ────────────────────────────────────────────────────────────────────────── */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// The API enforces this too — mirrored here for an instant, friendly message.
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 10;

function validate({ email, password }, t) {
  const errors = {};
  if (!email.trim()) errors.email = t.errors.emailRequired;
  else if (!EMAIL_RE.test(email.trim())) errors.email = t.errors.emailInvalid;
  if (!password) errors.password = t.errors.passwordRequired;
  else if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    errors.password = `Your password is between ${PASSWORD_MIN} and ${PASSWORD_MAX} characters.`;
  }
  return errors;
}

/* ── Signed in — shown in place of the form ─────────────────────────────── */

function SignedInPanel({ delay, onOpenPortal }) {
  const { user, isAdmin, signOut } = useAuth();
  const confirm = useConfirm();
  const t = portal.signedIn;
  const [leaving, setLeaving] = useState(false);

  const handleLogout = async () => {
    const ok = await confirm({ ...portal.confirm.logout, icon: LogOut, focus: 'confirm' });
    if (!ok) return;
    setLeaving(true);
    try {
      await signOut();
    } finally {
      setLeaving(false);
    }
  };

  return (
    <Reveal className="login-card login-card--signed" variant="scale" delay={delay}>
      <span id="investor-login" className="login-card__anchor" aria-hidden="true" />

      <header className="login-card__head">
        <span className="login-card__badge" aria-hidden="true">
          <ShieldCheck />
        </span>
        <div>
          <p className="login-card__eyebrow">{t.eyebrow}</p>
          <h3 className="login-card__title">{t.title}</h3>
        </div>
      </header>

      <p className="login-card__sub">{isAdmin ? t.adminBody : t.body}</p>

      <div className="lc-signed__who">
        <Mail aria-hidden="true" />
        <span>
          <strong>{user?.name}</strong>
          {user?.email}
        </span>
      </div>

      <div className="lc-signed__actions">
        <button type="button" className="login-card__submit" onClick={onOpenPortal}>
          <Sparkles aria-hidden="true" />
          <span>{isAdmin ? t.manage : t.open}</span>
          <ArrowRight aria-hidden="true" />
        </button>

        <button type="button" className="lc-signed__logout" onClick={handleLogout} disabled={leaving}>
          {leaving ? <Loader2 className="login-card__spin" aria-hidden="true" /> : <LogOut aria-hidden="true" />}
          <span>{leaving ? portal.loggingOut : t.logout}</span>
        </button>
      </div>

      <footer className="login-card__foot">
        <p className="login-card__secure">
          <ShieldCheck aria-hidden="true" />
          {contact.login.restricted}
        </p>
        <p className="login-card__help">
          {contact.login.help} <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
      </footer>
    </Reveal>
  );
}

/* ── The card ──────────────────────────────────────────────────────────── */

export default function InvestorLogin({ delay = 150, onOpenPortal = () => {} }) {
  const t = contact.login;
  const auth = useAuth();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [attempted, setAttempted] = useState(false);
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  // idle | loading | done — `notice` = { tone: 'info' | 'error' | 'success', text }
  const [phase, setPhase] = useState('idle');
  const [notice, setNotice] = useState(null);
  // 'signin' | 'reset' — which card is on screen
  const [mode, setMode] = useState('signin');

  const busy = phase === 'loading';

  /* Show / hide password WITHOUT moving the caret: remember the selection
     before the type switch and put it back right after. */
  const caretRef = useRef(null);
  const togglePassword = () => {
    const el = passwordRef.current;
    if (el) {
      const focused = document.activeElement === el;
      const end = el.value.length;
      caretRef.current = {
        start: focused ? (el.selectionStart ?? end) : end,
        end: focused ? (el.selectionEnd ?? end) : end,
      };
    }
    setShow((v) => !v);
  };
  useLayoutEffect(() => {
    const el = passwordRef.current;
    const caret = caretRef.current;
    if (!el || !caret) return;
    caretRef.current = null;
    const restore = () => {
      if (document.activeElement !== el) el.focus({ preventScroll: true });
      try {
        el.setSelectionRange(caret.start, caret.end);
      } catch {
        /* some input types don't support selection — nothing to restore */
      }
    };
    restore();
    const raf = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(raf);
  }, [show]);

  /* Signed in → no form at all (placed after the hooks above). */
  if (auth.isAuthenticated) {
    return <SignedInPanel delay={delay} onOpenPortal={onOpenPortal} />;
  }

  /* Forgotten password → the three-step card takes this one's place. */
  if (mode === 'reset') {
    return (
      <ResetPassword
        delay={delay}
        initialEmail={values.email}
        onCancel={() => setMode('signin')}
        onDone={(email) => {
          setMode('signin');
          setValues({ email: email || '', password: '' });
          setErrors({});
          setAttempted(false);
          setNotice({ tone: 'success', text: t.reset.doneNotice });
          window.setTimeout(() => passwordRef.current?.focus({ preventScroll: true }), 0);
        }}
      />
    );
  }

  const change = (key) => (event) => {
    const next = { ...values, [key]: event.target.value };
    setValues(next);
    if (attempted) setErrors(validate(next, t));
    if (notice) setNotice(null);
  };

  const trackCaps = (event) => {
    if (typeof event.getModifierState === 'function') setCaps(event.getModifierState('CapsLock'));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    const found = validate(values, t);
    setErrors(found);
    if (found.email) return emailRef.current?.focus();
    if (found.password) return passwordRef.current?.focus();

    setPhase('loading');
    setNotice(null);
    try {
      await auth.signIn({ email: values.email.trim(), password: values.password });
      setNotice({ tone: 'success', text: t.success });
      setValues({ email: '', password: '' });
      onOpenPortal(); // straight into the factsheets
    } catch (err) {
      setNotice({
        tone: err?.code === 'UNAVAILABLE' || err?.code === 'NETWORK' ? 'info' : 'error',
        text: err?.message || t.errors.generic,
      });
    } finally {
      setPhase('done');
    }
  };

  const NoticeIcon = notice?.tone === 'success' ? CheckCircle2 : notice?.tone === 'error' ? AlertCircle : Info;

  const ended =
    auth.endedReason === 'disabled'
      ? portal.session.disabled
      : auth.endedReason === 'expired'
        ? portal.session.expired
        : null;

  return (
    <Reveal
      as="form"
      className="login-card"
      variant="scale"
      delay={delay}
      onSubmit={submit}
      noValidate
      aria-labelledby="login-title"
      aria-describedby="login-sub"
      aria-busy={busy}
    >
      <span id="investor-login" className="login-card__anchor" aria-hidden="true" />

      <header className="login-card__head">
        <span className="login-card__badge" aria-hidden="true">
          <LockKeyhole />
        </span>
        <div>
          <p className="login-card__eyebrow">{t.eyebrow}</p>
          <h3 className="login-card__title" id="login-title">
            {t.title}
          </h3>
        </div>
      </header>
      <p className="login-card__sub" id="login-sub">
        {t.subtitle}
      </p>

      {ended && (
        <p className="login-card__notice login-card__notice--info lc-signed__ended">
          <Info aria-hidden="true" />
          <span>{ended}</span>
        </p>
      )}

      <div className="login-card__fields">
        <Field
          id="login-email"
          inputRef={emailRef}
          icon={Mail}
          label={t.email}
          type="email"
          placeholder={t.emailPlaceholder}
          value={values.email}
          onChange={change('email')}
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          disabled={busy}
          error={errors.email}
        />

        <Field
          id="login-password"
          inputRef={passwordRef}
          icon={LockKeyhole}
          label={t.password}
          type={show ? 'text' : 'password'}
          placeholder={t.passwordPlaceholder}
          value={values.password}
          onChange={change('password')}
          onKeyDown={trackCaps}
          onKeyUp={trackCaps}
          onBlur={() => setCaps(false)}
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          required
          disabled={busy}
          error={errors.password}
          note={
            caps && (
              <p className="lc-field__note" id="login-password-note">
                <ArrowBigUp aria-hidden="true" />
                {t.capsLock}
              </p>
            )
          }
          trailing={
            <button
              type="button"
              className="lc-field__toggle"
              onMouseDown={(event) => event.preventDefault()}
              onClick={togglePassword}
              aria-label={show ? t.hidePassword : t.showPassword}
              aria-pressed={show}
              aria-controls="login-password"
              title={show ? t.hidePassword : t.showPassword}
              disabled={busy}
            >
              {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
          }
        />
      </div>

      <button type="submit" className="login-card__submit" disabled={busy}>
        {busy ? (
          <>
            <Loader2 className="login-card__spin" aria-hidden="true" />
            <span>{t.submitting}</span>
          </>
        ) : (
          <>
            <span>{t.submit}</span>
            <ArrowRight aria-hidden="true" />
          </>
        )}
      </button>

      <p className="lc-forgot">
        <button type="button" className="lc-linkbtn" onClick={() => setMode('reset')} disabled={busy}>
          {t.forgot}
        </button>
      </p>

      <div className="login-card__live" role="status" aria-live="polite">
        {notice && (
          <p className={`login-card__notice login-card__notice--${notice.tone}`}>
            <NoticeIcon aria-hidden="true" />
            <span>{notice.text}</span>
          </p>
        )}
      </div>

      <footer className="login-card__foot">
        <p className="login-card__secure">
          <ShieldCheck aria-hidden="true" />
          {t.restricted}
        </p>
        <p className="login-card__help">
          {t.help}{' '}
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
      </footer>
    </Reveal>
  );
}
