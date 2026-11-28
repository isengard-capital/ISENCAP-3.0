/* ──────────────────────────────────────────────────────────────────────────
   Investor login — the component-free version (identical to the current
   site). Inside React, prefer useAuth().signIn from context/AuthContext.jsx.
   ────────────────────────────────────────────────────────────────────────── */

import { login as loginRequest, logout as logoutRequest } from '../services/authService';
import { clearSession, readSession, saveSession } from './session';

export async function signIn({ email, password }) {
  try {
    const data = await loginRequest({ email, password });
    saveSession({ token: data.token, user: data.user, expiresAt: data.expiresAt });
    return data.user;
  } catch (err) {
    if (err.code === 'NETWORK') {
      const offline = new Error(
        'We could not reach the investor portal just now. Please try again in a moment, or contact us by email for your latest factsheet.',
      );
      offline.code = 'UNAVAILABLE';
      throw offline;
    }
    throw err;
  }
}

/** Manual sign-out: tell the API, then delete the stored login details. */
export async function signOut() {
  await logoutRequest();
  clearSession();
}

/** The signed-in account from storage, or null. Expiry is handled in session.js. */
export function currentUser() {
  return readSession()?.user || null;
}

export function isSignedIn() {
  return !!readSession();
}
