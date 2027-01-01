/* Choisir un point sur une carte détaillée. Fond OpenStreetMap avec du réseau ; sans réseau, carte simplifiée
   (côtes, parcs et localités) dessinée à partir des données de l'appli. */
import { MAP, TOWNS } from './data.js';
import { L, P, noms, cherche, label } from './lieux.js';
const T = 256, wx = lo => (lo + 180) / 360, wy = la => { const s = Math.sin(la * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
const lon = x => x * 360 - 180, lat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;
const COTES = MAP.states.map(([, d]) => d.split('M').filter(Boolean).map(r => r.replace('Z', '').split('L').map(p => { const [x, y] = p.trim().split(' ').map(Number); return [wx(x / MAP.SC / MAP.K + MAP.W0), wy(MAP.N0 - y / MAP.SC)]; })));
const PARC = P.map(p => ({ p, x: wx(p.lon), y: wy(p.lat), x0: wx(p.b[1]), x1: wx(p.b[3]), y0: wy(p.b[2]), y1: wy(p.b[0]), g: p.g.map(r => r.map(([a, b]) => [wx(b), wy(a)])) }));
const LOCS = L.map(l => ({ n: l.n, r: l.r, x: wx(l.lon), y: wy(l.lat) }));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* d : <dialog> déjà ouvert ; dep : { lat, lon, z } ; rend { lat, lon, nom } ou null */
export function choisir(d, dep, position) {
  return new Promise(fini => {
    d.innerHTML = `<div class="cz"><div class="cz-h"><div class="cz-r"><input type="search" placeholder="Aller à un lieu" aria-label="Aller à un lieu" autocomplete="off" autocorrect="off" enterkeyhint="search"><ul class="sugg" hidden></ul></div></div>
    <div class="cz-c" role="application" aria-label="Carte : déplace-la pour placer le repère au bon endroit"><canvas></canvas><div class="cz-t"></div><svg class="cz-p" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7.5-6.8 7.5-12.300a7.5 7.5 0 0 0-15 0C4.5 15.2 12 22 12 22z"/><circle cx="12" cy="9.7" r="2.6"/></svg>
    <div class="zoom"><button type="button" data-z="1" aria-label="Zoomer">+</button><button type="button" data-z="-1" aria-label="Dézoomer">−</button><button type="button" data-moi aria-label="Aller à ma position"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button></div><p class="cz-o">© <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></p><p class="cz-h0" hidden>Sans réseau : carte approximative</p></div>
    <div class="cz-b"><p aria-live="polite"></p><div class="duo"><button type="button" class="btn sec" data-non>Annuler</button><button type="button" class="btn" data-oui>Choisir ce point</button></div></div></div>`;
    const $ = s => d.querySelector(s), box = $('.cz-c'), cv = $('canvas'), ct = $('.cz-t'), c = cv.getContext('2d'), txt = $('.cz-b p'), dpr = Math.min(3, devicePixelRatio || 1);
    let W = 1, H = 1, z = dep.z, x = wx(dep.lon), y = wy(dep.lat), raf = 0, nt = 0, ok = 0, ko = 0, rep = null; const tuiles = new Map(), pts = new Map();
    const borne = () => { z = Math.min(19, Math.max(3, z)); x = Math.min(wx(160), Math.max(wx(95), x)); y = Math.min(wy(-46), Math.max(wy(-8), y)); };
    const plus = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; dessine(); }); };
    function dessine() {
      borne(); const s = T * 2 ** z, X0 = x - W / 2 / s, Y0 = y - H / 2 / s, X1 = X0 + W / s, Y1 = Y0 + H / s;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#CFE7E6'; c.fillRect(0, 0, W, H);
      const trace = R => { for (const r of R) { r.forEach((p, i) => c[i ? 'lineTo' : 'moveTo']((p[0] - X0) * s, (p[1] - Y0) * s)); c.closePath(); } };
      c.fillStyle = '#FBEFD0'; c.strokeStyle = '#C9A65A'; c.lineWidth = 1; for (const R of COTES) { c.beginPath(); trace(R); c.fill(); c.stroke(); }
      if (z > 5) { c.fillStyle = '#CFE3B4'; c.strokeStyle = '#7FA35A'; for (const p of PARC) if (p.x1 > X0 && p.x0 < X1 && p.y1 > Y0 && p.y0 < Y1) { c.beginPath(); trace(p.g); c.fill('evenodd'); c.stroke(); } }
      const u = [], ec = (n, a, b, col, pt) => { c.font = `${pt ? 500 : 600} 13px 'Work Sans', sans-serif`; const w = c.measureText(n).width + 10, X = (a - X0) * s, Y = (b - Y0) * s; if (X < -40 || X > W + 40 || Y < 0 || Y > H || u.some(q => Math.abs(q[1] - Y) < 19 && Math.abs(q[0] - X) < (q[2] + w) / 2)) return; u.push([X, Y, w]); if (pt) { c.fillStyle = '#4A3822'; c.beginPath(); c.arc(X, Y, 2.5, 0, 7); c.fill(); } c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#FFFDF6'; c.strokeText(n, X, Y + (pt ? -6 : 4)); c.fillStyle = col; c.fillText(n, X, Y + (pt ? -6 : 4)); };
      const rk = z < 4.5 ? 1 : z < 6 ? 4 : z < 8 ? 7 : 10; if (z < 9) TOWNS.filter(t => t[4] <= rk).sort((a, b) => a[4] - b[4]).forEach(t => ec(t[0], wx(t[3]), wy(t[2]), '#2A1D0E', true));
      else { LOCS.filter(l => l.x > X0 && l.x < X1 && l.y > Y0 && l.y < Y1).sort((a, b) => a.r - b.r).slice(0, 400).forEach(l => ec(l.n, l.x, l.y, '#2A1D0E', true)); }
      if (z > 8) for (const p of PARC) if (p.x > X0 && p.x < X1 && p.y > Y0 && p.y < Y1) ec(p.p.n, p.x, p.y, '#3C6620');
      // tuiles
      const Z = Math.min(19, Math.ceil(z - .35)), n = 2 ** Z, t = s / n, garde = new Set();
      for (let i = Math.floor(X0 * n); i <= Math.floor(X1 * n); i++) for (let j = Math.floor(Y0 * n); j <= Math.floor(Y1 * n); j++) {
        const k = `${Z}/${i}/${j}`; garde.add(k); if (i < 0 || j < 0 || i >= n || j >= n || tuiles.has(k)) continue;
        const im = new Image(T, T); im.alt = ''; im.draggable = false; im.decoding = 'async'; im.style.opacity = 0; im.style.zIndex = Z; tuiles.set(k, { im, Z, i, j, pret: false });
        im.onload = () => { ok++; ko = 0; im.style.opacity = 1; const q = tuiles.get(k); if (q) q.pret = true; etat(); menage(); }; im.onerror = () => { ko++; im.remove(); etat(); }; im.src = `https://tile.openstreetmap.org/${k}.png`; ct.append(im);
      }
      for (const [, q] of tuiles) { const e = s / 2 ** q.Z; q.im.style.transform = `translate(${(q.i / 2 ** q.Z - X0) * s}px,${(q.j / 2 ** q.Z - Y0) * s}px) scale(${e / T * 1.002})`; }
      vues = garde; menage(); clearTimeout(nt); nt = setTimeout(nomme, 180);
    }
    let vues = new Set();
    /* les anciennes tuiles restent dessous jusqu'à l'arrivée des nouvelles */
    function menage() { const pretes = [...vues].every(k => !tuiles.has(k) || tuiles.get(k).pret || !tuiles.get(k).im.isConnected); for (const [k, q] of tuiles) if (!vues.has(k) && (pretes || !q.pret || tuiles.size > 160)) { q.im.onload = q.im.onerror = null; q.im.remove(); tuiles.delete(k); } }
    function etat() { $('.cz-h0').hidden = ko < 2; $('.cz-o').hidden = !ok; }
    const nomme = () => { const N = noms(lat(y), lon(x)); rep = N; txt.textContent = z < 9 ? 'Zoome et place le repère au bon endroit.' : N[0] || 'Ce point est loin de tout lieu connu.'; $('[data-oui]').disabled = z < 9; };
    const zoom = (dz, X = W / 2, Y = H / 2) => { const s0 = T * 2 ** z; z = Math.min(19, Math.max(3, z + dz)); const s1 = T * 2 ** z; x += (X - W / 2) * (1 / s0 - 1 / s1); y += (Y - H / 2) * (1 / s0 - 1 / s1); plus(); };
    const va = (la, lo, Z) => { x = wx(lo); y = wy(la); z = Z; plus(); };
    let tap = 0, bouge = false;
    box.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; try { box.setPointerCapture(e.pointerId); } catch { } if (!pts.size) bouge = false; pts.set(e.pointerId, [e.clientX, e.clientY]); $('input').blur(); });
    box.addEventListener('pointermove', e => {
      const a = pts.get(e.pointerId); if (!a) return; const b = [e.clientX, e.clientY], s = T * 2 ** z;
      if (pts.size === 1) { if (!bouge && Math.hypot(b[0] - a[0], b[1] - a[1]) < 5) return; bouge = true; x -= (b[0] - a[0]) / s; y -= (b[1] - a[1]) / s; }
      else { bouge = true; const o = [...pts].find(q => q[0] !== e.pointerId)[1], r = box.getBoundingClientRect(), d1 = Math.hypot(a[0] - o[0], a[1] - o[1]), d2 = Math.hypot(b[0] - o[0], b[1] - o[1]); x -= (b[0] - a[0]) / 2 / s; y -= (b[1] - a[1]) / 2 / s; if (d1 > 8 && d2 > 8) zoom(Math.log2(d2 / d1), (b[0] + o[0]) / 2 - r.left, (b[1] + o[1]) / 2 - r.top); }
      pts.set(e.pointerId, b); plus();
    });
    const leve = e => { if (!pts.delete(e.pointerId)) return; if (!bouge && e.type === 'pointerup') { const r = box.getBoundingClientRect(), t = Date.now(); if (t - tap < 320) { zoom(1, e.clientX - r.left, e.clientY - r.top); tap = 0; } else tap = t; } };
    box.addEventListener('pointerup', leve); box.addEventListener('pointercancel', leve);
    box.addEventListener('wheel', e => { e.preventDefault(); const r = box.getBoundingClientRect(); zoom(-e.deltaY / 300, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    const ul = $('.sugg'), inp = $('input'); let S = [];
    const montre = () => { S = cherche(inp.value, 6); ul.innerHTML = S.map((q, i) => `<li><button type="button" data-i="${i}">${esc(label(q))}</button></li>`).join(''); ul.hidden = !S.length; };
    const aller = q => { if (!q) return; inp.value = label(q); inp.blur(); ul.hidden = true; va(q.lat, q.lon, q.parc ? Math.min(13, Math.max(8, 9.5 - Math.log2(Math.max(.02, q.b[2] - q.b[0])))) : 14); };
    inp.oninput = montre; inp.onfocus = () => { if (inp.value) montre(); }; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); aller(S[0]); } };
    d.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.i) aller(S[+b.dataset.i]); else if (b.dataset.z) zoom(+b.dataset.z);
      else if ('moi' in b.dataset) { b.disabled = true; const p = await position(); b.disabled = false; if (p) va(p.latitude, p.longitude, 17); }
      else if ('non' in b.dataset) d.close(); else if ('oui' in b.dataset) { borne(); res = { lat: +lat(y).toFixed(5), lon: +lon(x).toFixed(5), noms: noms(lat(y), lon(x)) }; d.close(); }
    };
    let res = null; const ro = new ResizeObserver(() => { W = box.clientWidth; H = box.clientHeight; cv.width = W * dpr; cv.height = H * dpr; if (W) dessine(); }); ro.observe(box);
    d.addEventListener('close', () => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(nt); fini(res); });
  });
}
