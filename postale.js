/* Carte postale : une image à envoyer, avec le dessin en couleurs, le tampon et un petit mot. */
import { stampCanvas } from './stamp.js';
const W = 1200, H = 1500, SE = "'Fraunces', Georgia, serif", SA = "'Work Sans', Arial, sans-serif", INK = '#2A1D0E', BODY = '#4A3822';
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const mix = (hex, t, b = [255, 253, 246]) => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return `rgb(${v.map((a, i) => Math.round(a * t + b[i] * (1 - t)))})`; };
function coupe(c, t, w, max) { const L = []; let l = ''; for (const m of t.split(/\s+/)) { const n = l ? l + ' ' + m : m; if (l && c.measureText(n).width > w) { L.push(l); l = m; } else l = n; } if (l) L.push(l); if (L.length > max) { L.length = max; let z = L[max - 1]; while (z && c.measureText(z + '…').width > w) z = z.slice(0, -1); L[max - 1] = z.trimEnd() + '…'; } return L; }
export async function carte({ s, o, g, date, mot, photo, credit }) {
  await Promise.all([`600 80px ${SE}`, `italic 400 40px ${SE}`, `400 30px ${SA}`, `600 30px ${SA}`].map(f => document.fonts.load(f, 'Éa')));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.textBaseline = 'alphabetic';
  const T = (t, x, y, f, col, al = 'center') => { c.font = f; c.fillStyle = col; c.textAlign = al; c.fillText(t, x, y); };
  c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, W, H); const F = { x: 44, y: 44, w: W - 88, h: 850 }; c.fillStyle = mix(g.c, .17); c.fillRect(F.x, F.y, F.w, F.h);
  const im = s.img ? await load(s.col) || await load(s.img) : null, ph = photo ? await load(photo) : null;
  const fit = (i, x, y, w, h, bas) => { const k = Math.min(w / i.width, h / i.height), a = i.width * k, b = i.height * k; c.drawImage(i, x + (w - a) / 2, bas ? y + h - b : y + (h - b) / 2, a, b); };
  if (ph) { c.save(); c.beginPath(); c.rect(F.x, F.y, F.w, F.h); c.clip(); const k = Math.max(F.w / ph.width, F.h / ph.height); c.drawImage(ph, F.x + (F.w - ph.width * k) / 2, F.y + (F.h - ph.height * k) / 2, ph.width * k, ph.height * k); c.restore(); }
  else if (im) fit(im, F.x + 70, F.y + 60, F.w - 140, F.h - 130);
  const nomF = n => `600 ${n}px ${SE}`; let n = 84; c.font = nomF(n); while (c.measureText(s.fr).width > W - 150 && n > 46) c.font = nomF(--n);
  let y = 1004; if (ph && im) { c.fillStyle = '#FFFDF6'; c.beginPath(); c.roundRect(F.x + 26, F.y + F.h - 236, 330, 262, 14); c.fill(); fit(im, F.x + 46, F.y + F.h - 220, 290, 230); }
  c.save(); c.translate(W - 224, F.y + F.h - 72); if (ph) { c.fillStyle = '#FFFDF6'; c.beginPath(); c.arc(0, 0, 158, 0, 7); c.fill(); } c.rotate(o.rot || -.2); c.globalAlpha = .93; c.drawImage(stampCanvas(o, g.c, g.n, 620), -150, -150, 300, 300); c.restore();
  if (y - n < F.y + F.h + 86) y = F.y + F.h + 86 + n; T(s.fr, W / 2, y, nomF(n), INK); y += 52;
  if (s.sci) { T(s.sci, W / 2, y, `italic 400 38px ${SE}`, BODY); y += 58; } else y += 12;
  c.font = `600 34px ${SA}`; for (const l of coupe(c, date[0].toUpperCase() + date.slice(1) + (o.lieu ? ' · ' + o.lieu : ''), W - 170, 2)) { T(l, W / 2, y, `600 34px ${SA}`, g.c); y += 44; }
  if (mot) { y += 22; c.font = `italic 400 42px ${SE}`; const mx = Math.max(1, Math.min(4, Math.floor((H - 78 - y) / 52))); let L = coupe(c, mot, W - 200, mx); for (let w = W - 240; w > 500; w -= 40) { const q = coupe(c, mot, w, 99); if (q.length > L.length) break; if (q.length === L.length) L = q; } for (const l of L) { T(l, W / 2, y, `italic 400 42px ${SE}`, INK); y += 52; } }
  if (credit) { c.font = `400 19px ${SA}`; T(coupe(c, credit, W - 100, 1)[0], W / 2, H - 28, `400 19px ${SA}`, '#7A6440'); }
  return new Promise((ok, ko) => cv.toBlob(b => b ? ok(b) : ko(new Error('image')), 'image/jpeg', .9));
}
