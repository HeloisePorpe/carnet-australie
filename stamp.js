/* L'empreinte est dessinée une fois par observation, avec une encre irrégulière. */
const cache = new Map();
function rng(seed) { let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function star(c, x, y, R, r, n) { c.beginPath(); for (let k = 0; k < 2 * n; k++) { const a = -Math.PI / 2 + k * Math.PI / n, q = k % 2 ? r : R; c[k ? 'lineTo' : 'moveTo'](x + q * Math.cos(a), y + q * Math.sin(a)); } c.closePath(); c.fill(); }
function arc(c, text, R, mid, down, space) {
  c.save(); const w = [...text].map(ch => c.measureText(ch).width + space), tot = w.reduce((a, b) => a + b, 0); let a = mid - (down ? -1 : 1) * tot / 2 / R;
  [...text].forEach((ch, i) => { const s = down ? -1 : 1; a += s * w[i] / 2 / R; c.save(); c.translate(R * Math.cos(a), R * Math.sin(a)); c.rotate(a + s * Math.PI / 2); c.fillText(ch, 0, 0); c.restore(); a += s * w[i] / 2 / R; });
  c.restore();
}
const MOIS = ['JANV.', 'FÉVR.', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];
export function stampCanvas(o, color, group, S = 300) {
  const c0 = document.createElement('canvas'); c0.width = c0.height = S; const c = c0.getContext('2d'), k = S / 300, R = rng(o.id);
  c.translate(S / 2, S / 2); c.scale(k, k); c.fillStyle = c.strokeStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 140, 0, 7); c.stroke();
  c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 130, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 93, 0, 7); c.stroke();
  c.font = "700 25px 'Work Sans', sans-serif"; arc(c, o.zoo ? 'VU EN CAPTIVITÉ' : 'VU EN AUSTRALIE', 111, -Math.PI / 2, false, 4);
  c.font = "600 21px 'Work Sans', sans-serif"; arc(c, group.toUpperCase(), 111, Math.PI / 2, true, 4);
  star(c, -111, 0, 8, 3.4, 5); star(c, 111, 0, 8, 3.4, 5);
  const [y, m, d] = o.date.split('-').map(Number);
  star(c, 0, -66, 12, 5, 7); star(c, -24, -52, 7, 3, 7); star(c, 24, -57, 7, 3, 7);
  c.font = "700 52px 'Fraunces', Georgia, serif"; c.fillText(d, 0, -18);
  c.fillRect(-78, 13, 156, 2.5); c.font = "700 27px 'Work Sans', sans-serif"; c.fillText(MOIS[m - 1], 0, 33); c.font = "600 24px 'Work Sans', sans-serif"; c.fillText(y, 0, 62);
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 520; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * 148, s = R() ** 3 * 3.1 + .5; c.globalAlpha = .35 + R() * .6; c.beginPath(); c.arc(q * Math.cos(a), q * Math.sin(a), s, 0, 7); c.fill(); }
  for (let i = 0; i < 5; i++) { const a = R() * 6.283, q = 60 + R() * 80, r = 26 + R() * 34, x = q * Math.cos(a), yy = q * Math.sin(a), g = c.createRadialGradient(x, yy, 0, x, yy, r); g.addColorStop(0, `rgba(0,0,0,${.25 + R() * .35})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - r, yy - r, 2 * r, 2 * r); }
  return c0;
}
export function stampURL(o, color, group) {
  const k = o.id + o.date + (o.zoo ? 'z' : ''); if (!cache.has(k)) cache.set(k, stampCanvas(o, color, group).toDataURL()); return cache.get(k);
}
export const TOOL = `<svg viewBox="0 0 160 210" width="160" height="210"><defs><linearGradient id="bois" x1="0" x2="1"><stop offset="0" stop-color="#6E4520"/><stop offset=".35" stop-color="#B27A40"/><stop offset=".55" stop-color="#C99255"/><stop offset="1" stop-color="#5E3A1A"/></linearGradient><linearGradient id="laiton" x1="0" x2="1"><stop offset="0" stop-color="#8A6A28"/><stop offset=".45" stop-color="#E9CD84"/><stop offset="1" stop-color="#7C5D20"/></linearGradient></defs><path d="M80 4c25 0 38 17 38 37 0 22-19 30-22 50-2 17 3 33 12 47H52c9-14 14-30 12-47-3-20-22-28-22-50C42 21 55 4 80 4z" fill="url(#bois)"/><path d="M62 18c-9 7-12 20-7 32" fill="none" stroke="#E7C08A" stroke-width="5" stroke-linecap="round" opacity=".7"/><rect x="48" y="134" width="64" height="12" rx="3" fill="url(#laiton)"/><path d="M34 146h92c9 0 14 6 14 14v22H20v-22c0-8 5-14 14-14z" fill="url(#bois)"/><rect x="16" y="182" width="128" height="9" rx="2" fill="url(#laiton)"/><rect x="21" y="191" width="118" height="13" rx="3" fill="#3A1F18"/></svg>`;
let ac;
export function thud() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + .01;
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(52, t + .12); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .22);
    const b = ac.createBuffer(1, 2400, ac.sampleRate), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), h = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 1100; h.gain.value = .35; s.connect(f).connect(h).connect(ac.destination); s.start(t);
  } catch { }
}
export function wake() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } }
