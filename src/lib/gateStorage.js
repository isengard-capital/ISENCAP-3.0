import { gate } from '../content';
import { IS_PREVIEW } from './env';

const KEY = 'isengard.entry-gate.v1';

function getStore() {
  if (IS_PREVIEW || gate.remember === 'none') return null;
  try {
    return gate.remember === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function hasAcceptedGate() {
  const store = getStore();
  if (!store) return false;
  try {
    return store.getItem(KEY) === 'accepted';
  } catch {
    return false;
  }
}

export function rememberGate() {
  const store = getStore();
  if (!store) return;
  try {
    store.setItem(KEY, 'accepted');
  } catch {
    /* storage unavailable — the gate will simply show again next visit */
  }
}
