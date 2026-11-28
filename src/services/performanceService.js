import api from '../lib/api';

/* ──────────────────────────────────────────────────────────────────────────
   Performance service — the two panels of the Performance section (identical
   to the current site). GET is public; a panel set to "signed-in investors
   only" comes back without figures unless the request carries a session.
   ────────────────────────────────────────────────────────────────────────── */

const CACHE_KEY = 'isengard.performance.v1';

/** The last good answer, for when the API cannot be reached. */
export function readCachedPerformance() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    // Never cache a panel's figures that only investors may see.
    const panels = Object.fromEntries(
      Object.entries(data.panels || {}).filter(([, p]) => !p.signInRequired && !p.locked),
    );
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ panels, savedAt: Date.now() }));
  } catch {
    /* storage unavailable — fine */
  }
}

/** GET /api/performance → { panels: { fund, team }, signedIn, canManage } */
export async function getPerformance() {
  const { data } = await api.get('/performance');
  writeCache(data);
  return data;
}

/* ── Admin ─────────────────────────────────────────────────────────────── */

/** GET /api/performance/admin → { panels } with the raw stored series. */
export async function getPerformanceAdmin() {
  const { data } = await api.get('/performance/admin');
  return data;
}

/** POST /api/performance/:kind/preview — what the panel would look like. */
export async function previewPerformance(kind, draft, { signal } = {}) {
  const { data } = await api.post(`/performance/${kind}/preview`, draft, { signal });
  return data.panel;
}

/** PUT /api/performance/:kind — save and publish. */
export async function savePerformance(kind, draft) {
  const { data } = await api.put(`/performance/${kind}`, draft);
  return data;
}

/** POST /api/performance/:kind/reload — replace from server/data/performance.json. */
export async function reloadPerformance(kind) {
  const { data } = await api.post(`/performance/${kind}/reload`);
  return data;
}
