/* Tout reste sur le téléphone : observations et photos dans IndexedDB. */
const DB = 'carnet-australie';
let db;
const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
export async function open() {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => {
    const d = r.result;
    d.createObjectStore('obs', { keyPath: 'id' });
    d.createObjectStore('photos', { keyPath: 'id' });
    d.createObjectStore('extra', { keyPath: 'id' });
    d.createObjectStore('meta');
  };
  db = await req(r);
}
const st = (s, m = 'readonly') => db.transaction(s, m).objectStore(s);
export const all = s => req(st(s).getAll());
export const get = (s, k) => req(st(s).get(k));
export const keys = s => req(st(s).getAllKeys());
export function put(s, v, k) {
  return new Promise((ok, ko) => {
    const t = db.transaction(s, 'readwrite'); t.objectStore(s).put(v, k);
    t.oncomplete = () => ok(); t.onerror = t.onabort = () => ko(t.error);
  });
}
export function del(s, k) {
  return new Promise((ok, ko) => {
    const t = db.transaction(s, 'readwrite'); t.objectStore(s).delete(k);
    t.oncomplete = () => ok(); t.onerror = t.onabort = () => ko(t.error);
  });
}
export const uid = () => Date.now().toString(36) + '-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(16).padStart(2, '0')).join('');

/* photo du téléphone -> JPEG de taille raisonnable */
export async function shrink(file, max = 1400) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .82));
    if (!b) throw new Error('image');
    return { id: uid(), buf: await b.arrayBuffer(), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}
const urls = new Map();
export async function photoURL(id) {
  if (urls.has(id)) return urls.get(id);
  const p = await get('photos', id); if (!p) return null;
  const u = URL.createObjectURL(new Blob([p.buf], { type: 'image/jpeg' })); urls.set(id, u); return u;
}
function b64(buf) { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); }
function unb64(s) { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; }

export async function exportBlob(defis = {}) {
  const obs = await all('obs'), extra = await all('extra');
  const parts = ['{"app":"carnet-australie","version":1,"date":' + JSON.stringify(new Date().toISOString()) + ',"defis":' + JSON.stringify(defis) + ',"extra":' + JSON.stringify(extra) + ',"obs":' + JSON.stringify(obs) + ',"photos":['];
  let first = true;
  for (const id of await keys('photos')) {
    const p = await get('photos', id);
    parts.push(new Blob([(first ? '' : ',') + JSON.stringify({ id: p.id, w: p.w, h: p.h, data: b64(p.buf) })])); first = false;
  }
  parts.push(']}');
  return new Blob(parts, { type: 'application/json' });
}
export async function importText(txt) {
  let j; try { j = JSON.parse(txt); } catch { throw new Error('format'); }
  if (!j || j.app !== 'carnet-australie' || !Array.isArray(j.obs)) throw new Error('format');
  const mine = new Map((await all('obs')).map(o => [o.id, o])); let n = 0;
  for (const p of j.photos || []) if (typeof p.id === 'string' && typeof p.data === 'string') await put('photos', { id: p.id, w: p.w, h: p.h, buf: unb64(p.data) });
  for (const x of j.extra || []) if (typeof x.id === 'string') await put('extra', x);
  for (const o of j.obs) {
    if (typeof o.id !== 'string' || o.sp == null || !/^\d{4}-\d\d-\d\d$/.test(o.date)) continue;
    const m = mine.get(o.id); if (m && (m.maj || 0) >= (o.maj || 0)) continue;
    await put('obs', { ...o, photos: Array.isArray(o.photos) ? o.photos : [] }); n++;
  }
  const D = {}; for (const [k, d] of Object.entries(j.defis || {})) if (/^\d{4}-\d\d$/.test(k) && Array.isArray(d?.ids) && d.ids.every(Number.isInteger)) D[k] = { e: String(d.e || ''), ids: d.ids };
  return { n, total: j.obs.length, defis: D };
}
