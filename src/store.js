/* Where the website's content comes from.

   Two modes, chosen by SUPABASE in config.js:
   - empty        -> browser-only. Content is kept in this browser's IndexedDB (only this browser sees it).
   - filled in    -> Supabase. Everyone sees the content; only the signed-in owner can change it.

   This file is loaded by the public site too, so it uses plain fetch and must NOT import
   the Supabase library (that one is loaded only on the admin page, from admin-remote.js). */
import { CONFIG, PROJECTS, BEFORE_AFTER, REVIEWS, SUPABASE } from './config.js';

export const REMOTE = !!(SUPABASE.url && SUPABASE.anonKey);

/* ---------- small IndexedDB wrapper ---------- */
const DB_NAME = 'west-site', STORE = 'kv';

function open() {
  return new Promise(function (resolve, reject) {
    if (!('indexedDB' in window)) { reject(new Error('IndexedDB is not available')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error); };
  });
}
async function kvGet(key) {
  try {
    const db = await open();
    return await new Promise(function (resolve, reject) {
      const q = db.transaction(STORE).objectStore(STORE).get(key);
      q.onsuccess = function () { resolve(q.result || null); };
      q.onerror = function () { reject(q.error); };
    });
  } catch (e) { return null; }
}
async function kvSet(key, value) {
  const db = await open();
  return new Promise(function (resolve, reject) {
    const t = db.transaction(STORE, 'readwrite');
    t.objectStore(STORE).put(value, key);
    t.oncomplete = function () { resolve(); };
    t.onerror = function () { reject(t.error); };
    t.onabort = function () { reject(t.error); };
  });
}
async function kvDelete(key) {
  const db = await open();
  return new Promise(function (resolve, reject) {
    const t = db.transaction(STORE, 'readwrite');
    t.objectStore(STORE).delete(key);
    t.oncomplete = function () { resolve(); };
    t.onerror = function () { reject(t.error); };
  });
}

/* ---------- browser-only mode ---------- */
export function loadLocal() { return kvGet('site'); }
export function saveSite(data) { return kvSet('site', data); }
export function clearSite() { return kvDelete('site'); }

/* ---------- Supabase mode: public read (no library, no login needed) ---------- */
function emptyToNull(data) {
  return data && typeof data === 'object' && Object.keys(data).length ? data : null;
}
/* Reads the content row. Throws if the database cannot be reached (the admin page needs that to
   avoid ever saving over real content with a stale copy). */
export async function fetchRemote(timeoutMs) {
  const ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, timeoutMs || 8000);
  try {
    const res = await fetch(SUPABASE.url.replace(/\/+$/, '') + '/rest/v1/site_content?id=eq.1&select=data', {
      // Legacy anon keys are JWTs and can also go in Authorization. The newer
      // sb_publishable_ keys are not JWTs, so they go in apikey only.
      headers: SUPABASE.anonKey.indexOf('eyJ') === 0
        ? { apikey: SUPABASE.anonKey, Authorization: 'Bearer ' + SUPABASE.anonKey }
        : { apikey: SUPABASE.anonKey },
      signal: ctl.signal
    });
    if (!res.ok) throw new Error('Database answered ' + res.status);
    const rows = await res.json();
    return emptyToNull(rows[0] && rows[0].data);
  } finally { clearTimeout(timer); }
}

/* What the public website calls. Never throws: if the database is slow or down it falls back to
   the last copy this browser saw, and then to what is written in config.js. */
export async function loadSite() {
  if (!REMOTE) return loadLocal();
  try {
    const data = await fetchRemote(4000);
    kvSet('cache', data).catch(function () {});
    return data;
  } catch (e) { return kvGet('cache'); }
}

export function newId() { return Math.random().toString(36).slice(2, 9); }

/* The starting point: whatever is written in config.js. */
export function defaults() {
  return {
    v: 1,
    projects: PROJECTS.map(function (p) { return { id: newId(), title: p.title, cat: p.cat, img: p.img || '', show: true }; }),
    pairs: BEFORE_AFTER.map(function (p) { return { id: newId(), title: p.title, cat: p.cat, before: p.before || '', after: p.after || '', show: true }; }),
    reviews: REVIEWS.map(function (r) { return { id: newId(), name: r.name || '', place: r.place || '', cat: r.cat || '', stars: r.stars == null ? 5 : r.stars, text: r.text || '', show: true }; }),
    details: { phone1: '0743 386 839', phone2: '0795 540 717', whatsapp: CONFIG.whatsapp, location: CONFIG.location || '' }
  };
}

/* Fills any gaps so older or hand-edited backups still work. */
export function normalise(saved) {
  const d = defaults();
  const s = saved && typeof saved === 'object' ? saved : {};
  return {
    v: 1,
    projects: Array.isArray(s.projects) ? s.projects : d.projects,
    pairs: Array.isArray(s.pairs) ? s.pairs : d.pairs,
    reviews: Array.isArray(s.reviews) ? s.reviews : d.reviews,
    details: Object.assign({}, d.details, s.details || {})
  };
}

/* "0743 386 839" or "+256 743 386 839" -> "256743386839" */
export function toIntl(num) {
  let digits = String(num || '').replace(/\D/g, '');
  if (digits.charAt(0) === '0') digits = '256' + digits.slice(1);
  return digits;
}

/* ---------- photos ---------- */
/* Shrinks a photo so it stays light: longest side 1600px, white background, JPEG. Returns a canvas. */
function shrink(file, maxSide) {
  maxSide = maxSide || 1600;
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('That file is not a photo this browser can open.')); };
    img.src = url;
  });
}
/* For browser-only mode: a data URL kept inside the saved content. */
export async function fileToDataUrl(file, maxSide, quality) {
  return (await shrink(file, maxSide)).toDataURL('image/jpeg', quality || 0.82);
}
/* For Supabase mode: a small JPEG file to upload. */
export async function fileToBlob(file, maxSide, quality) {
  const c = await shrink(file, maxSide);
  return new Promise(function (resolve, reject) {
    c.toBlob(function (b) { b ? resolve(b) : reject(new Error('Could not prepare the photo.')); }, 'image/jpeg', quality || 0.82);
  });
}