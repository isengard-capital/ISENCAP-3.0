import { AlertCircle } from 'lucide-react';

/* ──────────────────────────────────────────────────────────────────────────
   LoginField — one labelled input in the investor card (shared by the sign-in
   and the password-reset cards). Label above, leading icon, an optional
   trailing control (the password eye), its own error line and a note.
   ────────────────────────────────────────────────────────────────────────── */

export default function Field({ id, label, icon: Icon, error, note, trailing, inputRef, ...input }) {
  const describedBy = [error && `${id}-error`, note && `${id}-note`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`lc-field${error ? ' is-invalid' : ''}`}>
      <label className="lc-field__label" htmlFor={id}>
        {label}
      </label>
      <div className={`lc-field__control${trailing ? ' lc-field__control--trailing' : ''}`}>
        <Icon className="lc-field__icon" aria-hidden="true" />
        <input
          ref={inputRef}
          id={id}
          name={id}
          className="lc-field__input"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...input}
        />
        {trailing}
      </div>
      {error && (
        <p className="lc-field__error" id={`${id}-error`}>
          <AlertCircle aria-hidden="true" />
          {error}
        </p>
      )}
      {!error && note}
    </div>
  );
}
