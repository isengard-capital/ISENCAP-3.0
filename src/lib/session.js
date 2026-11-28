import { IS_PREVIEW } from './env';

/* ──────────────────────────────────────────────────────────────────────────
   Session storage — the signed-in investor, kept on this computer for 24
   hours (identical to the current site, same storage key, so a visitor signed
   in on one design is signed in on the other when both share a domain).
   ────────────────────────────────────────────────────────────────────────── */

const KEY = 'isengard.investor-session.v1';

// 24 hours — a fallback for the rare case where the API sends no expiry.
export const SESSION_MS = 24 * 60 * 60 * 1000;

function store() {
  if (IS_PREVIEW) return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The stored session, or null when there isn't one / it has run out. */
export function readSession() {
  const s = store();
  if (!s) return null;
  try {
    const raw = s.getItem(KEY);
    if (!raw) return null;

    const data = JSON.parse(raw);
    if (!data?.token || !data?.user || !data?.expiresAt) {
      s.removeItem(KEY);
      return null;
    }

    if (new Date(data.expiresAt).getTime() <= Date.now()) {
      s.removeItem(KEY);
      return null;
    }
    return data;
  } catch {
    try {
      s.removeItem(KEY);
    } catch {
      /* nothing we can do */
    }
    return null;
  }
}

/** Save a fresh session. `expiresAt` comes from the API (24h from sign-in). */
export function saveSession({ token, user, expiresAt }) {
  const s = store();
  const record = {
    token,
    user,
    expiresAt: expiresAt || new Date(Date.now() + SESSION_MS).toISOString(),
    savedAt: new Date().toISOString(),
  };
  if (!s) return record;
  try {
    s.setItem(KEY, JSON.stringify(record));
  } catch {
    /* storage full or blocked — the session simply won't survive a refresh */
  }
  return record;
}

/** Update just the account details, keeping the same token and expiry. */
export function patchSessionUser(user) {
  const current = readSession();
  if (!current) return null;
  return saveSession({ ...current, user });
}

/** Signing out by hand: delete the stored login details. */
export function clearSession() {
  const s = store();
  if (!s) return;
  try {
    s.removeItem(KEY);
  } catch {
    /* nothing we can do */
  }
}

/** Milliseconds until the session runs out (0 when there is none). */
export function sessionTimeLeft() {
  const current = readSession();
  if (!current) return 0;
  return Math.max(0, new Date(current.expiresAt).getTime() - Date.now());
}

export function readToken() {
  return readSession()?.token || null;
}
