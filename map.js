import { MAP, TOWNS } from './data.js';
export const project = (lat, lon) => [(lon - MAP.W0) * MAP.K * MAP.SC, (MAP.N0 - lat) * MAP.SC];
const paths = MAP.states.map(([k, d]) => [k, new Path2D(d)]);
const ctx = document.createElement('canvas').getContext('2d');
export function km(a, b, c, d) { const r = Math.PI / 180, s = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); }
export function nearest(lat, lon) { let m = 1e9, t; for (const q of TOWNS) { const k = km(lat, lon, q[2], q[3]); if (k < m) { m = k; t = q; } } return { t, km: m }; }
export function stateOf(lat, lon) {
  const [x, y] = project(lat, lon); for (const [k, p] of [...paths].sort((a, b) => (b[0] === 'ACT') - (a[0] === 'ACT'))) if (ctx.isPointInPath(p, x, y)) return k;
  const n = nearest(lat, lon); return n.km < 60 ? n.t[1] : null;
}
export function placeName(lat, lon) {
  const n = nearest(lat, lon); if (n.km > 700) return '';
  return n.km < 4 ? `${n.t[0]} (${n.t[1]})` : `À ${Math.round(n.km)} km de ${n.t[0]} (${n.t[1]})`;
}
export function townAt(name) { const s = name.trim().toLowerCase(); const L = TOWNS.filter(t => t[0].toLowerCase() === s || `${t[0]} (${t[1]})`.toLowerCase() === s); return L.length === 1 ? L[0] : null; }
const NOMS = { WA: [330, 380], NT: [505, 260], SA: [585, 510], QLD: [770, 330], NSW: [800, 580], VIC: [762, 703], TAS: [792, 852] };

export function mount(box, obs, color, onPick) {
  box.innerHTML = `<svg class="carte" role="img" aria-label="Carte d’Australie avec ${obs.length} observations"><g class="mer"></g><g class="etats">${MAP.states.map(([, d]) => `<path d="${d}"/>`).join('')}</g><g class="noms"></g><g class="villes"></g><g class="pins"></g></svg><div class="zoom"><button type="button" data-z="1.7" aria-label="Zoomer">+</button><button type="button" data-z=".59" aria-label="Dézoomer">−</button><button type="button" data-z="0" aria-label="Voir toute l’Australie">⤢</button></div>`;
  const svg = box.querySelector('svg'), pins = box.querySelector('.pins'), noms = box.querySelector('.noms'), villes = box.querySelector('.villes');
  const pts = obs.map(o => ({ o, p: project(o.lat, o.lon) }));
  let W, H, v, base;
  const fit = () => { W = svg.clientWidth || 360; H = svg.clientHeight || 400; const s = Math.max((MAP.w + 30) / W, (MAP.h + 30) / H); base = s; if (!v) v = { s, x: MAP.w / 2 - W * s / 2, y: MAP.h / 2 - H * s / 2 }; draw(); };
  function clamp() { v.s = Math.min(base, Math.max(base / 60, v.s)); const w = W * v.s, h = H * v.s, c = (val, lo, hi, sz) => sz >= hi - lo ? (lo + hi - sz) / 2 : Math.min(hi - sz, Math.max(lo, val)); v.x = c(v.x, -15, MAP.w + 15, w); v.y = c(v.y, -15, MAP.h + 15, h); }
  function draw() {
    clamp(); const s = v.s; svg.setAttribute('viewBox', `${v.x} ${v.y} ${W * s} ${H * s}`);
    noms.innerHTML = Object.entries(NOMS).map(([k, [x, y]]) => `<text x="${x}" y="${y}" font-size="${13 * s}">${k}</text>`).join('');
    const z = base / s, rk = z > 7 ? 10 : z > 3.2 ? 7 : z > 1.6 ? 4 : 1, used = [];
    const G = []; for (const q of pts) { const c = G.find(c => Math.hypot(c.x - q.p[0], c.y - q.p[1]) < 26 * s); if (c) c.L.push(q.o); else G.push({ x: q.p[0], y: q.p[1], L: [q.o] }); }
    villes.innerHTML = TOWNS.filter(t => t[4] <= rk).sort((a, b) => a[4] - b[4]).map(t => { const [x, y] = project(t[2], t[3]), X = (x - v.x) / s, Y = (y - v.y) / s; if (X < -20 || Y < -10 || X > W + 20 || Y > H + 10) return ''; const pin = G.some(c => Math.hypot(c.x - x, c.y - y) < 15 * s) ? 15 : 5, w = t[0].length * 6 + pin + 8, g = X + w > W - 4; const X0 = g ? X - w : X; if (used.some(u => Math.abs(u[1] - Y) < 15 && X0 < u[0] + u[2] && u[0] < X0 + w)) return ''; used.push([X0, Y, w]); return `<circle cx="${x}" cy="${y}" r="${1.8 * s}"/><text x="${x + (g ? -pin : pin) * s}" text-anchor="${g ? 'end' : 'start'}" y="${y + 3.5 * s}" font-size="${10.5 * s}">${t[0]}</text>`; }).join('');
    pins.innerHTML = G.map((c, i) => `<g data-i="${i}" role="button" tabindex="0" aria-label="${c.L.length} observation${c.L.length > 1 ? 's' : ''}"><circle cx="${c.x}" cy="${c.y}" r="${22 * s}" fill="transparent"/><circle class="pt" cx="${c.x}" cy="${c.y}" r="${(c.L.length > 1 ? 12 : 8) * s}" stroke-width="${2 * s}" fill="${color(c.L[0])}"/>${c.L.length > 1 ? `<text x="${c.x}" y="${c.y + 4 * s}" font-size="${11 * s}">${c.L.length}</text>` : ''}</g>`).join('');
    pins.onclick = e => { const g = e.target.closest('g[data-i]'); if (g && !moved) onPick(G[g.dataset.i].L); };
    pins.onkeydown = e => { if (e.key === 'Enter') { const g = e.target.closest('g[data-i]'); if (g) onPick(G[g.dataset.i].L); } };
  }
  const zoom = (k, X, Y) => { const s0 = v.s; v.s *= 1 / k; v.s = Math.min(base, Math.max(base / 60, v.s)); v.x += X * (s0 - v.s); v.y += Y * (s0 - v.s); draw(); };
  const P = new Map(); let moved = false, d0 = 0, raf = 0;
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  svg.addEventListener('pointerdown', e => { if (!P.size) moved = false; P.set(e.pointerId, [e.clientX, e.clientY]); });
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  function move(e) {
    const a = P.get(e.pointerId); if (!a) return; const n = [e.clientX, e.clientY], r = svg.getBoundingClientRect();
    if (P.size === 1) { const dx = n[0] - a[0], dy = n[1] - a[1]; if (!moved && Math.hypot(dx, dy) < 6) return; moved = true; v.x -= dx * v.s; v.y -= dy * v.s; P.set(e.pointerId, n); later(); }
    else if (P.size === 2) { moved = true; const o = [...P].find(([i]) => i !== e.pointerId)[1], d1 = Math.hypot(a[0] - o[0], a[1] - o[1]), d2 = Math.hypot(n[0] - o[0], n[1] - o[1]); P.set(e.pointerId, n); if (d1 > 0) { const s0 = v.s, X = (n[0] + o[0]) / 2 - r.left, Y = (n[1] + o[1]) / 2 - r.top; v.s = Math.min(base, Math.max(base / 60, v.s * d1 / d2)); v.x += X * (s0 - v.s) - (n[0] - a[0]) / 2 * v.s; v.y += Y * (s0 - v.s) - (n[1] - a[1]) / 2 * v.s; later(); } }
  }
  function up(e) { P.delete(e.pointerId); }
  svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.25 : .8, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  box.querySelector('.zoom').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = +b.dataset.z; if (k) zoom(k, W / 2, H / 2); else { v = null; fit(); } };
  const ro = new ResizeObserver(fit); ro.observe(svg);
  return () => { ro.disconnect(); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
}
