/* Souvenir PDF au format A5 : chaque page est dessinée puis enregistrée en JPEG dans un PDF écrit à la main. */
import { stampCanvas } from './stamp.js';
const W = 1240, H = 1754, PAGE = '#FFF9EC', CARD = '#FFFDF6', GOLD = '#C9A65A', SOFT = '#E9D9B0', INK = '#2A1D0E', BODY = '#4A3822', MUTED = '#6A5438';
const SE = "'Fraunces', Georgia, serif", SA = "'Work Sans', Arial, sans-serif";
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function lines(c, t, w, max = 99) {
  const out = []; for (const para of String(t).split('\n')) { let l = ''; for (const m of para.split(/\s+/)) { const n = l ? l + ' ' + m : m; if (c.measureText(n).width > w && l) { out.push(l); l = m; } else l = n; } out.push(l); }
  if (out.length > max) { out.length = max; let l = out[max - 1]; while (l && c.measureText(l + '…').width > w) l = l.slice(0, -1); out[max - 1] = l.trimEnd() + '…'; } return out;
}
export async function build({ seen, all, groups, obs, stats, photo, fmt, onlySeen, title, credits, onStep }) {
  await Promise.all(['600 40px Fraunces', 'italic 400 30px Fraunces', '400 24px "Work Sans"', '600 24px "Work Sans"', '700 24px "Work Sans"'].map(f => document.fonts.load(f, 'Éa')));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); const pages = []; let no = 0;
  const T = (t, x, y, f, col = INK, al = 'left') => { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(t, x, y); };
  function fresh(head, col = '#0E4F4A') {
    c.globalAlpha = 1; c.fillStyle = PAGE; c.fillRect(0, 0, W, H); c.strokeStyle = GOLD; c.lineWidth = 3.5; c.strokeRect(40, 40, W - 80, H - 80); c.strokeStyle = SOFT; c.lineWidth = 1.7; c.strokeRect(51, 51, W - 102, H - 102);
    for (const [x, y] of [[41, 41], [W - 41, 41], [41, H - 41], [W - 41, H - 41]]) { c.beginPath(); c.moveTo(x, y - 11); c.lineTo(x + 11, y); c.lineTo(x, y + 11); c.lineTo(x - 11, y); c.closePath(); c.fillStyle = PAGE; c.fill(); c.strokeStyle = GOLD; c.lineWidth = 2.6; c.stroke(); }
    if (head) { T(head.toUpperCase(), W / 2, 104, `600 26px ${SA}`, col, 'center'); const w = c.measureText(head.toUpperCase()).width / 2 + 30; c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.moveTo(76, 95); c.lineTo(W / 2 - w, 95); c.moveTo(W / 2 + w, 95); c.lineTo(W - 76, 95); c.stroke(); }
  }
  async function done(num = true) { no++; if (num) T(String(no), W - 78, H - 66, `400 24px ${SA}`, MUTED, 'right'); const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .86)); pages.push(new Uint8Array(await b.arrayBuffer())); onStep(pages.length); await new Promise(r => setTimeout(r)); }
  function fitImg(im, x, y, w, h) { const k = Math.min(w / im.width, h / im.height); c.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k); }

  fresh(); T('CARNET D’OBSERVATION', W / 2, 470, `600 34px ${SA}`, '#0E4F4A', 'center'); T('Faune d’Australie', W / 2, 610, `600 108px ${SE}`, INK, 'center');
  c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2 - 170, 680); c.lineTo(W / 2 + 170, 680); c.stroke();
  if (title) T(title, W / 2, 770, `italic 400 50px ${SE}`, BODY, 'center');
  T(stats.ligne1, W / 2, 1010, `600 54px ${SE}`, INK, 'center'); T(stats.ligne2, W / 2, 1080, `400 32px ${SA}`, BODY, 'center'); T(stats.ligne3, W / 2, 1130, `400 32px ${SA}`, BODY, 'center');
  if (obs[0]) { const o = obs[obs.length - 1]; c.save(); c.translate(W / 2, 1400); c.rotate(-.16); c.globalAlpha = .9; c.drawImage(stampCanvas(o, '#B9441F', 'Souvenir', 600), -170, -170, 340, 340); c.restore(); }
  await done(false);

  for (let g = 0; g < groups.length; g++) {
    const L = (onlySeen ? seen : all).filter(s => s.g === g); if (!L.length) continue;
    for (let q = 0; q < L.length; q += 8) {
      fresh(groups[g].n, groups[g].c);
      for (let j = 0; j < 8 && q + j < L.length; j++) {
        const s = L[q + j], w = 532, h = 366, x = 76 + (j % 2) * (w + 24), y = 140 + (j >> 1) * (h + 22);
        c.globalAlpha = 1; c.fillStyle = CARD; c.fillRect(x, y, w, h); c.strokeStyle = GOLD; c.lineWidth = 3.5; c.strokeRect(x, y, w, h); c.strokeStyle = SOFT; c.lineWidth = 1.7; c.strokeRect(x + 10, y + 10, w - 20, h - 20);
        const vu = s.obs.length && s.img, ti = vu ? await load(s.col) || await load(s.img) : s.img && await load(s.img);
        if (vu) { c.save(); c.globalAlpha = .1; c.fillStyle = groups[g].c; c.fillRect(x + 2, y + 2, w - 4, h - 4); c.restore(); }
        if (ti) { c.globalAlpha = vu ? 1 : .66; if (vu) fitImg(ti, x + 26, y + 22, w - 216, h - 204); else fitImg(ti, x + 32, y + 24, w - 64, h - 84); c.globalAlpha = 1; }
        c.beginPath(); c.arc(x + w - 53, y + 50, 30, 0, 7); c.fillStyle = groups[g].c; c.fill(); T(s.num, x + w - 53, y + 59, `600 25px ${SA}`, '#fff', 'center');
        c.font = `600 36px ${SE}`; const nl = lines(c, s.fr, w - (vu ? 60 : 90), vu ? 1 : 2); let yy = vu ? y + 238 : y + 156 - (nl.length - 1) * 20; for (const l of nl) { T(l, x + w / 2, yy, `600 36px ${SE}`, INK, 'center'); yy += 40; }
        if (s.sci) { T(s.sci, x + w / 2, yy - 4, `italic 400 26px ${SE}`, '#3F2E19', 'center'); yy += 34; } if (s.size) { T(s.size, x + w / 2, yy, `600 24px ${SA}`, BODY, 'center'); yy += 32; }
        if (s.place && !vu) { c.font = `400 22px ${SA}`; T(lines(c, s.place, w - 60, 1)[0], x + w / 2, yy, `400 22px ${SA}`, BODY, 'center'); }
        const o = s.obs[0]; if (o) { c.font = `400 22px ${SA}`; T(lines(c, fmt(o.date) + (o.lieu ? ' · ' + o.lieu : ''), w - 70, 1)[0], x + 32, y + h - 28, `600 22px ${SA}`, INK); c.save(); c.translate(x + w - (vu ? 104 : 112), vu ? y + 126 : y + h - 122); if (vu) c.scale(.82, .82); c.rotate(o.rot || -.2); c.globalAlpha = .8; c.globalCompositeOperation = 'multiply'; c.drawImage(stampCanvas(o, groups[g].c, groups[g].n, 420), -95, -95, 190, 190); c.restore(); }
        else { T('Date', x + 32, y + h - 28, `400 22px ${SA}`, MUTED); T('Lieu', x + 250, y + h - 28, `400 22px ${SA}`, MUTED); c.strokeStyle = '#B89B5E'; c.lineWidth = 2; c.setLineDash([2, 5]); c.beginPath(); c.moveTo(x + 92, y + h - 26); c.lineTo(x + 226, y + h - 26); c.moveTo(x + 306, y + h - 26); c.lineTo(x + w - 32, y + h - 26); c.stroke(); c.setLineDash([]); }
      }
      await done();
    }
  }
  if (obs.length) {
    let y = 1e9, open = false;
    for (const o of obs) {
      const ims = []; for (const id of o.photos || []) { const u = await photo(id), im = u && await load(u); if (im) ims.push(im); }
      c.font = `400 27px ${SA}`; let nt = o.notes ? lines(c, o.notes, W - 170) : []; const rows = []; for (let i = 0; i < ims.length; i += 2) rows.push(ims.slice(i, i + 2));
      const need = 100 + Math.min(nt.length, 4) * 36 + (rows.length ? 420 : 0); const nouv = async () => { if (open) await done(); fresh('Journal'); open = true; y = 175; };
      if (y + need > H - 110) await nouv();
      T(o.nom, 80, y, `600 40px ${SE}`, INK); const inf = [fmt(o.date), o.lieu, o.n > 1 ? `${o.n} individus` : '', o.zoo ? 'en captivité' : ''].filter(Boolean).join(' · '); c.font = `600 25px ${SA}`; T(lines(c, inf, W - 160, 1)[0], 80, y + 40, `600 25px ${SA}`, MUTED); y += 84;
      for (const l of nt) { if (y > H - 110) await nouv(); T(l, 80, y, `400 27px ${SA}`, BODY); y += 36; }
      for (const r of rows) { if (y + 400 > H - 100) await nouv(); let x = 80; for (const im of r) { const k = Math.min((r.length > 1 ? 528 : 760) / im.width, 380 / im.height); c.drawImage(im, x, y, im.width * k, im.height * k); c.strokeStyle = GOLD; c.lineWidth = 2; c.strokeRect(x, y, im.width * k, im.height * k); x += im.width * k + 22; } y += 400; }
      y += 22; c.strokeStyle = SOFT; c.lineWidth = 1.7; c.beginPath(); c.moveTo(80, y); c.lineTo(W - 80, y); c.stroke(); y += 56;
    }
    await done();
  }
  { fresh('Crédits des dessins'); let y = 160; c.font = `400 21px ${SA}`; for (const p of credits((onlySeen ? seen : all).filter(s => s.img && !s.perso))) for (const l of lines(c, p, W - 160)) { if (y > H - 100) { await done(); fresh('Crédits des dessins'); y = 160; } T(l, 80, y, `400 21px ${SA}`, BODY); y += 28; c.font = `400 21px ${SA}`; } await done(); }

  const enc = new TextEncoder(), parts = [], off = []; let len = 0; const add = b => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); len += u.length; }; const obj = (n, f) => { off[n] = len; add(n + ' 0 obj\n'); f(); add('\nendobj\n'); };
  const N = pages.length; add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, () => add('<</Type/Catalog/Pages 2 0 R/Lang(fr)>>')); obj(2, () => add(`<</Type/Pages/Count ${N}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  pages.forEach((p, i) => { const a = 3 + i * 3, s = 'q 419.53 0 0 595.28 0 0 cm /I Do Q'; obj(a, () => add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 419.53 595.28]/Resources<</XObject<</I ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>`)); obj(a + 1, () => { add(`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.length}>>\nstream\n`); add(p); add('\nendstream'); }); obj(a + 2, () => add(`<</Length ${s.length}>>\nstream\n${s}\nendstream`)); });
  const x = len, tot = 3 + N * 3; add(`xref\n0 ${tot}\n0000000000 65535 f \n`); for (let i = 1; i < tot; i++) add(String(off[i]).padStart(10, '0') + ' 00000 n \n'); add(`trailer\n<</Size ${tot}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
