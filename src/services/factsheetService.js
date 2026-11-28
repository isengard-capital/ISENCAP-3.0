import api from '../lib/api';

/* ──────────────────────────────────────────────────────────────────────────
   Factsheet service (identical to the current site).

   Every route here needs a session — there is no public read. The file
   arrives as a blob on an authenticated request and is handed to the browser
   from memory, so a factsheet is never a plain URL.
   ────────────────────────────────────────────────────────────────────────── */

/** GET /api/factsheets → { factsheets, canManage } */
export async function listFactsheets() {
  const { data } = await api.get('/factsheets');
  return data;
}

/** GET /api/factsheets/:id → one row */
export async function getFactsheet(id) {
  const { data } = await api.get(`/factsheets/${id}`);
  return data.factsheet;
}

/* ── The PDF itself ────────────────────────────────────────────────────── */

function filenameFrom(headers, fallback) {
  const cd = headers?.['content-disposition'] || '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  return match ? decodeURIComponent(match[1]) : fallback;
}

async function fetchBlob(id, { preview = false } = {}) {
  // `preview=1` asks the API not to count this as a download.
  const response = await api.get(`/factsheets/${id}/download${preview ? '?preview=1' : ''}`, {
    responseType: 'blob',
  });
  return {
    blob: new Blob([response.data], { type: response.data.type || 'application/pdf' }),
    headers: response.headers,
  };
}

/** The PDF itself, as a Blob. */
export async function factsheetFile(id, { preview = true } = {}) {
  const { blob } = await fetchBlob(id, { preview });
  return blob;
}

/** Download a factsheet to the visitor's computer. */
export async function downloadFactsheet(id, suggestedName = 'factsheet.pdf') {
  const { blob, headers } = await fetchBlob(id);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filenameFrom(headers, suggestedName);
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Open a factsheet in a new tab to read it.
 *
 *  The tab is opened FIRST, empty, and pointed at the file once it has
 *  arrived — opening after an await would be blocked as a pop-up. No
 *  'noopener', because window.open() then returns null even on success. */
export async function viewFactsheet(id) {
  const win = window.open('', '_blank');
  if (!win) {
    const err = new Error('Your browser blocked the new tab. Use Download instead, or allow pop-ups for this site.');
    err.code = 'POPUP_BLOCKED';
    throw err;
  }

  try {
    const { blob } = await fetchBlob(id);
    const url = URL.createObjectURL(blob);
    win.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    return url;
  } catch (err) {
    win.close();
    throw err;
  }
}

/* ── Admin ─────────────────────────────────────────────────────────────── */

function toFormData({ file, ...fields }) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    form.append(key, typeof value === 'boolean' ? String(value) : value);
  });
  if (file) form.append('factsheet', file);
  return form;
}

/** POST /api/factsheets — upload a month's factsheet (PDF required). */
export async function createFactsheet(payload, onProgress) {
  const { data } = await api.post('/factsheets', toFormData(payload), {
    onUploadProgress: onProgress
      ? (e) => onProgress(e.total ? Math.round((e.loaded * 100) / e.total) : 0)
      : undefined,
  });
  return data;
}

/** PATCH /api/factsheets/:id — edit the figures, and optionally replace the PDF. */
export async function updateFactsheet(id, payload, onProgress) {
  const { data } = await api.patch(`/factsheets/${id}`, toFormData(payload), {
    onUploadProgress: onProgress
      ? (e) => onProgress(e.total ? Math.round((e.loaded * 100) / e.total) : 0)
      : undefined,
  });
  return data;
}

/** DELETE /api/factsheets/:id — removes the record and the file. */
export async function deleteFactsheet(id) {
  const { data } = await api.delete(`/factsheets/${id}`);
  return data;
}
