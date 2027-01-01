import { GROUPS, SPECIES, TOWNS } from './data.js';
import * as DB from './store.js';
import { stampURL, TOOL, thud, wake } from './stamp.js';
import * as Carte from './map.js';
import { BADGES } from './badges.js';
import { DANGER, SOURCES } from './danger.js';
import { ETATS, SAISON } from './regions.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').replace(/[’']/g, ' ').toLowerCase();
const pl = (n, s, p) => `${n} ${n > 1 ? p || s + 's' : s}`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fShort = s => D(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const fLong = s => D(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const view = $('#view'), tabs = $('#tabs'), stage = $('#stage');
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* un dessin refait change de nom de fichier, sinon l'ancien resterait en cache */
const fich = n => String(n).padStart(3, '0') + ({ 421: 'c', 422: 'c', 423: 'b' }[n] || '');
const species = SPECIES.map(([n, g, fr, sci, en, size, place, who, lic]) => ({ id: n, num: String(n).padStart(3, '0'), g, fr, sci, en, size, place, who, lic, img: `./img/${fich(n)}.webp`, col: `./col3/${fich(n)}.webp`, et: ETATS[n] || '' }));
const byId = new Map(species.map(s => [s.id, s]));
let obs = [], extra = [], cfg = { son: true, sauve: 0, titre: '', etat: '', defis: {} };
const F = { q: '', g: -1, vu: 'tout' };
let cleanup = null, scrollHome = 0;
/* recherche et position survivent si le téléphone recharge la page en arrière-plan */
try { const x = JSON.parse(sessionStorage.getItem('filtres')); if (x) { Object.assign(F, x.F); scrollHome = x.y; } } catch { }
const garde = () => { try { sessionStorage.setItem('filtres', JSON.stringify({ F, y: scrollHome })); } catch { } };

const PHX = new Map(); // photos des espèces ajoutées : id -> adresse locale
const photosX = async () => { for (const x of extra) if (x.ph && !PHX.has(x.ph)) { const u = await DB.photoURL(x.ph); if (u) PHX.set(x.ph, u); } };
const xs = x => ({ id: x.id, num: '+', g: x.g, fr: x.fr, sci: x.sci || '', en: x.en || '', size: '', place: '', img: PHX.get(x.ph) || null, col: PHX.get(x.ph) || null, perso: true });
const every = () => [...species, ...extra.map(xs)];
const sp = id => byId.get(id) || (extra.find(x => x.id === id) ? xs(extra.find(x => x.id === id)) : null);
const ofSp = id => obs.filter(o => o.sp === id).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.cree - b.cree);
const seenSet = () => new Set(obs.map(o => o.sp));
const saveCfg = () => DB.put('meta', cfg, 'cfg');

/* États : une lettre par territoire dans regions.js */
const OZ = { N: ['NSW', 'Nouvelle-Galles du Sud', 'en Nouvelle-Galles du Sud'], Q: ['QLD', 'Queensland', 'dans le Queensland'], T: ['NT', 'Territoire du Nord', 'dans le Territoire du Nord'], W: ['WA', 'Australie-Occidentale', 'en Australie-Occidentale'], S: ['SA', 'Australie-Méridionale', 'en Australie-Méridionale'], V: ['VIC', 'Victoria', 'dans le Victoria'], M: ['TAS', 'Tasmanie', 'en Tasmanie'], A: ['ACT', 'Canberra (ACT)', 'à Canberra'] };
const ici = s => !cfg.etat || s.perso || s.et.includes(cfg.etat);
const ouSp = s => { const n = L => L.map(k => OZ[k][1]).join(', '); return s.et.length === 8 ? 'Signalé partout en Australie' : s.et.length > 5 ? 'Signalé partout sauf : ' + n(Object.keys(OZ).filter(k => !s.et.includes(k))) : 'Signalé surtout : ' + n([...s.et]); };
const SIGNE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 22 20.6H2z"/><path d="M12 9.6v5M12 17.6v.1"/></svg>';
const signe = (s, cl) => { const d = DANGER[s.id]; return d ? `<span class="${cl} n${d.n}" role="img" aria-label="${d.n > 1 ? 'Dangereux' : 'Prudence'}">${SIGNE}</span>` : ''; };
/* un dessin en couleurs absent (premier usage sans réseau) laisse place à l'esquisse */
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && /\/col3\//.test(i.src)) i.src = i.src.replace('/col3/', '/img/'); }, true);

/* ---------- messages ---------- */
let tt;
function toast(msg, act, fn, ms = 4500) {
  const t = $('#toast'); clearTimeout(tt); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button type="button">${esc(act)}</button>` : ''}`; t.className = 'on';
  if (act) $('button', t).onclick = () => { t.className = ''; fn(); };
  if (ms) tt = setTimeout(() => t.className = '', ms);
}
const fail = e => { console.error(e); toast(e && e.name === 'QuotaExceededError' ? 'Plus assez de place sur le téléphone : rien n’a été enregistré.' : 'L’enregistrement a échoué. Réessaie.'); };

/* ---------- navigation ---------- */
const TABS = [['', 'Carnet', '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>'], ['carte', 'Carte', '<path d="M9 5 3.5 7v12L9 17l6 2 5.5-2V5L15 7zM9 5v12M15 7v12"/>'], ['progres', 'Progrès', '<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>'], ['plus', 'Réglages', '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="17" r="2"/>']];
function drawTabs(cur) { tabs.hidden = false; tabs.innerHTML = TABS.map(([k, n, p]) => `<a href="#/${k}" ${k === cur ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${n}</a>`).join(''); }
async function route() {
  await flush(); if (cleanup) { cleanup(); cleanup = null; }
  const [, a = '', b] = location.hash.split('/'); stage.innerHTML = ''; view.className = 'v-' + (a || 'carnet');
  if (a === 'e') { const s = sp(/^\d+$/.test(b) ? +b : decodeURIComponent(b || '')); if (s) { drawTabs(''); fiche(s); scrollTo(0, 0); return; } location.replace('#/'); return; }
  drawTabs(a); ({ carte, progres, plus, credits }[a] || carnet)(); if (a) scrollTo(0, 0);
}
const back = (h = '#/') => `<a class="back" href="${h}" data-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg>Carnet</a>`;
let depth = 0;
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#/"]'); if (!a) return; if (a.hasAttribute('data-back') && depth > 0) { e.preventDefault(); depth--; history.back(); } else if (!a.hasAttribute('data-back')) depth++; if (location.hash === '' || location.hash === '#/') { scrollHome = scrollY; garde(); } });

/* ---------- carnet ---------- */
const orn = (t, c, r = '') => `<h2 class="orn" style="--c:${c}"><i></i><b></b><span>${esc(t)}</span><b></b><i></i>${r}</h2>`;
function cardHTML(s, L) {
  const o = L && L[0], c = GROUPS[s.g].c;
  return `<a class="card${(o || s.perso) && s.img ? ' vu' : ''}${s.perso && s.img ? ` pho${o ? '' : ' gris'}` : ''}" href="#/e/${encodeURIComponent(s.id)}" style="--c:${c}">${s.img ? `<img class="dess" src="${o ? s.col : s.img}" alt="" loading="lazy" decoding="async">` : ''}${signe(s, 'sig')}<span class="num">${s.num}</span><span class="nom">${esc(s.fr)}</span>${s.sci ? `<span class="sci">${esc(s.sci)}</span>` : ''}${s.size ? `<span class="tail">${esc(s.size)}</span>` : ''}${s.place ? `<span class="lieu">${esc(s.place)}</span>` : ''}${o ? `<span class="fait">${fShort(o.date)}${o.lieu ? ' · ' + esc(o.lieu) : ''}</span><img class="tamp" data-s="${o.id}" alt="Observé" style="--r:${o.rot}rad">${L.length > 1 ? `<span class="fois">×${L.length}</span>` : ''}` : ''}</a>`;
}
let io;
function lazyStamps(root) {
  io && io.disconnect(); io = new IntersectionObserver(E => E.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const o = obs.find(o => o.id === e.target.dataset.s), s = o && sp(o.sp); if (s) e.target.src = stampURL(o, GROUPS[s.g].c, GROUPS[s.g].n); }), { rootMargin: '300px' });
  $$('.tamp[data-s]', root).forEach(i => io.observe(i));
}
function carnet() {
  const vus = [...seenSet()].filter(id => byId.has(id)).length, plusX = seenSet().size - vus, dernier = [...obs].sort((a, b) => b.cree - a.cree)[0];
  const depuis = obs.filter(o => o.maj > cfg.sauve).length;
  view.innerHTML = `<header class="tete"><p class="sur">Carnet d’observation</p><h1>Faune d’Australie</h1><div class="jauge" role="img" aria-label="${vus} espèces vues sur ${species.length}"><i style="width:${vus / species.length * 100}%"></i></div><p class="cpt"><strong>${vus}</strong> sur ${species.length}${plusX ? ` · ${pl(plusX, 'autre espèce', 'autres espèces')}` : ''}</p></header>
  ${depuis >= 10 || (depuis && cfg.sauve && Date.now() - cfg.sauve > 30 * 864e5) ? `<a class="rappel" href="#/plus">${pl(depuis, 'observation')} pas encore dans une sauvegarde. <u>Sauvegarder</u></a>` : ''}
  <div class="filtres"><label class="rech"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg><input type="search" placeholder="Chercher un animal ou un lieu" aria-label="Chercher un animal ou un lieu" enterkeyhint="search" autocomplete="off" autocorrect="off" value="${esc(F.q)}"></label>
  <div class="puces" role="group" aria-label="Section"><button type="button" data-g="-1">Tout</button>${GROUPS.map((g, i) => `<button type="button" data-g="${i}" style="--c:${g.c}">${esc(g.n)}</button>`).join('')}</div>
  <div class="outils"><div class="seg" role="group" aria-label="Observations">${[['tout', 'Toutes'], ['vu', 'Vues'], ['non', 'À voir']].map(([k, n]) => `<button type="button" data-v="${k}">${n}</button>`).join('')}</div><label class="etat"><span id="etn"></span><select aria-label="État ou territoire"><option value="">Toute l’Australie</option>${Object.entries(OZ).map(([k, v]) => `<option value="${k}">${v[1]}</option>`).join('')}</select></label></div></div><div id="defi"></div><div id="liste"></div>`;
  const list = $('#liste'), choix = $('.etat select'); choix.value = cfg.etat;
  choix.onchange = () => { cfg.etat = choix.value; saveCfg(); draw(); remonte(); };
  function draw() {
    if (!$('#etn')) return;
    $('#etn').textContent = cfg.etat ? OZ[cfg.etat][0] : 'Partout'; $('.etat').classList.toggle('on', !!cfg.etat); $('#defi').innerHTML = defiHTML(); F.q.trim() ? list.after($('#defi')) : list.before($('#defi')); garde();
    $$('[data-g]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === F.g)); $$('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === F.vu));
    const idx = new Map(); for (const o of obs) { if (!idx.has(o.sp)) idx.set(o.sp, []); idx.get(o.sp).push(o); } idx.forEach(L => L.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.cree - b.cree));
    const q = norm(F.q).trim().split(/\s+/).filter(Boolean); let n = 0, h = '';
    GROUPS.forEach((g, i) => {
      if (F.g >= 0 && F.g !== i) return; const base = every().filter(s => s.g === i && ici(s));
      const L = base.filter(s => { const v = idx.has(s.id); if (!ici(s)) return false; if (F.vu === 'vu' && !v || F.vu === 'non' && v) return false; if (!q.length) return true; const t = norm([s.num, s.fr, s.sci, s.en, s.place, DANGER[s.id] ? (DANGER[s.id].n > 1 ? 'dangereux danger' : 'prudence') : '', ...(idx.get(s.id) || []).map(o => o.lieu)].join(' ')); return q.every(w => t.includes(w)); });
      const libre = !q.length && F.vu !== 'vu'; if (!L.length && (!libre || cfg.etat)) return; n += L.length;
      h += `<section>${orn(g.n, g.c)}<p class="sscpt">${pl(base.filter(s => idx.has(s.id)).length, 'vue')} sur ${base.length}</p>${libre ? `<p class="intro">${esc(g.t)}</p>` : ''}<div class="grille">${L.map(s => cardHTML(s, idx.get(s.id))).join('')}${libre ? `<button type="button" class="card libre" data-add="${i}"><span class="num">+</span><span class="nom">Autre espèce</span><span class="lieu">Un animal absent du carnet</span></button>` : ''}</div></section>`;
    });
    list.innerHTML = h && (n || !q.length) ? h : `<div class="vide"><p>${F.vu === 'vu' && !obs.length ? 'Aucun tampon pour l’instant. Ouvre la case d’un animal que tu as vu, puis tamponne.' : 'Aucun animal ne correspond.'}</p>${cfg.etat ? `<p class="aide">Seuls les animaux signalés ${OZ[cfg.etat][2]} sont affichés.</p>` : ''}${F.q || F.g >= 0 || F.vu !== 'tout' || cfg.etat ? '<button type="button" class="btn sec" data-raz>Tout afficher</button>' : ''}</div>`;
    lazyStamps(list);
  }
  draw(); requestAnimationFrame(() => scrollTo(0, scrollHome));
  let t; $('input', view).oninput = e => { F.q = e.target.value; clearTimeout(t); t = setTimeout(draw, 140); };
  view.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g != null) { F.g = +b.dataset.g; draw(); remonte(); } else if (b.dataset.v) { F.vu = b.dataset.v; draw(); remonte(); }
    else if ('raz' in b.dataset) { F.q = ''; F.g = -1; F.vu = 'tout'; if (cfg.etat) { cfg.etat = choix.value = ''; saveCfg(); } $('input', view).value = ''; draw(); }
    else if (b.dataset.add) autre(+b.dataset.add);
  };
  const remonte = () => { const y = $('.filtres').offsetTop; if (scrollY > y) scrollTo(0, y); };
}

/* ---------- défi du mois ---------- */
const cleMois = () => today().slice(0, 7);
function defi() {
  const k = cleMois(), m = +k.slice(5) - 1, fait = d => d.ids.some(i => obs.some(o => o.sp === i && o.date.startsWith(k))); let d = cfg.defis[k];
  if (d && d.e !== cfg.etat && !fait(d)) d = null;
  if (!d) { const L = SAISON[cfg.etat || '-'][m], j = +k.slice(0, 4) % 2 ? 0 : 3; d = cfg.defis[k] = { e: cfg.etat, ids: L.slice(j, j + 3) }; saveCfg(); }
  return { ids: d.ids, k, ok: d.ids.map(i => obs.some(o => o.sp === i && o.date.startsWith(k))) };
}
const defisReussis = () => Object.entries(cfg.defis).filter(([k, d]) => d.ids.every(i => obs.some(o => o.sp === i && o.date.startsWith(k)))).length;
function defiHTML() {
  const d = defi(), n = d.ok.filter(Boolean).length, V = seenSet(), nom = new Date(+d.k.slice(0, 4), +d.k.slice(5) - 1, 1).toLocaleDateString('fr-FR', { month: 'long' });
  return `<section class="defi"><h2>Le défi ${/^[aâo]/.test(nom) ? 'd’' : 'de '}${nom}</h2><p>${n === 3 ? 'Bravo, les trois sont tamponnés.' : 'Trois animaux souvent signalés à cette saison. Tamponne-les avant la fin du mois.'}</p><div>${d.ids.map((i, j) => { const s = byId.get(i); return `<a href="#/e/${i}" class="${d.ok[j] ? 'ok' : ''}" style="--c:${GROUPS[s.g].c}"><span class="im"><img src="${V.has(i) ? s.col : s.img}" alt=""></span><strong>${esc(s.fr)}</strong>${d.ok[j] ? '<span class="coche"><svg viewBox="0 0 24 24" aria-label="Fait"><path d="m5 12.5 4.500 4.500L19 7.500"/></svg></span>' : ''}</a>`; }).join('')}</div></section>`;
}

/* ---------- autre espèce ---------- */
function dialog(html) { const d = document.createElement('dialog'); d.innerHTML = html; document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.showModal(); return d; }
function autre(g, x) {
  let ph = x?.ph && PHX.has(x.ph) ? x.ph : null, neuve = null, url = ph && PHX.get(ph), occ = false;
  const d = dialog(`<form method="dialog"><h2>${x ? 'Modifier l’espèce' : 'Autre espèce'}</h2><label>Nom<input name="fr" required maxlength="60" value="${esc(x?.fr)}" autocomplete="off"></label><label>Nom anglais <em>facultatif</em><input name="en" lang="en" maxlength="60" value="${esc(x?.en)}" autocomplete="off" autocorrect="off" spellcheck="false"></label><label>Nom scientifique <em>facultatif</em><input name="sci" maxlength="60" value="${esc(x?.sci)}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></label><label>Section<select name="g">${GROUPS.map((q, i) => `<option value="${i}" ${i === (x ? x.g : g) ? 'selected' : ''}>${esc(q.n)}</option>`).join('')}</select></label><div class="phx"></div><div class="duo"><button type="button" class="btn sec" data-x>Annuler</button><button class="btn">${x ? 'Enregistrer' : 'Ajouter'}</button></div></form>`);
  d.className = 'espece'; const box = $('.phx', d), ok = $('.duo .btn:not(.sec)', d);
  const montre = () => { box.innerHTML = `${url ? `<img src="${url}" alt="Photo de l’espèce">` : ''}<label class="btn sec"><input type="file" accept="image/*">${url ? 'Changer la photo' : 'Ajouter une photo'}</label>${url ? '<button type="button" class="lien" data-rp>Retirer la photo</button>' : ''}`; }; montre();
  const oublie = () => { if (neuve) URL.revokeObjectURL(url); neuve = url = null; };
  box.onchange = async e => {
    const f = e.target.files?.[0]; if (!f || occ) return; occ = ok.disabled = true; box.classList.add('occ');
    try { const p = await DB.shrink(f, 1100); oublie(); ph = null; neuve = p; url = URL.createObjectURL(new Blob([p.buf], { type: 'image/jpeg' })); } catch (er) { console.error(er); toast('Cette photo n’a pas pu être lue.'); }
    occ = ok.disabled = false; box.classList.remove('occ'); montre();
  };
  box.onclick = e => { if (e.target.closest('[data-rp]')) { oublie(); ph = null; montre(); } };
  d.addEventListener('close', oublie); $('[data-x]', d).onclick = () => d.close();
  $('form', d).onsubmit = async e => {
    e.preventDefault(); if (occ) return; const f = e.target, fr = f.fr.value.trim(); if (!fr) return f.fr.focus(); occ = ok.disabled = true;
    try {
      if (neuve) { await DB.put('photos', neuve); ph = neuve.id; }
      const y = { id: x?.id || 'x-' + DB.uid(), fr, en: f.en.value.trim(), sci: f.sci.value.trim(), g: +f.g.value, ph }; await DB.put('extra', y);
      if (x?.ph && x.ph !== ph) { await DB.del('photos', x.ph).catch(() => { }); PHX.delete(x.ph); }
      extra = extra.filter(q => q.id !== y.id).concat(y); await photosX(); d.close(); if (x) route(); else { depth++; location.hash = '#/e/' + encodeURIComponent(y.id); }
    } catch (er) { occ = ok.disabled = false; fail(er); }
  };
}

/* ---------- fiche ---------- */
const POS = [[0, 0], [-62, 12], [-30, -46], [38, -44], [-88, -28]];
let pending = new Map(), timer;
async function flush() { clearTimeout(timer); const L = [...pending.values()]; pending.clear(); for (const o of L) if (obs.includes(o)) try { await DB.put('obs', o); } catch (e) { fail(e); } }
function touch(o) { o.maj = Date.now(); pending.set(o.id, o); clearTimeout(timer); timer = setTimeout(flush, 350); }
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

function fiche(s) {
  const g = GROUPS[s.g];
  const big = (av) => { const L = ofSp(s.id), vu = (L.length || av || s.perso) && s.img; return `<div class="grande${vu ? ' vu' : ''}${s.perso && s.img ? ` pho${L.length ? '' : ' gris'}` : ''}" style="--c:${g.c}">${s.img ? `<img class="dess" src="${L.length ? s.col : s.img}" alt="${s.perso ? 'Photo' : 'Dessin'} : ${esc(s.fr)}">` : ''}${signe(s, 'sig')}<span class="num">${s.num}</span><h1>${esc(s.fr)}</h1>${s.sci ? `<p class="sci">${esc(s.sci)}</p>` : ''}${s.size ? `<p class="tail">${esc(s.size)}</p>` : ''}${s.place ? `<p class="lieu">${esc(s.place)}</p>` : ''}<div class="traces">${L.slice(0, 5).map((o, i) => trace(o, i)).join('')}</div></div>`; };
  const trace = (o, i, cl = '') => `<img class="trace ${cl}" src="${stampURL(o, g.c, g.n)}" alt="" style="--r:${o.rot}rad;--x:${POS[i % 5][0]}px;--y:${POS[i % 5][1]}px">`;
  view.innerHTML = `<div class="barre">${back()}${s.perso ? '<button type="button" class="lien" data-mod>Modifier</button>' : ''}</div>${big()}${s.en ? `<p class="ang">En anglais : <strong lang="en">${esc(s.en)}</strong></p>` : ''}${s.et ? `<p class="ang ou">${esc(ouSp(s))}</p>` : ''}
  ${dangerHTML(s)}
  <button type="button" class="btn tampon">Tamponner</button><p class="aide" id="aide"></p><div id="obs"></div>${s.who ? `<p class="cred">Dessin d’après une photo de ${esc(s.who)} (${LIC[s.lic][0]}, iNaturalist)</p>` : ''}`;
  const list = $('#obs'); let ouvert = null;
  const label = () => { const n = ofSp(s.id).length; $('.tampon').textContent = n ? 'Nouvelle observation' : 'Tamponner'; $('#aide').textContent = n ? '' : 'Tu l’as vu ? Le tampon enregistre la date du jour, tu pourras la changer.'; };
  async function draw() {
    const L = ofSp(s.id).reverse(); label();
    list.innerHTML = L.length ? `<h2 class="petit">${L.length > 1 ? L.length + ' observations' : 'Mon observation'}</h2>` + L.map(o => ouvert === o.id ? form(o) : ligne(o) + env(o)).join('') : '';
    for (const im of $$('[data-ph]', list)) DB.photoURL(im.dataset.ph).then(u => { if (u) im.src = u; });
  }
  const ligne = o => `<button type="button" class="ligne" data-o="${o.id}"><span><strong>${fShort(o.date)}</strong>${o.lieu ? `<span>${esc(o.lieu)}</span>` : ''}${o.notes ? `<span class="nt">${esc(o.notes)}</span>` : ''}${o.n > 1 || o.zoo ? `<span class="nt">${[o.n > 1 ? pl(o.n, 'individu') : '', o.zoo ? 'en captivité' : ''].filter(Boolean).join(' · ')}</span>` : ''}</span>${o.photos.length ? `<img data-ph="${o.photos[0]}" alt="">` : ''}<em>Modifier</em></button>`;
  const env = o => `<button type="button" class="btn sec poste" data-poste="${o.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.500h18v13H3zM13 5.500v13M16 9h2.5M15.500 13H19M15.500 15.500H19"/></svg>Envoyer en carte postale</button>`;
  const form = o => `<form class="form" data-f="${o.id}"><label>Date<input type="date" name="date" value="${o.date}" max="${today() > o.date ? today() : o.date}" required></label>
   <label>Lieu<input name="lieu" value="${esc(o.lieu)}" placeholder="Parc, plage, quartier, ville…" maxlength="120" autocomplete="off" autocorrect="off"></label><ul class="sugg" hidden></ul><div class="noms-l"></div><div class="duo gpsd"><button type="button" class="btn sec gps" data-gps><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span>Ma position</span></button><button type="button" class="btn sec gps" data-carte><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5zM9 4v13.5M15 6.5V20"/></svg><span>Sur la carte</span></button></div><p class="aide pos">${posTxt(o)}</p>
   <div class="rang"><span id="ln">Nombre d’animaux</span><span class="pas" role="group" aria-labelledby="ln"><button type="button" data-n="-1" aria-label="Moins">−</button><input name="n" inputmode="numeric" pattern="[0-9]*" value="${o.n}" aria-labelledby="ln"><button type="button" data-n="1" aria-label="Plus">+</button></span></div>
   <label class="rang bascule"><span>Vu en sanctuaire ou en zoo</span><input type="checkbox" name="zoo" ${o.zoo ? 'checked' : ''}><i></i></label>
   <label>Notes<textarea name="notes" rows="3" placeholder="Comportement, météo, avec qui…">${esc(o.notes)}</textarea></label>
   <div class="photos">${o.photos.map(p => `<span><img data-ph="${p}" alt="Photo de l’observation" data-voir="${p}"><button type="button" data-supph="${p}" aria-label="Retirer la photo">×</button></span>`).join('')}<label class="ajout"><input type="file" accept="image/*" multiple><b>+</b>Photo</label></div>
   <div class="duo"><button type="button" class="btn danger" data-sup>Supprimer</button><button type="submit" class="btn">Terminé</button></div><p class="aide">Tout est enregistré au fur et à mesure.</p></form>`;
  const posTxt = o => o.lat == null ? '' : `${o.approx ? 'Point placé au centre de ce lieu. Pour être plus précis, utilise « Ma position » ou « Sur la carte ».' : o.src === 'carte' ? 'Point choisi sur la carte.' : o.prec ? `Position GPS, précise à ${o.prec < 1000 ? o.prec + ' m' : Math.round(o.prec / 1000) + ' km'} près.${o.prec > 150 ? ' Pour faire mieux, active « Position exacte » dans Réglages, Confidentialité et sécurité, Service de localisation, Sites Safari.' : ''}` : 'Position enregistrée.'} <button type="button" class="lien" data-oubli>Retirer</button>`;
  let Lx = null; const lieux = async () => Lx ||= await import('./lieux.js');
  /* après un GPS ou un choix sur la carte : le nom se remplit, et d'autres noms restent proposés */
  const nommer = (o, N) => { const auto = !o.lieu.trim() || o.auto; if (auto && N[0]) { o.lieu = N[0]; o.auto = true; } touch(o); if ($('#obs') !== list || ouvert !== o.id || !$('.pos', list)) return; $('.pos', list).innerHTML = posTxt(o); $('[name=lieu]', list).value = o.lieu; $('.sugg', list).hidden = true; const A = N.filter(n => n !== o.lieu); $('.noms-l', list).innerHTML = A.length ? `<span>Ou :</span>${A.map(n => `<button type="button" data-nom="${esc(n)}">${esc(n)}</button>`).join('')}` : ''; };
  let trouve = [], tourL = 0;
  const suggere = async v => { const t = ++tourL, X = await lieux(); if (t !== tourL || $('#obs') !== list) return; const ul = $('.sugg', list); if (!ul) return; trouve = X.cherche(v, 6); if (trouve.length === 1 && X.label(trouve[0]) === v) trouve = []; ul.innerHTML = trouve.map((q, i) => `<li><button type="button" data-sg="${i}">${esc(X.label(q))}${q.parc ? '<em>parc</em>' : ''}</button></li>`).join(''); ul.hidden = !trouve.length; };
  const cur = e => obs.find(o => o.id === e.target.closest('[data-f]')?.dataset.f);
  const refresh = () => { const b = $('.grande'); if (b) b.outerHTML = big(); };
  list.addEventListener('submit', async e => { e.preventDefault(); document.activeElement?.blur(); await flush(); ouvert = null; draw(); });
  list.addEventListener('input', e => {
    const o = cur(e), f = e.target; if (!o || !f.name) return;
    if (f.name === 'date') { if (!/^\d{4}-\d\d-\d\d$/.test(f.value)) return; o.date = f.value; refresh(); }
    else if (f.name === 'zoo') { o.zoo = f.checked; refresh(); }
    else if (f.name === 'n') { f.value = f.value.replace(/\D/g, '').slice(0, 5); o.n = Math.max(1, +f.value || 1); }
    else if (f.name === 'lieu') {
      o.lieu = f.value; o.auto = false; $('.noms-l', list).innerHTML = ''; suggere(f.value);
      if (o.lat == null || o.approx) lieux().then(X => { if (o.lieu !== f.value || o.lat != null && !o.approx) return; const t = X.exact(o.lieu); if (t) { o.lat = t.lat; o.lon = t.lon; o.approx = true; } else if (o.approx) { o.lat = o.lon = null; o.approx = false; } touch(o); if (f.isConnected) $('.pos', list).innerHTML = posTxt(o); });
    }
    else o[f.name] = f.value; touch(o);
  });
  list.addEventListener('focusin', e => { if (e.target.name === 'lieu') lieux(); });
  list.addEventListener('focusout', e => { if (e.target.name === 'lieu') setTimeout(() => { const u = $('.sugg', list); if (u) u.hidden = true; }, 250); if (e.target.name === 'n') { const o = cur(e); if (o) e.target.value = o.n; } });
  list.addEventListener('change', async e => {
    if (e.target.type !== 'file') return; const o = cur(e), files = [...e.target.files]; if (!o || !files.length) return; const a = e.target.closest('.ajout'); a.classList.add('occ'); let ko = 0;
    for (const f of files) try { const p = await DB.shrink(f); await DB.put('photos', p); o.photos.push(p.id); touch(o); } catch (er) { ko++; console.error(er); }
    await flush(); if (ko) toast(ko > 1 ? `${ko} photos n’ont pas pu être ajoutées.` : 'Cette photo n’a pas pu être ajoutée.'); if (location.hash.includes('/e/')) draw();
  });
  list.addEventListener('click', async e => {
    const b = e.target.closest('button,[data-voir]'); if (!b) return; const o = cur(e);
    if (b.dataset.poste) { await flush(); return poste(obs.find(x => x.id === b.dataset.poste), s); }
    if (b.dataset.o) { await flush(); ouvert = b.dataset.o; await draw(); $('.form', list).scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); return; } if (!o) return;
    if (b.dataset.n) { o.n = Math.max(1, o.n + +b.dataset.n); $('[name=n]', list).value = o.n; touch(o); }
    else if ('gps' in b.dataset) gps(o, b);
    else if ('carte' in b.dataset) surCarte(o);
    else if (b.dataset.sg) { const q = trouve[+b.dataset.sg]; if (!q) return; o.lieu = Lx.label(q); o.auto = false; if (o.lat == null || o.approx) { o.lat = q.lat; o.lon = q.lon; o.approx = true; o.src = o.prec = null; } touch(o); $('[name=lieu]', list).value = o.lieu; $('.sugg', list).hidden = true; $('.noms-l', list).innerHTML = ''; $('.pos', list).innerHTML = posTxt(o); }
    else if (b.dataset.nom) { const N = [o.lieu, ...[...b.parentNode.querySelectorAll('[data-nom]')].map(x => x.dataset.nom)]; o.lieu = b.dataset.nom; o.auto = true; touch(o); $('[name=lieu]', list).value = o.lieu; $('.noms-l', list).innerHTML = `<span>Ou :</span>${N.filter(n => n !== o.lieu).map(n => `<button type="button" data-nom="${esc(n)}">${esc(n)}</button>`).join('')}`; }
    else if ('oubli' in b.dataset) { o.lat = o.lon = null; o.approx = false; o.src = o.prec = null; touch(o); $('.pos', list).innerHTML = $('.noms-l', list).innerHTML = ''; }
    else if (b.dataset.voir) { const u = await DB.photoURL(b.dataset.voir); const d = dialog(`<div class="voir"><img src="${u}" alt="Photo de l’observation"><button type="button" class="btn sec">Fermer</button></div>`); d.className = 'plein'; $('button', d).onclick = () => d.close(); }
    else if (b.dataset.supph) { const id = b.dataset.supph, i = o.photos.indexOf(id); o.photos.splice(i, 1); touch(o); draw(); const fin = setTimeout(() => DB.del('photos', id), 7000); toast('Photo retirée.', 'Annuler', () => { clearTimeout(fin); o.photos.splice(i, 0, id); touch(o); if ($('#obs') === list) draw(); }, 6000); }
    else if ('sup' in b.dataset) { pending.delete(o.id); obs = obs.filter(q => q !== o); try { await DB.del('obs', o.id); } catch (er) { return fail(er); } ouvert = null; refresh(); draw(); const fin = setTimeout(() => o.photos.forEach(p => DB.del('photos', p)), 7000); toast('Observation supprimée.', 'Annuler', async () => { clearTimeout(fin); obs.push(o); await DB.put('obs', o); if ($('#obs') === list) { refresh(); draw(); } }, 6000); }
  });
  async function gps(o, b) {
    if (b.fin) return b.fin(); const t = $('span', b);
    const p = await affine(x => { if (!t.isConnected) return; t.textContent = x ? `± ${x < 1000 ? x + ' m' : Math.round(x / 1000) + ' km'}…` : 'Recherche…'; $('.pos', list).textContent = x ? 'La position s’affine. Touche à nouveau le bouton pour garder celle-ci.' : 'Recherche de la position, à ciel ouvert si possible.'; }, f => { b.fin = f; });
    b.fin = null; t.textContent = 'Ma position'; if (!obs.includes(o)) return;
    if (!p) { const q = $('.pos', list); if (q) q.innerHTML = posTxt(o); return; }
    o.lat = +p.latitude.toFixed(5); o.lon = +p.longitude.toFixed(5); o.approx = false; o.src = 'gps'; o.prec = Math.max(1, Math.round(p.accuracy)); nommer(o, (await lieux()).noms(o.lat, o.lon));
  }
  async function surCarte(o) {
    document.activeElement?.blur(); const d = dialog(''); d.className = 'plein-carte'; const C = await import('./choisir.js').catch(e => { console.error(e); d.close(); toast('La carte n’a pas pu s’ouvrir.'); }); if (!C) return;
    const st = { N: [-32.5, 147], Q: [-21.5, 145], T: [-19.5, 133.5], W: [-25.5, 122], S: [-30.5, 135.5], V: [-36.9, 144.5], M: [-42.1, 146.6], A: [-35.35, 149.08] }[cfg.etat];
    const r = await C.choisir(d, o.lat != null ? { lat: o.lat, lon: o.lon, z: o.approx ? 13 : 16 } : st ? { lat: st[0], lon: st[1], z: cfg.etat === 'A' ? 10 : 5 } : { lat: -27.5, lon: 133.5, z: 3.3 }, () => affine(() => { }, () => { }, 30, 7000));
    if (!r || !obs.includes(o)) return; o.lat = r.lat; o.lon = r.lon; o.approx = false; o.src = 'carte'; o.prec = null; nommer(o, r.noms);
  }
  let occ = false;
  $('.tampon').onclick = async () => {
    if (occ) return; occ = true; wake(); await flush();
    const avant = gagnes(), now = Date.now(), i = ofSp(s.id).length, o = { id: DB.uid(), sp: s.id, date: today(), lieu: '', lat: null, lon: null, approx: false, n: 1, zoo: false, notes: '', photos: [], rot: +(-.42 + Math.random() * .62).toFixed(3), cree: now, maj: now };
    try { await DB.put('obs', o); } catch (e) { occ = false; return fail(e); }
    if (!obs.length && navigator.storage?.persist) navigator.storage.persist().catch(() => { });
    obs.push(o); ouvert = o.id; let b = $('.grande'), coul = null;
    if (!i && s.img) { obs.pop(); b.outerHTML = big(true); obs.push(o); b = $('.grande'); coul = new Image(); coul.src = s.col; await Promise.race([coul.decode().catch(() => { coul = null; }), new Promise(r => setTimeout(r, 1500))]); }
    b.scrollIntoView({ block: 'center', behavior: 'instant' });
    await frappe(b, () => { $('.traces', b).insertAdjacentHTML('beforeend', trace(o, i, 'neuf')); if (coul) { coul.className = 'dess coule'; coul.alt = ''; $('.dess', b).after(coul); } }, i, g.c);
    occ = false; if ($('#obs') !== list) return; await draw(); $('.form', list)?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    const n = gagnes().filter(x => !avant.includes(x)); if (n.length) toast(`Badge obtenu : ${n.map(x => x.n).join(', ')}`, 'Voir', () => { depth++; location.hash = '#/progres'; }, 6000);
  };
  const m = $('[data-mod]'); if (m) m.onclick = () => { const x = extra.find(x => x.id === s.id), d = dialog(`<h2>${esc(s.fr)}</h2><div class="pile"><button type="button" class="btn sec" data-a>Modifier l’espèce</button><button type="button" class="btn danger" data-b>Supprimer cette espèce${ofSp(s.id).length ? ' et ses observations' : ''}</button><button type="button" class="btn" data-c>Fermer</button></div>`); $('[data-c]', d).onclick = () => d.close(); $('[data-a]', d).onclick = () => { d.close(); autre(x.g, x); }; $('[data-b]', d).onclick = async () => { for (const o of ofSp(s.id)) { await DB.del('obs', o.id); for (const p of o.photos) await DB.del('photos', p); } obs = obs.filter(o => o.sp !== s.id); await DB.del('extra', s.id); if (x.ph) await DB.del('photos', x.ph); extra = extra.filter(q => q.id !== s.id); d.close(); location.replace('#/'); }; };
  view.onclick = null; draw();
}

/* ---------- prudence ---------- */
const TEL = '<div class="tels"><a href="tel:000"><strong>000</strong>Urgences</a><a href="tel:131126"><strong>13 11 26</strong>Antipoison, 24 h sur 24</a></div>';
function dangerHTML(s) {
  const d = DANGER[s.id]; if (!d) return ''; const u = [d.r, ...d.f].join(' '), tel = d.n > 1 || /000|13 11 26/.test(u);
  return `<section class="prud n${d.n}"><h2>${SIGNE}${d.n > 1 ? 'Dangereux' : 'Prudence'}</h2><p>${esc(d.r)}</p><details><summary>${esc(d.t)}</summary><ol>${d.f.map(t => `<li>${esc(t)}</li>`).join('')}</ol>${tel ? TEL : ''}</details></section>`;
}

/* ---------- position ---------- */
/* le premier point donné par le téléphone est souvent mauvais : on écoute quelques secondes et on garde le meilleur */
function affine(suivi, poignee, assez = 10, duree = 15000) {
  return new Promise(ok => {
    if (!navigator.geolocation) { toast('La position n’est pas disponible sur cet appareil.'); return ok(null); }
    let m = null, id, t1, t2, clos = false; const fin = () => { if (clos) return; clos = true; navigator.geolocation.clearWatch(id); clearTimeout(t1); clearTimeout(t2); if (!m) toast('Position introuvable. Réessaie à ciel ouvert.', '', null, 7000); ok(m); };
    suivi(0); poignee(() => { if (m) fin(); });
    id = navigator.geolocation.watchPosition(p => { const c = p.coords; if (clos || Date.now() - p.timestamp > 60000) return; if (!m) t1 = setTimeout(fin, duree); if (!m || c.accuracy <= m.accuracy) { m = { latitude: c.latitude, longitude: c.longitude, accuracy: c.accuracy }; suivi(Math.max(1, Math.round(c.accuracy))); } if (m.accuracy <= assez) fin(); },
      e => { if (clos || e.code !== 1) return; clos = true; navigator.geolocation.clearWatch(id); clearTimeout(t1); clearTimeout(t2); toast('Position refusée. Autorise-la dans Réglages de l’iPhone, Confidentialité et sécurité, Service de localisation.', '', null, 7000); ok(null); }, { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
    t2 = setTimeout(() => { if (!m) fin(); }, 30000);
  });
}

/* ---------- carte postale ---------- */
async function poste(o, s) {
  if (!o) return; const g = GROUPS[s.g], aPh = o.photos.length > 0;
  const d = dialog(`<h2>Carte postale</h2><div class="apercu"><img alt="Aperçu de la carte postale"></div>${aPh ? '<label class="rang bascule"><span>Avec ma photo</span><input type="checkbox" checked><i></i></label>' : ''}<label>Petit mot <em>facultatif</em><textarea rows="2" maxlength="180" placeholder="Un bonjour d’Australie…">${esc(o.notes.slice(0, 180))}</textarea></label><div id="cp"></div><button type="button" class="btn sec" data-x>Fermer</button>`); d.className = 'poste-d'; $('[data-x]', d).onclick = () => d.close();
  const { carte: dessine } = await import('./postale.js'); let u, tour = 0;
  const fais = async () => {
    const t = ++tour; try {
      const b = await dessine({ s, o, g, date: fLong(o.date), mot: $('textarea', d).value.trim(), photo: aPh && $('input[type=checkbox]', d).checked ? await DB.photoURL(o.photos[0]) : null, credit: s.who ? `Dessin d’après une photo de ${s.who} · ${LIC[s.lic][0]} · iNaturalist` : '' });
      if (t !== tour || !d.isConnected) return; const old = u; u = URL.createObjectURL(b); $('.apercu img', d).src = u; if (old) setTimeout(() => URL.revokeObjectURL(old), 500);
      remettre($('#cp', d), b, `carte-postale-${norm(s.fr).replace(/[^a-z0-9]+/g, '-')}.jpg`, null, 'Envoyer la carte');
    } catch (e) { console.error(e); toast('La carte n’a pas pu être créée.'); }
  };
  let w; $('textarea', d).oninput = () => { clearTimeout(w); w = setTimeout(fais, 350); }; const cb = $('input[type=checkbox]', d); if (cb) cb.onchange = fais; d.addEventListener('close', () => { if (u) URL.revokeObjectURL(u); }); await fais();
}

/* le tampon : il arrive, frappe, laisse l'encre, repart */
async function frappe(card, encre, i, c) {
  if (calm.matches || !card.animate) { encre(); if (cfg.son) thud(); return; }
  const r = card.getBoundingClientRect(), x = r.right - 92 + POS[i % 5][0], y = (card.classList.contains('vu') ? r.top + 178 : r.bottom - 88) + POS[i % 5][1];
  stage.innerHTML = `<div class="ombre" style="left:${x}px;top:${y}px"></div><div class="outil" style="left:${x}px;top:${y}px">${TOOL}</div>`; const t = $('.outil', stage), o = $('.ombre', stage);
  o.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.7)' }, { opacity: .45, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 520, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
  await t.animate([{ transform: 'translate(40px,-330px) rotate(16deg) scale(1.18)', opacity: 0 }, { transform: 'translate(12px,-120px) rotate(9deg) scale(1.1)', opacity: 1, offset: .45 }, { transform: 'translate(8px,-132px) rotate(8deg) scale(1.1)', opacity: 1, offset: .68, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 }], { duration: 620, fill: 'forwards' }).finished;
  if (cfg.son) thud(); encre();
  for (let k = 0; k < 9; k++) { const p = document.createElement('i'), a = Math.random() * 6.28, d = 74 + Math.random() * 34, z = 2 + Math.random() * 4; p.className = 'goutte'; p.style.cssText = `left:${x}px;top:${y}px;width:${z}px;height:${z}px;background:${c}`; stage.append(p); p.animate([{ transform: `translate(${Math.cos(a) * 55}px,${Math.sin(a) * 55}px)`, opacity: .9 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`, opacity: 0 }], { duration: 480, easing: 'ease-out', fill: 'forwards' }); }
  card.animate([{ transform: 'none' }, { transform: 'translateY(4px) scale(.985) rotate(-.3deg)' }, { transform: 'translateY(-1px) rotate(.15deg)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  await t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05,.93)', offset: .35 }, { transform: 'scale(1)' }], { duration: 230 }).finished;
  o.animate([{ opacity: .45 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
  await t.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(26px,-90px) rotate(8deg)', opacity: 1, offset: .5 }, { transform: 'translate(90px,-360px) rotate(20deg)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.3,0,.8,.5)', fill: 'forwards' }).finished; stage.innerHTML = '';
}

/* ---------- carte ---------- */
const rowObs = L => L.map(o => { const s = sp(o.sp); return s ? `<a class="ligne" href="#/e/${encodeURIComponent(s.id)}"><i class="pastille" style="background:${GROUPS[s.g].c}"></i><span><strong>${esc(s.fr)}</strong><span>${fShort(o.date)}${o.lieu ? ' · ' + esc(o.lieu) : ''}</span></span></a>` : ''; }).join('');
function carte() {
  const L = obs.filter(o => o.lat != null && sp(o.sp)), sans = obs.length - L.length, dehors = L.filter(o => { const [x, y] = Carte.project(o.lat, o.lon); return x < -10 || y < -10 || x > 1010 || y > 910; });
  view.innerHTML = `<header class="tete simple"><h1>Mes observations</h1></header><div id="map"></div><div id="sel"><p class="aide">${!obs.length ? 'Les animaux tamponnés avec leur position apparaîtront ici.' : L.length ? 'Touche un point pour voir les animaux.' : 'Aucune observation n’a encore de position. Ouvre une observation, puis « Ajouter ma position ».'}${L.length && sans ? ` ${pl(sans, 'observation')} sans position.` : ''}</p></div>${dehors.length ? `<h2 class="petit">Hors de la carte</h2>${rowObs(dehors)}` : ''}`;
  view.onclick = null;
  cleanup = Carte.mount($('#map'), L.filter(o => !dehors.includes(o)), o => GROUPS[sp(o.sp).g].c, P => { const a = [...P].sort((x, y) => x.date < y.date ? 1 : -1), o = a[0]; $('#sel').innerHTML = `<h2 class="petit">${pl(a.length, 'observation')}</h2>${rowObs(a)}<a class="lien" target="_blank" rel="noopener" href="https://maps.apple.com/?ll=${o.lat},${o.lon}&q=${encodeURIComponent(sp(o.sp).fr)}">Ouvrir dans Plans</a>`; $('#sel').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
}

/* ---------- progrès ---------- */
function bilan() {
  const S = seenSet(), fois = {}; obs.forEach(o => fois[o.sp] = (fois[o.sp] || 0) + 1);
  return { sp: S, autres: [...S].filter(i => !byId.has(i)).length, parGroupe: GROUPS.map((_, i) => [...S].filter(id => sp(id)?.g === i).length), etats: new Set(obs.filter(o => o.lat != null).map(o => Carte.stateOf(o.lat, o.lon)).filter(Boolean)), maxFois: Math.max(0, ...Object.values(fois)), photos: obs.reduce((n, o) => n + o.photos.length, 0), defis: defisReussis() };
}
function gagnes() { const x = bilan(); return BADGES.filter(b => b.f(x) >= b.but); }
function progres() {
  const x = bilan(), B = BADGES.map(b => ({ ...b, v: Math.min(b.but, b.f(x)) })), ok = B.filter(b => b.v >= b.but);
  view.innerHTML = `<header class="tete simple"><h1>Mes progrès</h1></header><div class="bilan">${GROUPS.map((g, i) => { const t = species.filter(s => s.g === i), v = t.filter(s => x.sp.has(s.id)).length; return `<div style="--c:${g.c}"><span>${esc(g.n)}</span><span class="v"><strong>${v}</strong> / ${t.length}</span><div class="jauge"><i style="width:${v / t.length * 100}%"></i></div></div>`; }).join('')}</div><h2 class="petit">Badges <span>${ok.length} sur ${B.length}</span></h2><div class="badges">${[...ok, ...B.filter(b => b.v < b.but)].map(b => `<div class="badge${b.v >= b.but ? ' ok' : ''}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle cx="24" cy="24" r="17"/><path d="m24 13 3.2 7 7.6.8-5.7 5.1 1.6 7.5L24 29.6l-6.7 3.8 1.6-7.5-5.7-5.1 7.6-.8z"/></svg><div><strong>${esc(b.n)}</strong><span>${esc(b.d)}</span>${b.v < b.but ? `<span class="av">${b.v} / ${b.but}</span>` : '<span class="av">Obtenu</span>'}</div></div>`).join('')}</div>`; view.onclick = null;
}

/* ---------- réglages, sauvegarde, PDF ---------- */
async function remettre(box, blob, nom, fini, titre) {
  const file = new File([blob], nom, { type: blob.type }); let share = false; try { share = !!navigator.canShare?.({ files: [file] }); } catch { }
  box.innerHTML = `<button type="button" class="btn">${share ? titre || 'Enregistrer ou envoyer' : 'Télécharger'}</button>${titre ? '' : `<p class="aide">${esc(nom)} · ${(blob.size / 1e6 < .1 ? '0,1' : (blob.size / 1e6).toFixed(1).replace('.', ','))} Mo${share ? '. Choisis « Enregistrer dans Fichiers » ou envoie-le par mail.' : ''}</p>`}`;
  $('button', box).onclick = async () => {
    if (share) { try { await navigator.share({ files: [file] }); fini?.(); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); fini?.();
  };
}
function plus() {
  const nph = obs.reduce((n, o) => n + o.photos.length, 0);
  view.innerHTML = `<header class="tete simple"><h1>Réglages</h1></header>
  <section class="bloc"><h2>Sauvegarde</h2><p>Tes ${pl(obs.length, 'observation')} et ${pl(nph, 'photo')} existent uniquement sur ce téléphone. Une sauvegarde permet de tout retrouver si tu le perds ou si tu en changes.</p><p class="aide">${cfg.sauve ? 'Dernière sauvegarde : ' + new Date(cfg.sauve).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Aucune sauvegarde pour l’instant.'}</p><div id="sv"><button type="button" class="btn" ${obs.length ? '' : 'disabled'}>Préparer une sauvegarde</button></div><label class="btn sec">Restaurer une sauvegarde<input type="file" id="rest" accept=".json,application/json"></label><p class="aide">Restaurer ajoute les observations du fichier à celles déjà présentes, sans rien effacer.</p></section>
  <section class="bloc"><h2>Carnet souvenir en PDF</h2><p>Les cases tamponnées, puis ton journal avec notes et photos.</p><label>Titre sous la couverture <em>facultatif</em><input id="titre" maxlength="48" value="${esc(cfg.titre)}" placeholder="Voyage 2027"></label><label class="rang bascule"><span>Inclure aussi les espèces non vues</span><input type="checkbox" id="tout"><i></i></label><div id="pdf"><button type="button" class="btn" ${obs.length ? '' : 'disabled'}>Créer le PDF</button></div>${obs.length ? '' : '<p class="aide">Disponible dès le premier tampon.</p>'}</section>
  <section class="bloc"><h2>Options</h2><label class="rang bascule"><span>Son du tampon</span><input type="checkbox" id="son" ${cfg.son ? 'checked' : ''}><i></i></label><p class="aide" id="hl">Vérification du mode hors ligne…</p><button type="button" class="btn sec" id="maj">Chercher une mise à jour</button><p class="aide" id="majt" aria-live="polite"></p></section>
  <section class="bloc"><h2>En cas d’urgence</h2>${TEL}<p>Les fiches des animaux à risque indiquent les premiers gestes, même sans réseau. Dans la recherche, tape « dangereux ». Elles résument des conseils officiels australiens et ne remplacent pas une formation aux premiers secours.</p><p class="aide">Sources, consultées en décembre 2026 : ${SOURCES.map(([n, u]) => `<a target="_blank" rel="noopener" href="${u}">${esc(n)}</a>`).join(', ')}.</p></section>
  <section class="bloc"><h2>À propos</h2><p>${species.length} espèces parmi les plus faciles à croiser, du bush au récif. Les tailles sont celles d’adultes ; « + queue » donne la longueur de la tête et du corps, sans la queue. Le lieu indiqué est un bon endroit pour voir l’animal ; il peut aussi vivre ailleurs en Australie.</p><p>Les États et la saison du défi viennent des observations publiées sur iNaturalist : ils montrent où et quand chaque animal est signalé, pas une aire de répartition officielle.</p><p>On observe de loin. On ne nourrit pas et on ne touche pas la faune sauvage.</p><p>Tes observations et tes photos ne sont envoyées nulle part. Seule exception : quand tu ouvres « Sur la carte » avec du réseau, le fond vient d’OpenStreetMap, qui reçoit la zone affichée.</p><a class="lien" href="#/credits">Crédits et licences des dessins</a></section>`; view.onclick = null;
  $('#sv button').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'Préparation…'; try { await flush(); const m = Date.now(), blob = await DB.exportBlob(cfg.defis); remettre($('#sv'), blob, `carnet-australie-${today()}.json`, () => { cfg.sauve = m; saveCfg(); toast('Sauvegarde faite. Garde le fichier ailleurs que sur ce téléphone.', '', null, 6000); }); } catch (er) { console.error(er); b.disabled = false; b.textContent = 'Préparer une sauvegarde'; toast('La sauvegarde a échoué.'); } };
  $('#rest').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const r = await DB.importText(await f.text()); if (r.defis) { cfg.defis = { ...r.defis, ...cfg.defis }; saveCfg(); } await charge(); toast(r.n ? `${pl(r.n, 'observation restaurée', 'observations restaurées')}.` : 'Rien de nouveau dans ce fichier : tout était déjà là.'); plus(); } catch (er) { console.error(er); toast(er.message === 'format' ? 'Ce fichier n’est pas une sauvegarde du carnet.' : 'La restauration a échoué. Le fichier est peut-être trop lourd ou abîmé.', '', null, 6000); } };
  $('#son').onchange = e => { cfg.son = e.target.checked; saveCfg(); if (cfg.son) { wake(); thud(); } }; $('#titre').oninput = e => { cfg.titre = e.target.value; saveCfg(); };
  $('#pdf button').onclick = async e => {
    const b = e.target, box = $('#pdf'); b.disabled = true; b.textContent = 'Création…';
    try {
      const { build } = await import('./pdf.js'), only = !$('#tout').checked, A = every().map(s => ({ ...s, obs: ofSp(s.id) })), V = A.filter(s => s.obs.length), J = [...obs].filter(o => sp(o.sp)).sort((a, b) => a.date < b.date ? -1 : 1).map(o => ({ ...o, nom: sp(o.sp).fr })), x = bilan();
      const blob = await build({ seen: V, all: A, groups: GROUPS, obs: J, photo: DB.photoURL, fmt: fShort, onlySeen: only, title: cfg.titre.trim(), stats: { ligne1: pl(V.length, 'espèce observée', 'espèces observées'), ligne2: J.length > 1 ? `${J.length} observations` : '1 observation', ligne3: J[0].date === J[J.length - 1].date ? fLong(J[0].date) : `du ${fShort(J[0].date)} au ${fShort(J[J.length - 1].date)}` }, credits: L => creditLines(L), onStep: n => { b.textContent = `Création… page ${n}`; } });
      if (box.isConnected) remettre(box, blob, `carnet-australie-souvenir-${today()}.pdf`);
    } catch (er) { console.error(er); b.disabled = false; b.textContent = 'Créer le PDF'; toast('Le PDF n’a pas pu être créé.'); }
  };
  $('#maj').onclick = e => chercheMaj(e.currentTarget, $('#majt'));
  etatHL();
}
const LIC = { 'cc0': ['CC0, domaine public', 'https://creativecommons.org/publicdomain/zero/1.0/deed.fr'], 'cc-by': ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.fr'], 'cc-by-sa': ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/deed.fr'], 'cc-by-nc': ['CC BY-NC 4.0', 'https://creativecommons.org/licenses/by-nc/4.0/deed.fr'], 'cc-by-nc-sa': ['CC BY-NC-SA 4.0', 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr'] };
const NOTE = ['Les dessins sont des esquisses tirées de photos publiées sur iNaturalist (inaturalist.org). Chaque photo a été modifiée : animal détouré, puis redessiné au crayon, sans et avec ses couleurs. Les photos restent la propriété de leurs auteurs, cités par numéro de case.', 'Une grande partie des photos est sous licence non commerciale (NC) : ce carnet est destiné à un usage personnel et ne doit pas être vendu.', 'Faute de bonne photo libre, les cases 062, 391 et 419 montrent une espèce très proche. Dans les cases 022, 291, 292 et 295, le bout de la queue a été complété ; case 334, les doigts cachés par l’herbe.'];
const parLic = L => Object.entries(LIC).map(([k, v]) => [k, v, L.filter(s => s.lic === k)]).filter(x => x[2].length);
const creditLines = L => [...NOTE, ...parLic(L).flatMap(([, v, S]) => ['', `${v[0]} (${v[1].replace(/https:\/\/|\/deed\.fr/g, '')})`, S.map(s => `${s.num} ${s.who}`).join(' · ')])];
function credits() { view.innerHTML = `<div class="barre">${back('#/plus').replace('Carnet</a>', 'Réglages</a>')}</div><section class="bloc credits"><h1>Crédits des dessins</h1>${NOTE.map(t => `<p>${esc(t)}</p>`).join('')}${parLic(species).map(([, v, S]) => `<h2><a target="_blank" rel="noopener" href="${v[1]}">${v[0]}</a></h2><p>${S.map(s => `${s.num} ${esc(s.who)}`).join(' · ')}</p>`).join('')}<h2>Carte et polices</h2><p>Contours et villes : Natural Earth, domaine public. Localités : Australian Postcodes, de Matthew Proctor. Parcs nationaux : lieux publiés sur iNaturalist, simplifiés. Carte détaillée : © contributeurs OpenStreetMap, licence ODbL. Polices Fraunces et Work Sans, licence SIL Open Font.</p></section>`; view.onclick = null; }

/* ---------- hors ligne ---------- */
let hl = { n: 0, ok: false };
async function etatHL() { const e = $('#hl'); if (!e) return; e.textContent = !('caches' in window) ? 'Le mode hors ligne n’est pas disponible ici.' : hl.ok ? 'Tous les dessins sont enregistrés : le carnet fonctionne sans réseau.' : `Préparation du mode hors ligne : ${Math.floor(hl.n / species.length * 50)} %. Garde l’appli ouverte avec du réseau.`; }
async function precharge() {
  if (!('caches' in window) || !navigator.serviceWorker?.controller) return;
  const c = await caches.open('dessins-v1'), have = new Set((await c.keys()).map(r => r.url)), todo = [...species.map(s => s.img), ...species.map(s => s.col)].map(u => new URL(u, location.href).href).filter(u => !have.has(u)); hl.n = species.length * 2 - todo.length; hl.ok = !todo.length; etatHL(); if (hl.ok) return;
  let ko = 0; const w = async () => { while (todo.length && ko < 6) { const u = todo.shift(); try { const r = await fetch(u); if (!r.ok) throw 0; if (!await c.match(u)) await c.put(u, r); hl.n++; if (hl.n % 10 === 0) etatHL(); } catch { ko++; todo.push(u); } } };
  await Promise.all(Array.from({ length: 6 }, w)); hl.ok = !todo.length; etatHL(); if (hl.ok) { if (!$('#toast').classList.contains('on')) toast('Carnet prêt à être utilisé sans réseau.', '', null, 3000); } else addEventListener('online', precharge, { once: true });
}
let reg = null;
async function chercheMaj(b, t) {
  if (!reg) { t.textContent = 'Les mises à jour ne sont pas disponibles ici.'; return; }
  b.disabled = true; t.textContent = 'Recherche…';
  try {
    if (!reg.waiting) {
      await reg.update(); const n = reg.installing;
      if (n) { t.textContent = 'Nouvelle version trouvée, téléchargement…'; await new Promise((ok, ko) => { const f = () => { if (n.state === 'installed') ok(); else if (n.state === 'redundant') ko(new Error('installation')); }; n.addEventListener('statechange', f); f(); }); }
    }
    if (reg.waiting) { t.textContent = 'Installation…'; await flush(); reg.waiting.postMessage('maj'); return; }
    t.textContent = 'Tu as la dernière version.';
  } catch (e) { console.warn(e); t.textContent = navigator.onLine ? 'La recherche a échoué. Réessaie dans un moment.' : 'Il faut du réseau pour chercher une mise à jour.'; }
  b.disabled = false;
}
async function sw() {
  if (!('serviceWorker' in navigator)) return; let recharge = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recharge) location.reload(); else { recharge = true; precharge(); } });
  try {
    const r = reg = await navigator.serviceWorker.register('./sw.js');
    const dit = () => { if (r.waiting && navigator.serviceWorker.controller) toast('Une nouvelle version du carnet est prête.', 'Mettre à jour', async () => { await flush(); r.waiting?.postMessage('maj'); }, 0); };
    dit(); r.addEventListener('updatefound', () => { const n = r.installing; n?.addEventListener('statechange', () => { if (n.state === 'installed') dit(); }); });
    /* l'appli reste souvent ouverte en arrière-plan : on cherche aussi à chaque retour */
    let vu = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (r.waiting) return dit(); if (Date.now() - vu > 60000) { vu = Date.now(); r.update().catch(() => { }); } });
  } catch (e) { console.warn(e); }
  precharge();
}

/* ---------- installation ---------- */
function installer() {
  tabs.hidden = true; view.className = 'v-inst';
  view.innerHTML = `<div class="inst"><img src="./icons/icon-180.png" alt="" width="96" height="96"><p class="sur">Carnet d’observation</p><h1>Faune d’Australie</h1><p>Un carnet de ${species.length} animaux à tamponner, qui fonctionne sans réseau. Installe-le d’abord sur ton iPhone :</p><ol><li><span>Dans Safari, touche <svg viewBox="0 0 24 24" aria-label="Partager"><path d="M12 15V3.5M8 7l4-4 4 4M7 11H5.5v9.5h13V11H17"/></svg> <strong>Partager</strong>. S’il n’est pas visible, touche d’abord <strong>···</strong></span></li><li><span>Choisis <strong>Sur l’écran d’accueil</strong>, puis <strong>Ajouter</strong></span></li><li><span>Ouvre <strong>Australie</strong> depuis l’écran d’accueil</span></li></ol><button type="button" class="lien">Continuer dans le navigateur</button><p class="aide">Sans installation, Safari peut effacer tes observations après quelques jours sans visite. Et elles ne suivront pas dans l’appli installée.</p></div>`;
  $('button', view).onclick = () => { sessionStorage.setItem('nav', '1'); demarre(); };
}
async function charge() { obs = (await DB.all('obs')).map(o => ({ lieu: '', notes: '', n: 1, zoo: false, photos: [], lat: null, lon: null, rot: -.2, cree: 0, maj: 0, ...o })); extra = await DB.all('extra'); await photosX(); }
async function demarre() {
  try { await DB.open(); await charge(); cfg = { ...cfg, ...(await DB.get('meta', 'cfg') || {}) }; } catch (e) { console.error(e); view.innerHTML = '<div class="vide"><p>Le stockage du navigateur est bloqué. Quitte la navigation privée, puis rouvre le carnet.</p></div>'; return; }
  await document.fonts?.load("700 27px 'Work Sans'").catch(() => { }); await document.fonts?.load("700 52px 'Fraunces'").catch(() => { });
  addEventListener('hashchange', route); route(); sw();
}
if (ios && !standalone && !sessionStorage.getItem('nav')) installer(); else demarre();
