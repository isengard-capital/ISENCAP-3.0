import api from '../lib/api';
import { readSession, saveSession } from '../lib/session';

/* ──────────────────────────────────────────────────────────────────────────
   Auth service — every sign-in related request in one place (identical to
   the current site). Each function returns just the useful part of the
   response and lets errors through unchanged.
   ────────────────────────────────────────────────────────────────────────── */

/** POST /api/auth/login → { token, expiresAt, user } */
export async function login({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
}

/** GET /api/auth/me → the account behind the stored token (confirms it still works). */
export async function fetchMe() {
  const { data } = await api.get('/auth/me');
  return data.user;
}

/** POST /api/auth/logout — the browser drops the token either way. */
export async function logout() {
  try {
    await api.post('/auth/logout');
  } catch {
    /* already invalid, or the API is down — signing out locally is what matters */
  }
}

/** PATCH /api/auth/password — an investor changing their own password. */
export async function changeOwnPassword({ currentPassword, newPassword }) {
  const { data } = await api.patch('/auth/password', { currentPassword, newPassword });
  if (data?.token) {
    const current = readSession();
    saveSession({
      token: data.token,
      user: data.user || current?.user,
      expiresAt: data.expiresAt,
    });
  }
  return data;
}

/* ── Forgotten password ─────────────────────────────────────────────────────
   Three calls in order: ask for a code, trade the code for a ticket, trade
   the ticket for a new password. */

/** POST /api/auth/forgot-password → { message, expiresInMinutes } */
export async function requestPasswordReset({ email }) {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
}

/** POST /api/auth/verify-reset-code → { ticket, expiresInMinutes } */
export async function verifyResetCode({ email, code }) {
  const { data } = await api.post('/auth/verify-reset-code', { email, code });
  return data;
}

/** POST /api/auth/reset-password → { message } */
export async function resetPassword({ email, ticket, password }) {
  const { data } = await api.post('/auth/reset-password', { email, ticket, password });
  return data;
}

/* ── Admin: accounts ───────────────────────────────────────────────────── */

/** GET /api/users → { users, counts } */
export async function listUsers(params = {}) {
  const { data } = await api.get('/users', { params });
  return data;
}

/** POST /api/users → { user, message } */
export async function createUser({ name, email, password, company = '', role = 'investor' }) {
  const { data } = await api.post('/users', { name, email, password, company, role });
  return data;
}

/** PATCH /api/users/:id → { user, message } */
export async function updateUser(id, patch) {
  const { data } = await api.patch(`/users/${id}`, patch);
  return data;
}

/** PATCH /api/users/:id/status — 'active' | 'disabled' */
export async function setUserStatus(id, status) {
  const { data } = await api.patch(`/users/${id}/status`, { status });
  return data;
}

/** PATCH /api/users/:id/password — the administrator sets a new password. */
export async function resetUserPassword(id, password) {
  const { data } = await api.patch(`/users/${id}/password`, { password });
  return data;
}

/** DELETE /api/users/:id */
export async function deleteUser(id) {
  const { data } = await api.delete(`/users/${id}`);
  return data;
}
