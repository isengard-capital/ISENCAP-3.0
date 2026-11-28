import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { contact, site } from '../content';
import {
  requestPasswordReset,
  resetPassword as resetPasswordRequest,
  verifyResetCode,
} from '../services/authService';
import Reveal from './Reveal';
import Field from './LoginField';
import './InvestorLogin.css';
import './InvestorLogin.reset.css';

/* Show / hide password on the two new-password fields — clicking the eye never
   takes focus away from the input, and the caret stays where it was. */
function useReveal(inputRef) {
  const [show, setShow] = useState(false);
  const caretRef = useRef(null);

  const toggle = () => {
    const el = inputRef.current;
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
    const el = inputRef.current;
    const caret = caretRef.current;
    if (!el || !caret) return undefined;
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
  }, [show, inputRef]);

  return { show, toggle, hide: () => setShow(false) };
}

function RevealButton({ show, onToggle, controls, disabled }) {
  const label = show ? contact.login.hidePassword : contact.login.showPassword;
  return (
    <button
      type="button"
      className="lc-field__toggle"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onToggle}
      aria-label={label}
      aria-pressed={show}
      aria-controls={controls}
      title={label}
      disabled={disabled}
    >
      {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
    </button>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   ResetPassword — the forgotten-password card (same three steps and the same
   API calls as the current site):

     1  email     → the API emails a six-digit code
     2  code      → the code is traded for a single-use ticket
     3  password  → the ticket is traded for the new password

   An address that is not on the investor list stays on step 1 with the
   reason under the field (EMAIL_NOT_FOUND).
   ────────────────────────────────────────────────────────────────────────── */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 10;
const RESEND_SECONDS = 60;

const STEPS = ['email', 'code', 'password'];

export default function ResetPassword({ delay = 150, initialEmail = '', onCancel, onDone }) {
  const t = contact.login.reset;

  const [step, setStep] = useState('email'); // email | code | password | done
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [ticket, setTicket] = useState('');

  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [cooldown, setCooldown] = useState(0);

  const emailRef = useRef(null);
  const codeRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const reveal = useReveal(passwordRef);
  const revealConfirm = useReveal(confirmRef);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = window.setInterval(() => setCooldown((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  useEffect(() => {
    const target = step === 'code' ? codeRef.current : step === 'password' ? passwordRef.current : null;
    if (target) target.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    if (step !== 'password') {
      reveal.hide();
      revealConfirm.hide();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const fail = (err, fallback) => {
    setNotice({
      tone: err?.code === 'NETWORK' || err?.code === 'MAIL_FAILED' ? 'info' : 'error',
      text: err?.message || fallback,
    });
  };

  /* ── 1 · ask for a code ────────────────────────────────────────────── */

  const sendCode = async (event) => {
    if (event) event.preventDefault();
    if (busy) return;

    const address = email.trim();
    if (!address) return setErrors({ email: t.errors.emailRequired });
    if (!EMAIL_RE.test(address)) return setErrors({ email: t.errors.emailInvalid });

    setErrors({});
    setBusy(true);
    setNotice(null);
    try {
      const data = await requestPasswordReset({ email: address });
      const sentTo = data?.email || address;
      setEmail(sentTo);
      setCode('');
      setStep('code');
      setCooldown(RESEND_SECONDS);
      setNotice({ tone: 'info', text: data?.message || t.sent.replace('{email}', sentTo) });
    } catch (err) {
      if (err?.code === 'EMAIL_NOT_FOUND') {
        setStep('email');
        setCode('');
        setCooldown(0);
        setErrors({ email: err.message || t.errors.emailNotFound || t.errors.generic });
        window.setTimeout(() => emailRef.current?.focus({ preventScroll: true }), 0);
        return;
      }
      fail(err, t.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  /* ── 2 · trade it for a ticket ─────────────────────────────────────── */

  const checkCode = async (event) => {
    event.preventDefault();
    if (busy) return;

    const digits = code.replace(/\D/g, '');
    if (digits.length !== 6) return setErrors({ code: t.errors.codeLength });

    setErrors({});
    setBusy(true);
    setNotice(null);
    try {
      const data = await verifyResetCode({ email, code: digits });
      setTicket(data.ticket);
      setPassword('');
      setConfirm('');
      setStep('password');
    } catch (err) {
      if (err?.code === 'CODE_ATTEMPTS') {
        setCode('');
        setNotice({ tone: 'error', text: err.message });
      } else {
        setErrors({ code: err?.message || t.errors.generic });
      }
    } finally {
      setBusy(false);
    }
  };

  /* ── 3 · set the new password ──────────────────────────────────────── */

  const savePassword = async (event) => {
    event.preventDefault();
    if (busy) return;

    const found = {};
    if (!password) found.password = t.errors.passwordRequired;
    else if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      found.password = t.errors.passwordRule;
    } else if (/\s/.test(password)) found.password = t.errors.passwordSpaces;
    if (!found.password && confirm !== password) found.confirm = t.errors.mismatch;

    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setNotice(null);
    try {
      await resetPasswordRequest({ email, ticket, password });
      setStep('done');
      setPassword('');
      setConfirm('');
      setTicket('');
    } catch (err) {
      if (err?.code === 'TICKET_INVALID') {
        setStep('email');
        setTicket('');
      }
      fail(err, t.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  const index = Math.max(0, STEPS.indexOf(step));
  const done = step === 'done';
  const NoticeIcon = notice?.tone === 'success' ? CheckCircle2 : notice?.tone === 'error' ? AlertCircle : Info;

  return (
    <Reveal
      as="form"
      className="login-card login-card--reset"
      variant="scale"
      delay={delay}
      noValidate
      aria-labelledby="reset-title"
      aria-busy={busy}
      onSubmit={done ? (e) => e.preventDefault() : step === 'email' ? sendCode : step === 'code' ? checkCode : savePassword}
    >
      <span id="investor-login" className="login-card__anchor" aria-hidden="true" />

      <header className="login-card__head">
        <span className="login-card__badge" aria-hidden="true">
          {done ? <ShieldCheck /> : <KeyRound />}
        </span>
        <div>
          <p className="login-card__eyebrow">{t.eyebrow}</p>
          <h3 className="login-card__title" id="reset-title">
            {done ? t.doneTitle : t.title}
          </h3>
        </div>
      </header>

      {!done && (
        <ol className="lc-steps" aria-label={t.stepsLabel}>
          {t.steps.map((label, i) => (
            <li
              key={label}
              className={`lc-steps__item${i === index ? ' is-current' : ''}${i < index ? ' is-done' : ''}`}
              aria-current={i === index ? 'step' : undefined}
            >
              <span className="lc-steps__dot" aria-hidden="true">
                {i < index ? <Check /> : i + 1}
              </span>
              <span className="lc-steps__label">{label}</span>
            </li>
          ))}
        </ol>
      )}

      <p className="login-card__sub">
        {done
          ? t.doneBody
          : step === 'email'
            ? t.emailBody
            : step === 'code'
              ? t.codeBody.replace('{email}', email)
              : t.passwordBody}
      </p>

      {step === 'email' && (
        <>
          <div className="login-card__fields">
            <Field
              id="reset-email"
              inputRef={emailRef}
              icon={Mail}
              label={contact.login.email}
              type="email"
              placeholder={contact.login.emailPlaceholder}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors({});
              }}
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={busy}
              error={errors.email}
            />
          </div>

          <button type="submit" className="login-card__submit" disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="login-card__spin" aria-hidden="true" />
                <span>{t.sending}</span>
              </>
            ) : (
              <>
                <span>{t.sendCta}</span>
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </button>
        </>
      )}

      {step === 'code' && (
        <>
          <div className="login-card__fields">
            <Field
              id="reset-code"
              inputRef={codeRef}
              icon={KeyRound}
              label={t.codeLabel}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={6}
              placeholder={t.codePlaceholder}
              className="lc-field__input lc-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                if (errors.code) setErrors({});
              }}
              required
              disabled={busy}
              error={errors.code}
            />
          </div>

          <button type="submit" className="login-card__submit" disabled={busy || code.length !== 6}>
            {busy ? (
              <>
                <Loader2 className="login-card__spin" aria-hidden="true" />
                <span>{t.checking}</span>
              </>
            ) : (
              <>
                <span>{t.verifyCta}</span>
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </button>

          <p className="lc-resend">
            {cooldown > 0 ? (
              <span className="lc-resend__wait">{t.resendIn.replace('{s}', String(cooldown))}</span>
            ) : (
              <button type="button" className="lc-linkbtn" onClick={() => sendCode()} disabled={busy}>
                {t.resendCta}
              </button>
            )}
            <span className="lc-resend__hint">{t.spamHint}</span>
          </p>
        </>
      )}

      {step === 'password' && (
        <>
          <div className="login-card__fields">
            <Field
              id="reset-password"
              inputRef={passwordRef}
              icon={LockKeyhole}
              label={t.passwordLabel}
              type={reveal.show ? 'text' : 'password'}
              placeholder={t.passwordPlaceholder}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors({ ...errors, password: undefined });
              }}
              autoComplete="new-password"
              autoCapitalize="none"
              spellCheck={false}
              minLength={PASSWORD_MIN}
              maxLength={PASSWORD_MAX}
              required
              disabled={busy}
              error={errors.password}
              note={
                <p className="lc-field__note" id="reset-password-note">
                  <Info aria-hidden="true" />
                  {t.passwordRule}
                </p>
              }
              trailing={
                <RevealButton show={reveal.show} onToggle={reveal.toggle} controls="reset-password" disabled={busy} />
              }
            />

            <Field
              id="reset-confirm"
              inputRef={confirmRef}
              icon={LockKeyhole}
              label={t.confirmLabel}
              type={revealConfirm.show ? 'text' : 'password'}
              placeholder={t.confirmPlaceholder}
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                if (errors.confirm) setErrors({ ...errors, confirm: undefined });
              }}
              autoComplete="new-password"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={PASSWORD_MAX}
              required
              disabled={busy}
              error={errors.confirm}
              trailing={
                <RevealButton
                  show={revealConfirm.show}
                  onToggle={revealConfirm.toggle}
                  controls="reset-confirm"
                  disabled={busy}
                />
              }
            />
          </div>

          <button type="submit" className="login-card__submit" disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="login-card__spin" aria-hidden="true" />
                <span>{t.saving}</span>
              </>
            ) : (
              <>
                <span>{t.saveCta}</span>
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </button>
        </>
      )}

      {done && (
        <button type="button" className="login-card__submit lc-done" onClick={() => onDone && onDone(email)}>
          <span>{t.doneCta}</span>
          <ArrowRight aria-hidden="true" />
        </button>
      )}

      <div className="login-card__live" role="status" aria-live="polite">
        {notice && (
          <p className={`login-card__notice login-card__notice--${notice.tone}`}>
            <NoticeIcon aria-hidden="true" />
            <span>{notice.text}</span>
          </p>
        )}
      </div>

      <footer className="login-card__foot">
        {!done && (
          <button type="button" className="lc-linkbtn lc-back" onClick={onCancel} disabled={busy}>
            <ArrowLeft aria-hidden="true" />
            {t.back}
          </button>
        )}
        <p className="login-card__help">
          {contact.login.help} <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
      </footer>
    </Reveal>
  );
}
