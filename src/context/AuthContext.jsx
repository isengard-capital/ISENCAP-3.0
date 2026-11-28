import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onUnauthorized } from '../lib/api';
import { clearSession, readSession, saveSession, sessionTimeLeft } from '../lib/session';
import * as authService from '../services/authService';

/* ──────────────────────────────────────────────────────────────────────────
   AuthContext — who is signed in, for the whole site (identical behaviour to
   the current site).

   · A stored session counts straight away, and is confirmed with the API in
     the background; a rejected token is dropped.
   · A timer signs the visitor out at the exact moment the 24 hours run out.
   · signOut() deletes the stored login details immediately.
   ────────────────────────────────────────────────────────────────────────── */

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const stored = useRef(readSession()).current;

  const [user, setUser] = useState(stored?.user || null);
  const [status, setStatus] = useState(stored ? 'checking' : 'ready');
  const [endedReason, setEndedReason] = useState(null);

  const expiryTimer = useRef(null);

  const endSession = useCallback((reason = null) => {
    clearSession();
    setUser(null);
    setEndedReason(reason);
    if (expiryTimer.current) {
      window.clearTimeout(expiryTimer.current);
      expiryTimer.current = null;
    }
  }, []);

  const armExpiry = useCallback(() => {
    if (expiryTimer.current) window.clearTimeout(expiryTimer.current);
    const left = sessionTimeLeft();
    if (left <= 0) return;
    expiryTimer.current = window.setTimeout(() => {
      endSession('expired');
    }, left);
  }, [endSession]);

  useEffect(() => {
    let alive = true;
    if (!stored) return undefined;

    armExpiry();
    authService
      .fetchMe()
      .then((fresh) => {
        if (!alive) return;
        setUser(fresh);
        saveSession({ ...stored, user: fresh });
      })
      .catch((err) => {
        if (!alive) return;
        if (err.code === 'NETWORK') return; // a network blip should not sign someone out
        endSession(err.code === 'ACCOUNT_DISABLED' ? 'disabled' : 'expired');
      })
      .finally(() => {
        if (alive) setStatus('ready');
      });

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const off = onUnauthorized((err) => {
      endSession(err?.code === 'ACCOUNT_DISABLED' ? 'disabled' : 'expired');
    });
    return off;
  }, [endSession]);

  useEffect(
    () => () => {
      if (expiryTimer.current) window.clearTimeout(expiryTimer.current);
    },
    [],
  );

  const signIn = useCallback(
    async ({ email, password }) => {
      const data = await authService.login({ email, password });
      saveSession({ token: data.token, user: data.user, expiresAt: data.expiresAt });
      setUser(data.user);
      setEndedReason(null);
      setStatus('ready');
      armExpiry();
      return data.user;
    },
    [armExpiry],
  );

  const signOut = useCallback(async () => {
    await authService.logout();
    endSession(null);
  }, [endSession]);

  const refresh = useCallback(async () => {
    const fresh = await authService.fetchMe();
    setUser(fresh);
    const current = readSession();
    if (current) saveSession({ ...current, user: fresh });
    return fresh;
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isReady: status === 'ready',
      isAuthenticated: !!user,
      isAdmin: user?.role === 'admin',
      endedReason,
      clearEndedReason: () => setEndedReason(null),
      signIn,
      signOut,
      refresh,
    }),
    [user, status, endedReason, signIn, signOut, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider> (see src/App.jsx).');
  return ctx;
}

export default AuthContext;
