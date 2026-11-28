import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Copy,
  FileUp,
  KeyRound,
  Loader2,
  Pencil,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { portal } from '../portalContent';
import * as authService from '../services/authService';
import * as factsheetService from '../services/factsheetService';
import { MONTHS } from '../lib/months';
import { useConfirm } from './ConfirmDialog';
import { formatDate, formatSize } from './FactsheetList';

/* ──────────────────────────────────────────────────────────────────────────
   AdminConsole — everything the administrator controls (same behaviour as
   the current site):

     Factsheets   upload a month's PDF, edit it, replace the file,
                  publish / unpublish, delete (the file goes too).
     Accounts     create an investor, set their password, disable or
                  re-enable them, set a new password, remove them.

   Guard rails live on the server; this screen hides the buttons that would
   be refused (the primary administrator, and the account in use).
   ────────────────────────────────────────────────────────────────────────── */

const t = portal.admin;
const PW_MIN = 6;
const PW_MAX = 10;

function Notice({ notice, onDismiss }) {
  if (!notice) return null;
  const Icon = notice.tone === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <p className={`ac-notice ac-notice--${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
      <Icon aria-hidden="true" />
      <span>{notice.text}</span>
      {onDismiss && (
        <button type="button" className="ac-notice__close" onClick={onDismiss} aria-label="Dismiss">
          <X aria-hidden="true" />
        </button>
      )}
    </p>
  );
}

function Field({ label, hint, error, children, wide = false }) {
  return (
    <div className={`ac-field${wide ? ' ac-field--wide' : ''}${error ? ' is-invalid' : ''}`}>
      <span className="ac-field__label">{label}</span>
      {children}
      {error ? <span className="ac-field__error">{error}</span> : hint ? <span className="ac-field__hint">{hint}</span> : null}
    </div>
  );
}

/* ── Factsheet PDF — drag-and-drop, or click to choose ──────────────────────
   A drag counter keeps the highlight steady over child elements; dragover
   calls preventDefault() so the drop is allowed; and a window guard stops a
   stray drop elsewhere from navigating the page away from the form. The PDF
   check mirrors the server's own rule. */

function FileDrop({ id, file, onFile, disabled = false, label, hint, error }) {
  const [over, setOver] = useState(false);
  const [rejected, setRejected] = useState(null);
  const depth = useRef(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!file && inputRef.current) inputRef.current.value = '';
    if (file) setRejected(null);
  }, [file]);

  useEffect(() => {
    const swallow = (event) => event.preventDefault();
    window.addEventListener('dragover', swallow);
    window.addEventListener('drop', swallow);
    return () => {
      window.removeEventListener('dragover', swallow);
      window.removeEventListener('drop', swallow);
    };
  }, []);

  const settle = () => {
    depth.current = 0;
    setOver(false);
  };

  const take = (list) => {
    setRejected(null);
    const files = Array.from(list || []);
    if (!files.length) return;
    if (files.length > 1) return setRejected(t.upload.fileOne);

    const picked = files[0];
    const isPdf = picked.type === 'application/pdf' || /\.pdf$/i.test(picked.name);
    if (!isPdf) return setRejected(`“${picked.name}” ${t.upload.fileNotPdf}`);

    return onFile(picked);
  };

  const clear = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setRejected(null);
    onFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const shown = rejected || error;

  return (
    <div className={`ac-field ac-field--wide${shown ? ' is-invalid' : ''}`}>
      <span className="ac-field__label">{label}</span>

      <label
        className={`ac-file${file ? ' has-file' : ''}${over ? ' is-over' : ''}${disabled ? ' is-disabled' : ''}`}
        htmlFor={id}
        onDragEnter={(event) => {
          event.preventDefault();
          if (disabled) return;
          depth.current += 1;
          setOver(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (event.dataTransfer) event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          depth.current -= 1;
          if (depth.current <= 0) settle();
        }}
        onDrop={(event) => {
          event.preventDefault();
          settle();
          if (!disabled) take(event.dataTransfer?.files);
        }}
      >
        <FileUp aria-hidden="true" />

        <span className="ac-file__text">
          {over ? t.upload.fileDropping : file ? file.name : t.upload.filePick}
          {file && !over && <em className="ac-file__size">{formatSize(file.size)}</em>}
        </span>

        {file && !disabled && (
          <button type="button" className="ac-file__clear" onClick={clear} aria-label={t.upload.fileRemove}>
            <X aria-hidden="true" />
          </button>
        )}

        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="application/pdf,.pdf"
          className="ac-file__input"
          disabled={disabled}
          onChange={(event) => take(event.target.files)}
        />
      </label>

      {shown ? (
        <span className="ac-field__error">{shown}</span>
      ) : hint ? (
        <span className="ac-field__hint">{hint}</span>
      ) : null}
    </div>
  );
}

// A password an administrator can hand over: inside 6–10, no ambiguous glyphs.
function suggestPassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint32Array(8);
  (window.crypto || window.msCrypto).getRandomValues(bytes);
  return Array.from(bytes, (n) => alphabet[n % alphabet.length]).join('');
}

/* ══════════════════════════════════════════════════════════════════════════
   Factsheet panel
   ══════════════════════════════════════════════════════════════════════════ */

/* The newest month a factsheet can cover: the one that has just finished
   (January rolls back to December of the previous year). */
function latestPeriod(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

const emptySheet = () => {
  const { year, month } = latestPeriod();
  return {
    id: null,
    periodMonth: month,
    periodYear: year,
    notes: '',
    published: true,
    file: null,
  };
};

function FactsheetPanel({ rows, loading, onChanged, notify }) {
  const confirm = useConfirm();
  const [form, setForm] = useState(emptySheet);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const formRef = useRef(null);

  const editing = !!form.id;
  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const reset = () => {
    setForm(emptySheet());
    setErrors({});
    setProgress(0);
  };

  const startEdit = (row) => {
    setForm({
      id: row.id,
      periodMonth: row.periodMonth,
      periodYear: row.periodYear,
      notes: row.notes || '',
      published: row.published !== false,
      file: null,
    });
    setErrors({});
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const found = {};
    if (!form.periodMonth) found.periodMonth = 'Choose a month.';
    const year = Number(form.periodYear);
    if (!year || year < 2000 || year > 2100) found.periodYear = 'Enter a valid year.';
    if (!editing && !form.file) found.file = 'Attach the factsheet PDF.';
    if (Object.keys(found).length) return setErrors(found);

    setSaving(true);
    setProgress(0);
    try {
      const payload = {
        // No title is sent: the API names every factsheet from the period.
        periodMonth: Number(form.periodMonth),
        periodYear: year,
        notes: form.notes,
        published: form.published,
        file: form.file,
      };
      const data = editing
        ? await factsheetService.updateFactsheet(form.id, payload, setProgress)
        : await factsheetService.createFactsheet(payload, setProgress);

      notify({ tone: 'success', text: data.message });
      reset();
      onChanged();
    } catch (err) {
      notify({ tone: 'error', text: err.message });
      if (err.fields) setErrors(err.fields);
    } finally {
      setSaving(false);
      setProgress(0);
    }
  };

  const togglePublished = async (row) => {
    setBusyId(row.id);
    try {
      const data = await factsheetService.updateFactsheet(row.id, { published: !row.published });
      notify({ tone: 'success', text: data.message });
      onChanged();
    } catch (err) {
      notify({ tone: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (row) => {
    const ok = await confirm({
      ...portal.confirm.deleteFactsheet,
      detail: row.periodLabel,
      icon: Trash2,
    });
    if (!ok) return;
    setBusyId(row.id);
    try {
      const data = await factsheetService.deleteFactsheet(row.id);
      notify({ tone: 'success', text: data.message });
      if (form.id === row.id) reset();
      onChanged();
    } catch (err) {
      notify({ tone: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="ac-panel">
      <form className="ac-card" onSubmit={submit} ref={formRef} noValidate>
        <header className="ac-card__head">
          <span className="ac-card__icon" aria-hidden="true">
            {editing ? <Pencil /> : <UploadCloud />}
          </span>
          <h3>{editing ? t.upload.editTitle : t.upload.title}</h3>
          {editing && (
            <button type="button" className="ac-card__cancel" onClick={reset}>
              {t.upload.cancel}
            </button>
          )}
        </header>

        <div className="ac-grid">
          <Field label={t.upload.month} hint={t.upload.monthHint} error={errors.periodMonth}>
            <select className="ac-input" value={form.periodMonth} onChange={set('periodMonth')} disabled={saving}>
              {MONTHS.map((name, i) => (
                <option value={i + 1} key={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t.upload.year} hint={t.upload.yearHint} error={errors.periodYear}>
            <input
              className="ac-input lnum"
              type="number"
              inputMode="numeric"
              min="2000"
              max="2100"
              step="1"
              value={form.periodYear}
              onChange={set('periodYear')}
              disabled={saving}
            />
          </Field>

          <Field label={t.upload.notes} wide>
            <input
              className="ac-input"
              value={form.notes}
              onChange={set('notes')}
              placeholder={t.upload.notesPlaceholder}
              maxLength={600}
              disabled={saving}
            />
          </Field>

          <FileDrop
            id="factsheet-pdf"
            label={editing ? t.upload.fileReplace : t.upload.file}
            hint={editing ? t.upload.fileKeep : t.upload.fileHint}
            error={errors.file}
            file={form.file}
            disabled={saving}
            onFile={(picked) => {
              setForm((f) => ({ ...f, file: picked }));
              setErrors((x) => ({ ...x, file: undefined }));
            }}
          />
        </div>

        <label className="ac-check">
          <input type="checkbox" checked={form.published} onChange={set('published')} disabled={saving} />
          <span>
            {t.upload.publish}
            <em>{t.upload.publishHint}</em>
          </span>
        </label>

        <div className="ac-card__foot">
          <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="ac-spin" aria-hidden="true" />
                {t.upload.submitting}
                {progress > 0 && progress < 100 ? ` ${progress}%` : ''}
              </>
            ) : (
              <>
                <UploadCloud aria-hidden="true" />
                {editing ? t.upload.submitEdit : t.upload.submit}
              </>
            )}
          </button>
        </div>
      </form>

      <div className="ac-table" role="table" aria-label="Published factsheets">
        {loading ? (
          <p className="ac-empty">
            <Loader2 className="ac-spin" aria-hidden="true" /> Loading…
          </p>
        ) : !rows.length ? (
          <p className="ac-empty">{portal.list.emptyAdmin}</p>
        ) : (
          rows.map((row) => (
            <div className="ac-trow" role="row" key={row.id}>
              <div className="ac-trow__main">
                <p className="ac-trow__title">
                  {row.periodLabel}
                  {row.published === false && <span className="ac-chip ac-chip--draft">{portal.list.draft}</span>}
                </p>
                <p className="ac-trow__meta">
                  {[`${row.downloadCount || 0} ${portal.list.downloads}`, formatDate(row.createdAt)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="ac-trow__actions">
                <button type="button" className="ac-act" onClick={() => startEdit(row)} disabled={busyId === row.id}>
                  <Pencil aria-hidden="true" />
                  <span>{t.manage.edit}</span>
                </button>
                <button type="button" className="ac-act" onClick={() => togglePublished(row)} disabled={busyId === row.id}>
                  {busyId === row.id ? <Loader2 className="ac-spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
                  <span>{row.published ? t.manage.unpublish : t.manage.publishNow}</span>
                </button>
                <button
                  type="button"
                  className="ac-act ac-act--danger"
                  onClick={() => remove(row)}
                  disabled={busyId === row.id}
                >
                  <Trash2 aria-hidden="true" />
                  <span>{t.manage.delete}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Accounts panel
   ══════════════════════════════════════════════════════════════════════════ */

const emptyUser = { name: '', email: '', company: '', password: '', role: 'investor' };

function UsersPanel({ currentUserId, notify }) {
  const confirm = useConfirm();
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({ total: 0, active: 0, disabled: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyUser);
  const [errors, setErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authService.listUsers();
      setUsers(data.users || []);
      setCounts(data.counts || { total: 0, active: 0, disabled: 0 });
    } catch (err) {
      if (err.code !== 'SESSION_EXPIRED' && err.code !== 'ACCOUNT_DISABLED') {
        notify({ tone: 'error', text: err.message });
      }
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const create = async (event) => {
    event.preventDefault();
    if (creating) return;

    const found = {};
    if (!form.name.trim()) found.name = 'Enter a name.';
    if (!form.email.trim()) found.email = 'Enter an email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) found.email = 'That email address does not look right.';
    if (form.password.length < PW_MIN || form.password.length > PW_MAX) {
      found.password = `Between ${PW_MIN} and ${PW_MAX} characters.`;
    } else if (/\s/.test(form.password)) {
      found.password = 'No spaces, please.';
    }
    if (Object.keys(found).length) return setErrors(found);

    setCreating(true);
    try {
      const data = await authService.createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        company: form.company.trim(),
        password: form.password,
        role: form.role,
      });
      notify({ tone: 'success', text: data.message });
      setForm(emptyUser);
      load();
    } catch (err) {
      notify({ tone: 'error', text: err.message });
      if (err.fields) setErrors(err.fields);
    } finally {
      setCreating(false);
    }
  };

  const toggleStatus = async (user) => {
    const next = user.status === 'active' ? 'disabled' : 'active';
    setBusyId(user.id);
    try {
      const data = await authService.setUserStatus(user.id, next);
      notify({ tone: 'success', text: data.message });
      load();
    } catch (err) {
      notify({ tone: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const setPassword = async (user) => {
    // eslint-disable-next-line no-alert
    const next = window.prompt(`${t.users.newPasswordPrompt}\n\n${user.name} (${user.email})`, '');
    if (next === null) return;
    if (next.length < PW_MIN || next.length > PW_MAX || /\s/.test(next)) {
      notify({ tone: 'error', text: `Password must be ${PW_MIN}–${PW_MAX} characters with no spaces.` });
      return;
    }
    setBusyId(user.id);
    try {
      const data = await authService.resetUserPassword(user.id, next);
      notify({ tone: 'success', text: data.message });
    } catch (err) {
      notify({ tone: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (user) => {
    const ok = await confirm({
      ...portal.confirm.removeUser,
      detail: `${user.name} — ${user.email}`,
      icon: Trash2,
    });
    if (!ok) return;
    setBusyId(user.id);
    try {
      const data = await authService.deleteUser(user.id);
      notify({ tone: 'success', text: data.message });
      load();
    } catch (err) {
      notify({ tone: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(form.password);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the password is visible on screen anyway */
    }
  };

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => [u.name, u.email, u.company].filter(Boolean).some((v) => v.toLowerCase().includes(q)));
  }, [users, search]);

  return (
    <div className="ac-panel">
      <form className="ac-card" onSubmit={create} noValidate>
        <header className="ac-card__head">
          <span className="ac-card__icon" aria-hidden="true">
            <UserPlus />
          </span>
          <h3>{t.users.createTitle}</h3>
        </header>

        <div className="ac-grid">
          <Field label={t.users.name} error={errors.name}>
            <input
              className="ac-input"
              value={form.name}
              onChange={set('name')}
              placeholder={t.users.namePlaceholder}
              autoComplete="off"
              disabled={creating}
            />
          </Field>

          <Field label={t.users.email} error={errors.email}>
            <input
              className="ac-input"
              type="email"
              value={form.email}
              onChange={set('email')}
              placeholder={t.users.emailPlaceholder}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={creating}
            />
          </Field>

          <Field label={t.users.company}>
            <input
              className="ac-input"
              value={form.company}
              onChange={set('company')}
              placeholder={t.users.companyPlaceholder}
              autoComplete="off"
              disabled={creating}
            />
          </Field>

          <Field label={t.users.role}>
            <select className="ac-input" value={form.role} onChange={set('role')} disabled={creating}>
              <option value="investor">{t.users.roleInvestor}</option>
              <option value="admin">{t.users.roleAdmin}</option>
            </select>
          </Field>

          <Field label={t.users.password} hint={t.users.passwordRule} error={errors.password} wide>
            <div className="ac-pw">
              <input
                className="ac-input"
                type="text"
                value={form.password}
                onChange={set('password')}
                placeholder={t.users.passwordPlaceholder}
                minLength={PW_MIN}
                maxLength={PW_MAX}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                disabled={creating}
              />
              <button
                type="button"
                className="ac-pw__btn"
                onClick={() => setForm((f) => ({ ...f, password: suggestPassword() }))}
                disabled={creating}
              >
                <KeyRound aria-hidden="true" />
                <span>{t.users.generate}</span>
              </button>
              <button type="button" className="ac-pw__btn" onClick={copyPassword} disabled={!form.password || creating}>
                {copied ? <CheckCircle2 aria-hidden="true" /> : <Copy aria-hidden="true" />}
                <span>{copied ? t.users.copied : t.users.copy}</span>
              </button>
            </div>
          </Field>
        </div>

        <div className="ac-card__foot">
          <button type="submit" className="btn btn--primary btn--sm" disabled={creating}>
            {creating ? (
              <>
                <Loader2 className="ac-spin" aria-hidden="true" />
                {t.users.creating}
              </>
            ) : (
              <>
                <UserPlus aria-hidden="true" />
                {t.users.create}
              </>
            )}
          </button>
        </div>
      </form>

      <div className="ac-listhead">
        <h3>
          <Users aria-hidden="true" />
          {t.users.title}
          <span className="ac-listhead__counts lnum">
            {counts.total} {t.users.countsLabel} · {counts.active} active · {counts.disabled} disabled
          </span>
        </h3>
        <label className="ac-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.users.search}
            aria-label={t.users.search}
          />
        </label>
      </div>

      <div className="ac-table">
        {loading ? (
          <p className="ac-empty">
            <Loader2 className="ac-spin" aria-hidden="true" /> Loading…
          </p>
        ) : !shown.length ? (
          <p className="ac-empty">{t.users.empty}</p>
        ) : (
          shown.map((u) => {
            const isSelf = u.id === currentUserId;
            const locked = u.isPrimaryAdmin || isSelf; // server refuses these anyway
            return (
              <div className={`ac-trow${u.status === 'disabled' ? ' is-disabled' : ''}`} key={u.id}>
                <div className="ac-trow__main">
                  <p className="ac-trow__title">
                    {u.name}
                    <span className={`ac-chip ac-chip--${u.status === 'active' ? 'ok' : 'off'}`}>
                      {u.status === 'active' ? t.users.statusActive : t.users.statusDisabled}
                    </span>
                    {u.role === 'admin' && (
                      <span className="ac-chip ac-chip--admin">
                        <Shield aria-hidden="true" />
                        {u.isPrimaryAdmin ? t.users.primaryAdmin : 'Administrator'}
                      </span>
                    )}
                    {isSelf && <span className="ac-chip">You</span>}
                  </p>
                  <p className="ac-trow__meta">
                    {[u.email, u.company, u.lastLoginAt ? `${t.users.lastLogin} ${formatDate(u.lastLoginAt)}` : t.users.never]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>

                <div className="ac-trow__actions">
                  <button type="button" className="ac-act" onClick={() => setPassword(u)} disabled={busyId === u.id}>
                    <KeyRound aria-hidden="true" />
                    <span>{t.users.resetPassword}</span>
                  </button>

                  {!locked && (
                    <>
                      <button type="button" className="ac-act" onClick={() => toggleStatus(u)} disabled={busyId === u.id}>
                        {busyId === u.id ? (
                          <Loader2 className="ac-spin" aria-hidden="true" />
                        ) : u.status === 'active' ? (
                          <Ban aria-hidden="true" />
                        ) : (
                          <CheckCircle2 aria-hidden="true" />
                        )}
                        <span>{u.status === 'active' ? t.users.disable : t.users.enable}</span>
                      </button>
                      <button
                        type="button"
                        className="ac-act ac-act--danger"
                        onClick={() => remove(u)}
                        disabled={busyId === u.id}
                      >
                        <Trash2 aria-hidden="true" />
                        <span>{t.users.remove}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   The console itself
   ══════════════════════════════════════════════════════════════════════════ */

export default function AdminConsole({ currentUserId, rows, loading, onChanged, tab }) {
  const [notice, setNotice] = useState(null);

  const notify = useCallback((next) => {
    setNotice(next);
    if (next?.tone === 'success') window.setTimeout(() => setNotice(null), 4500);
  }, []);

  return (
    <div className="ac">
      <div className="ac__live" role="status" aria-live="polite">
        <Notice notice={notice} onDismiss={() => setNotice(null)} />
      </div>

      {tab === 'users' ? (
        <UsersPanel currentUserId={currentUserId} notify={notify} />
      ) : (
        <FactsheetPanel rows={rows} loading={loading} onChanged={onChanged} notify={notify} />
      )}
    </div>
  );
}
