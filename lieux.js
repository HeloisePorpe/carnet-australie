/* Noms de lieux, hors ligne : localités et parcs nationaux (données dans lieux-data.js). */
import { LOC, PARCS } from './lieux-data.js';
import { TOWNS } from './data.js';
import { km } from './map.js';
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'.-]+/g, ' ').replace(/\s+/g, ' ').trim();
const grand = new Map(TOWNS.map(t => [`${t[0]}|${t[1]}`, t[4]]));
/* LOC : { NSW: 'Nom,lat,lon;…' } en millièmes de degré */
export const L = Object.entries(LOC).flatMap(([st, s]) => s.split(';').map(x => { const [n, a, b] = x.split(','); return { n, st, lat: a / 1000, lon: b / 1000, r: grand.get(`${n}|${st}`) ?? 99 }; }));
const vus = new Set(L.map(x => `${x.n}|${x.st}`)); for (const t of TOWNS) if (!vus.has(`${t[0]}|${t[1]}`)) L.push({ n: t[0], st: t[1], lat: t[2], lon: t[3], r: t[4] });
/* PARCS : [nom, État, lat, lon, aire, [anneau, …]] ; anneau = suite de lat, lon en dix-millièmes, chaque point en écart au précédent */
export const P = PARCS.map(([n, st, la, lo, a, R]) => {
  const g = R.map(r => { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { y += r[i]; x += r[i + 1]; o.push([y / 1e4, x / 1e4]); } return o; }), f = g.flat();
  return { n, st, lat: la / 1e4, lon: lo / 1e4, a, g, b: [Math.min(...f.map(p => p[0])), Math.min(...f.map(p => p[1])), Math.max(...f.map(p => p[0])), Math.max(...f.map(p => p[1]))], parc: true };
}).sort((x, y) => x.a - y.a);
const dans = (p, la, lo) => { if (la < p.b[0] || la > p.b[2] || lo < p.b[1] || lo > p.b[3]) return false; let c = false; for (const r of p.g) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][0] > la) !== (r[j][0] > la) && lo < (r[j][1] - r[i][1]) * (la - r[i][0]) / (r[j][0] - r[i][0]) + r[i][1]) c = !c; return c; };
export const label = x => `${x.n} (${x.st})`;
/* noms possibles pour un point, du plus parlant au plus large */
export function noms(la, lo) {
  const out = P.filter(p => dans(p, la, lo)).slice(0, 2).map(label), k = Math.cos(la * Math.PI / 180);
  const pres = L.map(x => [(x.lat - la) ** 2 + ((x.lon - lo) * k) ** 2, x]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, x]) => [km(la, lo, x.lat, x.lon), x]);
  pres.forEach(([d, x], i) => { if (i && d > 12) return; out.push(d < 3 ? label(x) : d < 12 ? `Près de ${label(x)}` : `À ${Math.round(d)} km de ${label(x)}`); });
  return [...new Set(out)].slice(0, 4);
}
const tous = [...P.map(x => [norm(x.n), x]), ...L.map(x => [norm(x.n), x])];
export function cherche(q, n = 6) {
  const m = norm(q.replace(/\(.*$/, '')), st = (q.match(/\(([A-Z]{2,3})\)?/) || [])[1]; if (m.length < 2) return []; const colle = m.length > 3 && m.replaceAll(' ', '');
  const R = []; for (const [t, x] of tous) { if (st && x.st !== st) continue; let i = t.indexOf(m); if (i < 0 || i && t[i - 1] !== ' ') { if (!colle || !t.replaceAll(' ', '').startsWith(colle)) continue; i = 0; } R.push([(t === m ? 0 : i ? 200 : 100) + (x.parc ? 20 : Math.min(x.r, 40)) + t.length / 10, x]); }
  return R.sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
/* nom complet tapé à la main : on ne place le point que s'il n'y a pas d'ambiguïté */
export function exact(q) { const m = norm(q.replace(/\(.*$/, '')), st = (q.match(/\(([A-Z]{2,3})\)/) || [])[1], R = tous.filter(([t, x]) => t === m && (!st || x.st === st)); return R.length === 1 ? R[0][1] : null; }
