import axios from 'axios';
import { clearSession, readToken } from './session';

/* ──────────────────────────────────────────────────────────────────────────
   The one axios instance every service request goes through — identical in
   behaviour to the current site's lib/api.js, so the alternative site talks
   to the same API in exactly the same way.

   Set VITE_API_URL (with or without /api, with or without a trailing slash):
       VITE_API_URL=http://localhost:5002
       VITE_API_URL=https://api.isengardcap.com

   Request  → attaches the stored Bearer token, if there is one.
   Response → turns every failure into a plain Error with a readable
              `.message` and the API's `.code`, and clears the stored session
              the moment the API says it is no longer valid — but only for a
              request that actually carried a token (a wrong password on
              /auth/login is a failed sign-in, not an expired session).
   ────────────────────────────────────────────────────────────────────────── */

function apiBase(raw) {
  const trimmed = String(raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return 'http://localhost:5002/api';
  return /\/api$/i.test(trimmed) ? trimmed : `${trimmed}/api`;
}

const configured = String(import.meta.env.VITE_API_URL || '').trim();

/* A deployed build with no VITE_API_URL would quietly reach for an API on the
   visitor's own device. The fallback is therefore development-only, and a
   production build without the variable says exactly what is wrong. */
export const apiConfigured = !!configured;
export const isProdWithoutApi = !configured && import.meta.env.PROD;

export const baseURL = apiBase(configured || 'http://localhost:5002');

if (isProdWithoutApi) {
  // eslint-disable-next-line no-console
  console.error(
    '[api] VITE_API_URL was not set when this build was made, so it is falling back to ' +
      'http://localhost:5002 — which only works on a machine running the API itself. ' +
      "Set VITE_API_URL in the host's environment settings and REDEPLOY: adding the " +
      'variable alone changes nothing, because the value is baked in at build time.',
  );
} else if (import.meta.env.DEV) {
  // eslint-disable-next-line no-console
  console.info(`[api] talking to ${baseURL}`);
}

export const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
    /* ngrok's free tier answers a browser's first request with an HTML
       interstitial that carries no CORS headers. This header opts out of it;
       anything not behind ngrok simply ignores it. */
    'ngrok-skip-browser-warning': 'true',
  },
});

/* ── Who to tell when a session dies ────────────────────────────────────── */

let unauthorizedHandler = null;

/** AuthProvider registers here so it can sign the visitor out. */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

/* ── Request: carry the session ─────────────────────────────────────────── */

api.interceptors.request.use((config) => {
  const token = readToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // let the browser set the multipart boundary itself
  if (config.data instanceof FormData) delete config.headers['Content-Type'];
  return config;
});

/* ── Response: unwrap, and normalise every error ────────────────────────── */

// codes that mean "this session is over" rather than "that request failed"
const DEAD_SESSION = new Set(['SESSION_EXPIRED', 'ACCOUNT_DISABLED', 'NO_SESSION']);

function carriedToken(config) {
  const headers = config?.headers;
  if (!headers) return false;
  const value = typeof headers.get === 'function' ? headers.get('Authorization') : headers.Authorization;
  return !!value;
}

/* A failed download (responseType 'blob') carries its JSON error as a Blob —
   read it back so `message` and `code` survive. */
async function readErrorBody(body) {
  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    try {
      return JSON.parse(await body.text());
    } catch {
      return null;
    }
  }
  return body;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!error.response) {
      const offline = axios.isCancel(error) || error.code === 'ERR_CANCELED';
      const err = new Error(
        offline
          ? 'That request was cancelled.'
          : isProdWithoutApi
            ? 'This site has not been given the address of its server, so it is looking for one on your own device. Please let us know — the site needs rebuilding with its API address set.'
            : 'We could not reach the server. Please check your connection and try again.',
      );
      err.code = offline ? 'CANCELLED' : 'NETWORK';
      throw err;
    }

    const status = error.response.status;
    const body = await readErrorBody(error.response.data);
    const code = body?.code;

    const err = new Error(body?.message || fallbackMessage(status));
    err.status = status;
    err.code = code;
    err.fields = body?.fields;

    if (carriedToken(error.config) && (status === 401 || DEAD_SESSION.has(code))) {
      clearSession();
      if (unauthorizedHandler) unauthorizedHandler(err);
    }

    throw err;
  },
);

function fallbackMessage(status) {
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'That could not be found.';
  if (status === 409) return 'That already exists.';
  if (status === 413) return 'That file is too large.';
  if (status === 429) return 'Too many attempts. Please wait a moment and try again.';
  if (status === 503) return 'That service is not available just now. Please try again shortly.';
  if (status >= 500) return 'The server ran into a problem. Please try again shortly.';
  return 'Something went wrong. Please try again.';
}

export default api;
