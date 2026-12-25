// Interface du relevé
Object.assign(IC, { retour: 'M15 5l-7 7 7 7', photo: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7z', suite: 'M9 5l7 7-7 7', tel: 'M6 4h4l2 5-3 2c1 2 2 3 4 4l2-3 5 2v4c0 1-1 2-2 2C10 20 4 14 4 6c0-1 1-2 2-2z', lieu: 'M12 21c-5-6-7-9-7-12a7 7 0 0114 0c0 3-2 6-7 12zM12 6.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z', points: 'M12 4.200a.8.8 0 100 1.600.8.8 0 000-1.600zM12 11.200a.8.8 0 100 1.600.8.8 0 000-1.600zM12 18.200a.8.8 0 100 1.600.8.8 0 000-1.600z', effacer: 'M9 6h11v12H9l-6-6zM12 9.500l5 5M17 9.500l-5 5' });
const prefs = (() => { try { return JSON.parse(localStorage.getItem('releve') || '{}') } catch { return {} } })(), memPrefs = () => { try { localStorage.setItem('releve', JSON.stringify(prefs)) } catch { } };
const isoJ = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- pavé de saisie ----------
const Pave = (() => {
  let s = null, v = '', neuf = true; const U = { mm: 1, cm: 10, m: 1000 }, un = () => s.deg ? '°' : prefs.u || 'mm';
  const enTxt = x => x == null ? '' : String(+(x / (s.deg ? 1 : U[un()])).toFixed(4)).replace('.', ',');
  function maj() {
    const n = num(v, null), mm = n == null ? null : s.deg ? n : r1(n * U[un()]); $('#pvv').textContent = v || '0'; $('#pvv').classList.toggle('vide', !v || neuf); $('#pvu').textContent = un();
    $('#pve').textContent = s.deg || un() === 'mm' || mm == null ? s.aide || '' : `${fr(mm, 1)} mm`; $$('#pave [data-un]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.un === un()); b.hidden = !!s.deg }); $('#pvok').disabled = !(mm > 0 || mm === 0 && s.zero);
  }
  function touche(k) {
    if (!s) return; if (k === 'ok') { const n = num(v, null); if (n == null) return; const mm = s.deg ? n : r1(n * U[un()]); if (!(mm > 0 || mm === 0 && s.zero)) return; if (!s.deg && mm > 100000) return toast('Cette cote dépasse 100 m. Vérifiez l’unité.'); if (s.deg && (mm < 10 || mm > 350)) return toast('L’angle doit être entre 10° et 350°.'); const q = s; ferme(true); q.set(mm, fr(mm, 1)); q.suite?.(); return }
    if (k === 'passer') { const q = s; ferme(true); return q.saute?.() } if (k === 'x') return ferme();
    if (k in U) { const mm = num(v, null) == null ? null : num(v) * U[un()]; prefs.u = k; memPrefs(); if (neuf && mm != null) v = enTxt(mm); return maj() }   // la valeur déjà enregistrée est convertie, pas celle en cours de frappe
    if (k === 'eff') v = neuf ? '' : v.slice(0, -1); else { if (neuf) v = ''; if (k === ',') { if (!v.includes(',')) v = (v || '0') + ',' } else if (v.replace(',', '').length < 7) v = v === '0' ? k : v + k } neuf = false; maj();
  }
  function ferme(muet) { const q = s; s = null; $('#pave').hidden = true; document.body.classList.remove('pv'); if (q && !muet) q.fin?.() }
  function init() {
    $('#pave').innerHTML = `<div class="pvh"><div><b id="pvt"></b><small id="pve"></small></div><button class="ib" data-t="x" aria-label="Fermer le pavé">${ic('x')}</button></div><div class="pva"><output id="pvv"></output><span id="pvu"></span><div class="un">${Object.keys(U).map(u => `<button data-un="${u}" data-t="${u}">${u}</button>`).join('')}</div></div><div class="tch">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'eff'].map(k => `<button data-t="${k}"${k === 'eff' ? ' aria-label="Effacer"' : ''}>${k === 'eff' ? ic('effacer') : k}</button>`).join('')}</div><div class="pvb"><button id="pvs" data-t="passer"></button><button id="pvok" data-t="ok">Valider</button></div>`;
    $('#pave').addEventListener('click', e => { const t = e.target.closest('[data-t]'); if (t) touche(t.dataset.t) });
    addEventListener('keydown', e => { if (!s || $('dialog[open]')) return; const k = /^[0-9]$/.test(e.key) ? e.key : { ',': ',', '.': ',', Backspace: 'eff', Enter: 'ok', Tab: 'ok', Escape: 'x' }[e.key]; if (k) { e.preventDefault(); touche(k) } });   // clavier ou mètre laser qui se comporte comme un clavier
  }
  return { init, get ouvert() { return !!s }, ferme, ouvre(x) { s = x; v = enTxt(x.val); neuf = true; $('#pvt').textContent = x.titre; $('#pvs').textContent = x.passer || ''; $('#pvs').hidden = !x.passer; $('#pave').hidden = false; document.body.classList.add('pv'); maj(); document.body.style.setProperty('--ph', innerWidth < 640 ? $('#pave').offsetHeight + 'px' : '0px') } };
})();

// ---------- état ----------
let R = null, S = { v: 'home' }, H = [], sauveT, hl = null, guide = null;
const pc = () => R?.rooms.find(p => p.id === S.p), mur = () => pc()?.w.find(w => w.id === S.w), elt = () => mur()?.el.find(e => e.id === S.e);
async function sauve() { clearTimeout(sauveT); sauveT = 0; if (!R) return; Vers.marque(R); try { await Base.ecrire(R); Nuage.bientot() } catch (e) { console.error(e); toast('L’enregistrement a échoué. Vérifiez la place libre dans l’appareil.', 9000) } }
const bientot = () => { clearTimeout(sauveT); sauveT = setTimeout(sauve, 350) };
const memo = () => { H.push(JSON.stringify(R)); if (H.length > 50) H.shift() }, modif = f => { memo(); f(); sauve(); rendu() };
function va(n, garde) { S = n; guide = null; hl = null; if (Pave.ouvert) Pave.ferme(true); try { prefs.ici = { ...n, r: R?.id }; memPrefs() } catch { } rendu(); if (!garde) $('#v').scrollTop = 0 }
function retour() {
  if ($('dialog[open]')) { $('dialog[open]').close(); return true } if (Pave.ouvert) { guide = null; Pave.ferme(); return true } if (Ecran.ouvert) { Ecran.ferme(); rendu(); return true }
  if (S.v === 'el') va({ v: 'mur', p: S.p, w: S.w }); else if (S.v === 'mur') va({ v: 'piece', p: S.p }); else if (S.v === 'piece') va({ v: 'rel' }); else if (S.v === 'rel') { sauve(); R = null; H = []; va({ v: 'home' }) } else return false; return true;
}
window.retour = retour;

// ---------- champs de mesure : une clé désigne une cote ----------
function cible(k) {
  const p = pc(), [t, a, b, c] = k.split(':'), r = Mes.resout(p);
  if (k === 'h') return { titre: 'Hauteur sous plafond', aide: 'Du sol fini au plafond', get: () => p.h, set: v => { p.h = v } };
  if (k === 'diag') return { titre: 'Diagonale', aide: `Du coin 1 au coin 3${r.d1 ? `, environ ${fr(r.d1)}` : ''}`, get: () => p.diag, set: v => { p.diag = v } };
  const w = p.w.find(w => w.id === a), i = p.w.indexOf(w); if (!w) return null;
  if (t === 'w') {
    if (b[0] === 'm') { const j = +b[1]; return { titre: `Mur ${i + 1}, largeur${['', ' à mi-hauteur', ' en haut'][j]}`, aide: j ? 'La plus petite des trois est gardée' : r.st[i] === 'calc' ? `Calculé : ${fr(r.L[i])} mm. Mesurez pour vérifier.` : 'D’un angle à l’autre, au sol', get: () => w.m[j], set: v => { w.m[j] = v }, hl: a } }
    if (b === 'a') return { titre: `Angle entre les murs ${i + 1} et ${(i + 1) % p.w.length + 1}`, aide: 'Vu de l’intérieur : 90 pour un angle droit', deg: true, get: () => r1(r.a[i]), set: v => { w.a = v; if (p.diag) p.diag = null }, hl: a };
    const T = { hg: ['hauteur à gauche', 'Laissez vide si le plafond est droit'], hd: ['hauteur à droite', 'Laissez vide si le plafond est droit'], bas: ['hauteur du mur bas', 'Du sol au départ de la pente'], run: ['profondeur de la pente', 'Du mur bas jusqu’à l’aplomb du plafond plat'] }[b]; return { titre: `Mur ${i + 1}, ${T[0]}`, aide: T[1], get: () => w[b], set: v => { w[b] = v }, hl: a };
  }
  const e = w.el.find(e => e.id === b); if (!e) return null; const pt = ELS[e.t][1] === 'pt', cote = e.ref === 'd' ? 'droit' : 'gauche';
  return { titre: `${Mes.nomEl(e)}, ${{ x: 'position', w: 'largeur', h: 'hauteur', y: e.t === 'fenetre' ? 'hauteur d’allège' : 'hauteur au sol', d: 'profondeur' }[c]}`, aide: c === 'x' ? `De l’angle ${cote} ${pt ? 'à l’axe' : 'au bord'}` : c === 'y' ? pt ? 'Du sol à l’axe' : 'Du sol au bas' : c === 'd' ? 'Depuis le mur' : '', zero: c === 'x' && !pt || c === 'y', get: () => e[c], set: v => { e[c] = v }, hl: a, el: b };
}
function saisir(k, suite) {
  const c = cible(k); if (!c) return; hl = { w: c.hl, k, e: c.el, diag: k === 'diag', h: k === 'h' }; rendu(); const fin = () => { hl = null; rendu() }, n = suite ? null : c.get() != null && !c.deg ? 'Effacer la cote' : null;
  Pave.ouvre({ titre: c.titre, aide: c.aide, val: c.get(), deg: c.deg, zero: c.zero, passer: suite ? 'Passer' : n, saute: () => { if (suite) return suite(k); modif(() => c.set(null)); fin() }, set: v => { memo(); c.set(v); sauve(); controle(k, v) }, suite: suite ? () => suite() : fin, fin: () => { guide = null; fin() } });
  $('#v').scrollTop = S.v === 'piece' ? 0 : $('#v').scrollTop;
}
function controle(k, v) {                                                          // valeurs improbables : on garde, mais on prévient
  const p = pc(), [t, , , c] = k.split(':'); if (k === 'h' && (v < 1800 || v > 4500)) toast(`Hauteur de ${fr(v)} mm enregistrée. Est-ce la bonne unité ?`, 5000); else if (/^w:.*:m\d$/.test(k) && v < 100) toast(`Mur de ${fr(v)} mm enregistré. Est-ce la bonne unité ?`, 5000);
  else if (k === 'diag' && Mes.resout(p).diagKo) toast('Cette diagonale est impossible avec ces murs. Elle est gardée mais pas appliquée.', 6000); else if (t === 'e' && c !== 'd' && c !== 'y' && c !== 'x' && v < 20) toast(`${fr(v)} mm enregistré. Est-ce la bonne unité ?`, 5000);
}
// enchaîne toutes les cotes manquantes ; filtre = clés à parcourir
function enchaine(filtre) {
  const vu = new Set(); guide = true; const suivant = passe => { if (!guide) return; if (passe) vu.add(passe); const l = Mes.reste(pc()).filter(q => !vu.has(q[0]) && (!filtre || filtre(q[0]))); if (!l.length) { guide = null; hl = null; rendu(); return toast(vu.size ? 'Fin de la liste, avec des cotes passées.' : 'Cotes prises.', 1800) } saisir(l[0][0], suivant) }; suivant();
}

// ---------- dessins ----------
function planSvg(p, w, h, o = {}) {
  const { room, r } = Sortie.plan(p), xs = r.pts.map(q => q[0]), ys = r.pts.map(q => q[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], m = o.mini ? 6 : 50, k = Math.min((w - 2 * m) / Math.max(1, b[2] - b[0]), (h - 2 * (o.mini ? 6 : 40)) / Math.max(1, b[3] - b[1])), x = (b[0] + b[2]) / 2 - w / 2 / k, y = (b[1] + b[3]) / 2 - h / 2 / k;
  room.th = o.mini ? 4 / k : 9 / k; const d = dwgRoom({ room, furn: [] }, 3.78 / k, { names: false }); let s = d.svgInner();
  if (!o.mini) {
    const W = walls(room); if (hl?.diag || p.diag && r.diag) s += `<path d="M${r.pts[0]}L${r.pts[2]}" stroke="${hl?.diag ? '#e8402a' : '#7d8890'}" stroke-width="${(hl?.diag ? 4 : 1.5) / k}" stroke-dasharray="${8 / k} ${6 / k}" fill="none"/>`;
    for (const q of W) {
      const t = p.w[q.i], st = r.st[q.i], on = hl?.w === t.id, c = on ? '#e8402a' : st === 'non' ? '#e8402a' : st === 'calc' ? '#2f7fd6' : null, at = (u, n) => [q.a[0] + q.u[0] * u + q.n[0] * n, q.a[1] + q.u[1] * u + q.n[1] * n], A = at(0, -room.th / 2), B = at(q.l, -room.th / 2);
      if (c) s += `<path d="M${A}L${B}" stroke="${on ? c : '#fff'}" stroke-width="${(on ? 13 : 10) / k}"/>${on ? '' : `<path d="M${A}L${B}" stroke="${c}" stroke-width="${5 / k}" stroke-dasharray="${9 / k} ${6 / k}"/>`}`;
      const vert = Math.abs(q.u[1]) > .75, P = at(q.l / 2, -room.th - (vert ? 16 : 17) / k), N = at(q.l / 2, 17 / k), v = st === 'non' ? '?' : fr(r.L[q.i]), place = q.l * k > v.length * 8 + 12;
      s += `${place ? `<text x="${P[0]}" y="${P[1] + 5 / k}" ${vert && v !== '?' ? `transform="rotate(-90 ${P[0]} ${P[1]})"` : ''} class="cot ${st}" font-size="${16 / k}" text-anchor="middle">${v}</text>` : ''}<circle cx="${N[0]}" cy="${N[1]}" r="${11 / k}" fill="${on ? '#e8402a' : '#1d3a5f'}"/><text x="${N[0]}" y="${N[1] + 4.7 / k}" font-size="${13.5 / k}" class="nm" text-anchor="middle">${q.i + 1}</text><path d="M${at(0, 0)}L${at(q.l, 0)}" stroke="#0000" stroke-width="${46 / k}" data-a="mur" data-id="${esc(t.id)}" style="cursor:pointer"/>`;
    }
    const c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; if (p.f !== 'niche') s += `<text x="${c[0]}" y="${c[1]}" font-size="${15 / k}" class="ctr" text-anchor="middle">H ${p.h ? fr(p.h) : '?'}</text>${r.st.includes('non') ? '' : `<text x="${c[0]}" y="${c[1] + 20 / k}" font-size="${15 / k}" class="ctr" text-anchor="middle">${fr(Math.abs(area(r.pts)) / 1e6, 2)} m²</text>`}`;
  }
  return `<svg viewBox="${x} ${y} ${w / k} ${h / k}" width="${w}" height="${h}" role="img" aria-label="Plan de la pièce">${s}</svg>`;
}
function elevSvg(p, i, w, h) { const r = Mes.resout(p), H0 = p.h || 2500, S = Math.max(r.L[i] / (w - 74), H0 / (h - 62)) * 3.78, d = Sortie.elevation(p, i, S, { r, sel: hl?.e || S0e() }), k = 3.78 / S, vw = w / k, vh = h / k; let x = d.svgInner(); p.w[i].el.forEach(e => { const L = r.L[i], pt = ELS[e.t][1] === 'pt', g = f => Mes.def(e, f), W = Math.max(g('w'), 40 / k), hh = Math.max(g('h'), 40 / k), cx = Mes.x0(e, L) + g('w') / 2, cy = pt ? -g('y') : -g('y') - g('h') / 2; x += `<rect x="${cx - W / 2}" y="${cy - hh / 2}" width="${W}" height="${hh}" fill="#0000" data-a="el" data-id="${esc(e.id)}" style="cursor:pointer"/>` }); return `<svg viewBox="${r.L[i] / 2 - vw / 2 - 12 / k} ${-H0 - 16 / k} ${vw} ${vh}" width="${w}" height="${h}" role="img" aria-label="Mur vu de l’intérieur">${x}</svg>` }
const S0e = () => S.v === 'el' ? S.e : null;

// ---------- écrans ----------
const M = (k, n, v, o = {}) => `<button class="m${v == null || v === '' ? o.opt ? ' opt' : ' miss' : ''}${hl?.k === k ? ' on' : ''}" data-a="mes" data-k="${esc(k)}"><span>${esc(n)}</span><b>${v == null || v === '' ? o.vide || 'À mesurer' : esc(v)}</b></button>`;
const mmv = v => v == null ? null : fr(v, 1).replace(/ /g, '\u00a0'), pl = (n, s, p) => `${n} ${n > 1 ? p || s + 's' : s}`;
const chp = (id, n, v, o = '') => `<label class="f">${n}<input id="${id}" value="${esc(v || '')}" autocomplete="off" ${o}></label>`, zone = (id, n, v, ph = '') => `<label class="f">${n}<textarea id="${id}" rows="3" placeholder="${esc(ph)}">${esc(v || '')}</textarea></label>`;
const manque = p => Mes.reste(p).filter(q => !q[2]).length, etat = p => { const n = manque(p); return n ? `<span class="et ko">${pl(n, 'cote')} à prendre</span>` : `<span class="et ok">Cotes prises</span>` };
const galerie = l => l.length ? `<div class="gal">${l.map(f => `<button data-a="photo" data-id="${esc(f.id)}"><img data-i="${esc(f.i)}" alt=""><span>${esc(f.cap || (f.an?.length ? pl(f.an.length, 'annotation') : 'Annoter'))}</span></button>`).join('')}</div>` : '';
const VUES = {
  async home() {
    const L = (await Base.tous()).sort((a, b) => b.updated - a.updated);
    return { t: 'Relevés', atl: Lien.bouton(), act: `<button class="ib" data-a="menuH" aria-label="Autres actions">${ic('points')}</button>`, h: L.length ? `<div class="lst">${L.map(r => { const n = r.rooms.reduce((s, p) => s + manque(p), 0), f = r.rooms.reduce((s, p) => s + p.ph.length, 0); return `<button class="rw" data-a="ouvre" data-id="${esc(r.id)}"><span><b>${esc(r.client || r.name)}</b><small>${esc([r.adr, Sortie.dateFr(r.date)].filter(Boolean).join(', '))}</small><small>${pl(r.rooms.length, 'pièce')}, ${pl(f, 'photo')}</small></span>${r.rooms.length ? n ? `<span class="et ko">${pl(n, 'cote')} à prendre</span>` : '<span class="et ok">Cotes prises</span>' : ''}${ic('suite')}</button>` }).join('')}</div>` : `<div class="vide">${accueil()}<h2>Prenez vos cotes chez le client</h2><p>Créez un relevé, choisissez la forme de la pièce, puis laissez-vous guider d’une cote à l’autre. Tout reste dans l’appareil, même sans réseau.</p></div>`, b: `<button class="b pri" data-a="neuf">${ic('plus')}Nouveau relevé</button>` };
  },
  rel() {
    const vide = !R.client && !R.adr; return {
      t: R.client || R.name, act: `<button class="ib" data-a="menuR" aria-label="Autres actions">${ic('points')}</button>`, h: `<section><h2>Pièces</h2>${R.rooms.length ? `<div class="lst">${R.rooms.map(p => `<button class="rw" data-a="piece" data-id="${esc(p.id)}">${planSvg(p, 76, 60, { mini: 1 })}<span><b>${esc(p.n)}</b><small>${pl(p.w.length, 'mur')}, ${pl(p.ph.length, 'photo')}</small>${etat(p)}</span>${ic('suite')}</button>`).join('')}</div>` : '<p class="aide">Aucune pièce pour l’instant.</p>'}<button class="b" data-a="addP">${ic('plus')}Ajouter une pièce</button></section>
      <section><h2>Client</h2>${chp('r.client', 'Nom', R.client, 'autocapitalize="words"')}${chp('r.tel', 'Téléphone', R.tel, 'type="tel" inputmode="tel"')}${chp('r.adr', 'Adresse', R.adr, 'autocapitalize="sentences"')}${window.Natif && (R.tel || R.adr) ? `<div class="ligne">${R.tel ? `<button class="b" data-a="appel">${ic('tel')}Appeler</button>` : ''}${R.adr ? `<button class="b" data-a="carte">${ic('lieu')}Itinéraire</button>` : ''}</div>` : ''}<label class="f">Date du relevé<input id="r.date" type="date" value="${esc(R.date)}"></label>${zone('r.acces', 'Accès et livraison', R.acces, 'Étage, ascenseur, largeur de l’escalier, stationnement')}</section>${Lien.A ? `<section><h2>Chantier</h2><p class="aide">${R.ch ? 'Ce relevé est rangé dans un chantier.' : 'Rangez ce relevé dans un chantier pour y retrouver aussi le dessin, les achats et le devis.'}</p><div class="ligne">${R.ch ? `<button class="b" data-a="versCh">${ic('suite')}Ouvrir le chantier</button>` : ''}<button class="b" data-a="choixCh">${R.ch ? 'Changer' : ic('plus') + 'Choisir un chantier'}</button></div></section>` : ''}`,
      b: `<button class="b pri" data-a="envoi"${R.rooms.length ? '' : ' disabled'}>${ic('partage')}Envoyer</button>`
    };
  },
  piece(L) {
    const p = pc(), r = Mes.resout(p), n = Mes.reste(p), ob = n.filter(q => !q[2]).length, al = [];
    if (r.faux) al.push('Avec ces cotes, le tour de la pièce ne se referme pas. Vérifiez les largeurs et les angles.'); else if (r.ecart > 3) al.push(`Les murs mesurés ne se referment pas à ${fr(r.ecart)} mm près. ${p.w.length === 4 ? p.diag ? '' : 'Une diagonale donnera l’équerrage exact.' : 'Vérifiez une largeur ou un angle.'}`); if (r.diagKo) al.push('La diagonale est impossible avec ces quatre murs. Reprenez-la.');
    return {
      t: p.n, act: `<button class="ib" data-a="undo" aria-label="Annuler"${H.length ? '' : ' disabled'}>${ic('undo')}</button><button class="ib" data-a="menuP" aria-label="Autres actions">${ic('points')}</button>`,
      h: `<div class="fig">${planSvg(p, L, Math.min(330, Math.max(220, L * .74)))}</div>${al.map(a => `<p class="al">${a}</p>`).join('')}
      <section><div class="ligne tit"><h2>Dimensions</h2>${etat(p)}</div>${M('h', 'Hauteur sous plafond', mmv(p.h))}${p.w.map((w, i) => M(`w:${w.id}:m0`, `Mur ${i + 1}${w.ouvert ? ', côté ouvert' : ''}`, mmv(Mes.larg(w)), { opt: r.st[i] === 'calc', vide: r.st[i] === 'calc' ? `${fr(r.L[i])} calculé` : 0 })).join('')}${p.w.length === 4 ? M('diag', 'Diagonale, coin 1 à coin 3', mmv(p.diag), { opt: 1, vide: 'Conseillée' }) : ''}${r.diag ? `<p class="aide">Angles calculés : ${r.a.map(a => fr(a, 1) + '°').join(', ')}. L’autre diagonale doit faire ${fr(r.d2)} mm.</p>` : ''}</section>
      <section><h2>Sur les murs</h2><div class="lst">${p.w.map((w, i) => `<button class="rw" data-a="mur" data-id="${esc(w.id)}"><i class="no">${i + 1}</i><span><b>Mur ${i + 1}</b><small>${esc([...w.el.map(Mes.nomEl), ...(w.pente ? ['sous pente'] : [])].join(', ') || 'Ajouter portes, fenêtres, prises…')}</small></span>${ic('suite')}</button>`).join('')}</div></section>
      <section><h2>Photos</h2>${galerie(p.ph)}<div class="ligne"><button class="b" data-a="cam">${ic('photo')}Prendre une photo</button><button class="b" data-a="gal">${ic('image')}Galerie</button></div></section><section><h2>Remarques</h2>${zone('p.note', 'Ce qu’il ne faut pas oublier', p.note, 'Matière des murs, sol pas de niveau, souhaits du client')}</section>`,
      b: `<button class="b" data-a="cam">${ic('photo')}Photo</button><button class="b pri" data-a="guide">${ic('cote')}${ob ? `Mesurer (${ob})` : n.length ? 'Vérifier' : 'Tout est pris'}</button>`
    };
  },
  mur(L) {
    const p = pc(), w = mur(), i = p.w.indexOf(w), r = Mes.resout(p), k = c => `w:${w.id}:${c}`, ec = Mes.ecartLarg(w), ph = p.ph.filter(f => f.w === w.id), der = i === p.w.length - 1, r2 = Mes.reste(p).filter(q => q[0].includes(w.id) && !q[2]).length;
    return {
      t: `Mur ${i + 1}, ${p.n}`, act: `<button class="ib" data-a="undo" aria-label="Annuler"${H.length ? '' : ' disabled'}>${ic('undo')}</button><button class="ib" data-a="menuM" aria-label="Autres actions">${ic('points')}</button>`,
      h: `<div class="fig">${elevSvg(p, i, L, 250)}</div><section><h2>Sur ce mur</h2>${w.el.length ? `<div class="lst">${w.el.map(e => { const m = Mes.champs(e).filter(c => e[c] == null).length; return `<button class="rw" data-a="el" data-id="${esc(e.id)}"><span><b>${esc(Mes.nomEl(e))}</b><small>${m ? pl(m, 'cote') + ' à prendre' : Mes.champs(e).map(c => `${Mes.CH[c]} ${mmv(e[c])}`).join(', ')}</small></span>${ic('suite')}</button>` }).join('')}</div>` : ''}<button class="b" data-a="addE">${ic('plus')}Porte, fenêtre, prise…</button></section>
      <section><h2>Largeur</h2><div class="g3">${['En bas', 'Au milieu', 'En haut'].map((n, j) => M(k('m' + j), n, mmv(w.m[j]), { opt: j || r.st[i] === 'calc', vide: j ? 'Facultatif' : r.st[i] === 'calc' ? `${fr(r.L[i])} calculé` : 0 })).join('')}</div>${ec ? `<p class="aide">${fr(ec)} mm d’écart entre les hauteurs. La plus petite, ${fr(Mes.larg(w))} mm, est gardée pour le plan.</p>` : '<p class="aide">Pour un meuble entre deux murs, mesurez aussi au milieu et en haut.</p>'}</section>
      <section><h2>Hauteur et angle</h2><div class="g3">${M(k('hg'), 'À gauche', mmv(w.hg), { opt: 1, vide: 'Facultatif' })}${M(k('hd'), 'À droite', mmv(w.hd), { opt: 1, vide: 'Facultatif' })}${der ? `<div class="m lu"><span>Angle suivant</span><b>${fr(r.a[i], 1)}°</b></div>` : M(k('a'), 'Angle suivant', fr(r.a[i], 1) + '°')}</div><label class="ck"><input type="checkbox" id="w.pente"${w.pente ? ' checked' : ''}>Mur bas sous une pente de toit</label>${w.pente ? `<div class="g2">${M(k('bas'), 'Hauteur du mur bas', mmv(w.bas))}${M(k('run'), 'Profondeur de la pente', mmv(w.run))}</div>` : ''}</section>
      <section><h2>Photos de ce mur</h2>${galerie(ph)}<div class="ligne"><button class="b" data-a="cam">${ic('photo')}Prendre une photo</button><button class="b" data-a="gal">${ic('image')}Galerie</button></div></section><section>${zone('w.note', 'Remarque sur ce mur', w.note, 'Placo, brique, faux aplomb')}</section>`,
      b: `<button class="b" data-a="addE">${ic('plus')}Ajouter</button><button class="b pri" data-a="guideM"${r2 ? '' : ' disabled'}>${ic('cote')}${r2 ? `Mesurer (${r2})` : 'Tout est pris'}</button>`
    };
  },
  el(L) {
    const p = pc(), w = mur(), e = elt(), i = p.w.indexOf(w), T = ELS[e.t], pt = T[1] === 'pt', sg = (id, v, l) => `<div class="seg" role="group">${l.map(([k, n]) => `<button data-a="opt" data-o="${id}" data-v="${k}" aria-pressed="${String(v) === k}">${n}</button>`).join('')}</div>`;
    return {
      t: Mes.nomEl(e), act: `<button class="ib" data-a="undo" aria-label="Annuler"${H.length ? '' : ' disabled'}>${ic('undo')}</button><button class="ib" data-a="supE" aria-label="Supprimer">${ic('suppr')}</button>`,
      h: `<div class="fig">${elevSvg(p, i, L, 250)}</div><section><p class="lab">Position prise depuis l’angle</p>${sg('ref', e.ref || 'g', [['g', 'Gauche'], ['d', 'Droit']])}<div class="g2">${Mes.champs(e).map(c => M(`e:${w.id}:${e.id}:${c}`, c === 'x' ? pt ? 'Jusqu’à l’axe' : 'Jusqu’au bord' : c === 'y' ? e.t === 'fenetre' ? 'Allège' : pt ? 'Axe au sol' : 'Hauteur au sol' : Mes.CH[c], mmv(e[c]))).join('')}</div>${/^porte/.test(e.t) ? `${e.t === 'porte' ? `<p class="lab">Charnières</p>${sg('inv', !!e.inv, [['false', 'À gauche'], ['true', 'À droite']])}` : ''}<p class="lab">Ouverture</p>${sg('ext', !!e.ext, [['false', 'Vers l’intérieur'], ['true', 'Vers l’extérieur']])}` : ''}${T[1] === 'op' ? '' : chp('e.n', 'Nom', e.n, `placeholder="${esc(T[0])}"`)}</section>`,
      b: `<button class="b" data-a="cam">${ic('photo')}Photo</button><button class="b pri" data-a="guideE">${ic('cote')}Mesurer</button>`
    };
  }
};
const accueil = () => { const p = { n: '', f: 'rect', h: 2500, diag: null, note: '', ph: [], w: FORMES.rect[2].map((g, i) => ({ id: 'x' + i, m: [[4120, 2865, null, null][i], null, null], a: 90, g, el: i === 1 ? [{ id: 'a', t: 'fenetre', x: 700, w: 1200, h: 1150, y: 950 }] : i === 3 ? [{ id: 'b', t: 'porte', x: 300, w: 830, h: 2040 }] : [] })) }; return planSvg(p, 300, 220) };
let jeton = 0;
async function rendu() {
  if (S.v !== 'home' && !R || ['piece', 'mur', 'el'].includes(S.v) && !pc() || ['mur', 'el'].includes(S.v) && !mur() || S.v === 'el' && !elt()) S = { v: R ? 'rel' : 'home' };
  const j = ++jeton, V = $('#v'), y = V.scrollTop, x = await VUES[S.v](Math.min(V.clientWidth, 720)); if (j !== jeton) return;
  $('#top').innerHTML = `${S.v === 'home' ? '' : `<button class="ib" data-a="retour" aria-label="Retour">${ic('retour')}</button>`}${x.atl || ''}<h1>${esc(x.t)}</h1>${x.act || ''}`; V.innerHTML = `<div class="in">${x.h}</div>`; $('#bas').innerHTML = x.b || ''; V.scrollTop = y; document.body.dataset.v = S.v;
  $$('img[data-i]', V).forEach(async i => { i.src = await Photos.url(i.dataset.i) });
}

// ---------- actions ----------
const PIECES = ['Cuisine', 'Séjour', 'Chambre', 'Salle de bain', 'Entrée', 'Bureau', 'Dressing', 'Combles'], icForme = { rect: 'M4 6h16v12H4z', L: 'M4 5h16v6h-8v8H4z', U: 'M4 5h16v14h-5v-8H9v8H4z', niche: 'M4 18V7h16v11', av: 'M3 8h6v8h6V8h6', re: 'M3 16h6V8h6v8h6', rent: 'M3 7h9v9h9', sort: 'M3 16h9V7h9' };
Object.assign(IC, Object.fromEntries(Object.entries(icForme).map(([k, v]) => ['f' + k, v])));
function choisirPhotos(cam) {
  const p = pc(), w = S.w || null, i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.setAttribute('capture', 'environment'); else i.multiple = true; i.hidden = true; document.body.append(i);
  i.onchange = async () => { const F = [...i.files]; i.remove(); let n = 0, der; toast('Enregistrement…', 30000); for (const f of F) try { const o = await Photos.ajouter(f, R.id); der = { id: uid(), i: o.id, w, cap: '', an: [] }; p.ph.push(der); n++ } catch (e) { console.error(e) } H = []; await sauve(); rendu(); toast(n === F.length ? n > 1 ? `${n} photos ajoutées.` : 'Photo ajoutée.' : 'Une photo n’a pas pu être enregistrée.', 2500); if (n === 1 && cam) ouvrePhoto(der.id) }; i.addEventListener('cancel', () => i.remove()); i.click();
}
function ouvrePhoto(id) { const f = pc()?.ph.find(f => f.id === id); if (f) Ecran.ouvre({ f, sauve }) }
const choix = (t, l, f) => dialog(t, `<div class="mn">${l.map(([k, i, n, s]) => `<button class="b" data-k="${esc(k)}">${ic(i)}<span>${esc(n)}${s ? `<small>${esc(s)}</small>` : ''}</span></button>`).join('')}</div>`, d => d.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { d.close(); f(b.dataset.k) } }));
// remet un fichier : dossier Téléchargements puis partage sur Android, téléchargement ailleurs
async function livrer([f]) {
  if (!window.Natif) return saveFile(f.n, f.b);
  { const id = uid(), a = new Uint8Array(await f.b.arrayBuffer()); for (let i = 0; i < a.length; i += 393216) Natif.part(id, bytesB64(a.subarray(i, i + 393216))); if (!Natif.end(id, f.n, f.b.type)) return toast('Enregistrement impossible. Vérifiez la place libre dans l’appareil.', 6000) } $('#toast').classList.remove('on');
  dialog('Fichier prêt', `<p>${esc(f.n)}</p><p class="aide">Rangé dans Téléchargements, dossier Equerre.${/-equerre/.test(f.n) ? ' Touchez Envoyer, puis choisissez Équerre, ou votre tablette avec Quick Share.' : ''}</p><footer><button class="b" data-close>Fermer</button><button class="b pri" id="env">${ic('partage')}Envoyer</button></footer>`, d => { $('#env', d).onclick = () => { d.close(); Natif.envoyer() } });
}
async function versEquerre(l) { toast('Préparation…', 60000); const t = await (await Sortie.equerre(R, l)).text(); $('#toast').classList.remove('on'); await Lien.A.ouvrir('equerre'); await Lien.A.appel('equerre', 'recevoir', t, R.ch || '') }
function envoi() {
  const n = R.rooms.reduce((s, p) => s + manque(p), 0), plus = R.rooms.length > 1;
  dialog('Envoyer le relevé', `${n ? `<p class="al">Il reste ${pl(n, 'cote')} à prendre. Dans Équerre, les murs non mesurés auront une taille estimée, signalée dans le rapport.</p>` : ''}${plus ? `<label class="f">Pièces<select id="evp"><option value="">Toutes les pièces</option>${R.rooms.map(p => `<option value="${esc(p.id)}"${S.p === p.id ? ' selected' : ''}>${esc(p.n)}</option>`).join('')}</select></label>` : ''}<div class="mn"><button class="b" data-k="eq">${ic('meuble')}<span>Vers Équerre<small>${Lien.A ? 'La pièce s’ouvre dans Équerre, prête à meubler' : 'Pièce, ouvertures, prises, photos et remarques'}</small></span></button><button class="b" data-k="pdf">${ic('dossier')}<span>Fiche PDF<small>Plan coté, murs, photos, à imprimer ou à partager</small></span></button></div>`, d => d.addEventListener('click', async e => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; const v = $('#evp', d)?.value, l = R.rooms.filter(p => !v || p.id === v), nom = slug([R.client || R.name, l.length === 1 ? l[0].n : ''].join(' ')); d.close(); toast('Préparation…', 60000);
    try { if (k === 'pdf') await livrer([{ n: nom + '-releve.pdf', b: await Sortie.pdf(R, l) }]); else if (Lien.A) await versEquerre(l); else await livrer([{ n: nom + '-equerre.json', b: await Sortie.equerre(R, l) }]); } catch (e) { console.error(e); toast('La préparation a échoué. Vos cotes restent enregistrées.', 6000) }
  }));
}
const A = {
  retour, ouvre: async d => { R = await Base.lire(d.id); H = []; va({ v: 'rel' }) }, piece: d => va({ v: 'piece', p: d.id }), mur: d => { if (Pave.ouvert) return; va({ v: 'mur', p: S.p, w: d.id }) }, el: d => { if (Pave.ouvert) return; va({ v: 'el', p: S.p, w: S.w, e: d.id }) }, mes: d => { guide = null; saisir(d.k) }, envoi, photo: d => ouvrePhoto(d.id), cam: () => choisirPhotos(true), gal: () => choisirPhotos(false),
  versCh: async () => { await sauve(); Lien.A.ouvrir('suivi', { ch: R.ch }) },
  choixCh: async () => {
    let L; try { L = JSON.parse(await Lien.A.appel('suivi', 'chantiers')) } catch (e) { console.error(e); return toast('Les chantiers n’ont pas pu être lus.') }
    choix('Ranger dans un chantier', [['+', 'plus', 'Nouveau chantier', R.client || R.name], ...L.map(c => [c.id, 'piece', c.n, c.client]), ...(R.ch ? [['-', 'x', 'Retirer du chantier']] : [])], async k => { const ch = k === '+' ? await Lien.A.appel('suivi', 'nouveau', { n: R.client ? '' : R.name, client: R.client, ad: R.adr, tel: R.tel }) : k === '-' ? '' : k, c = L.find(c => c.id === ch); modif(() => { if (ch) R.ch = ch; else delete R.ch; if (c && !R.client) R.client = c.client; if (c && !R.adr) R.adr = c.ad; if (c && !R.tel) R.tel = c.tel }); toast(ch ? 'Relevé rangé dans le chantier.' : 'Relevé retiré du chantier.') });
  },
  neuf: async (o = {}) => { const d = isoJ(); R = { v: 1, id: uid(), name: 'Relevé du ' + Sortie.dateFr(d), client: o.client || '', tel: o.tel || '', adr: o.ad || '', acces: '', date: d, updated: Date.now(), rooms: [], ...(o.ch ? { ch: o.ch } : {}) }; H = []; await sauve(); va({ v: 'rel' }) },
  undo: () => { if (!H.length) return; const { vv, updated, ch } = R; R = Object.assign(JSON.parse(H.pop()), { vv, updated }); if (ch) R.ch = ch; sauve(); rendu() }, guide: () => enchaine(), guideM: () => enchaine(k => k.includes(S.w)), guideE: () => { const l = Mes.champs(elt()).map(c => `e:${S.w}:${S.e}:${c}`); let i = 0; guide = true; const n = () => { if (!guide) return; if (i >= l.length) { guide = null; hl = null; return rendu() } saisir(l[i++], n) }; n() },
  opt: d => modif(() => { const e = elt(); if (d.o === 'ref') { const L = Mes.resout(pc()).L[pc().w.indexOf(mur())]; if (e.x != null && (e.ref || 'g') !== d.v) e.x = ELS[e.t][1] === 'pt' ? r1(L - e.x) : r1(L - e.x - Mes.def(e, 'w')); e.ref = d.v } else e[d.o] = d.v === 'true' }),
  supE: () => { modif(() => { const w = mur(); w.el = w.el.filter(e => e.id !== S.e); S = { v: 'mur', p: S.p, w: S.w } }); toast('Supprimé. La flèche en haut permet d’annuler.') },
  addE: () => dialog('Ajouter sur ce mur', [['op', 'Ouvertures'], ['pt', 'Réseaux'], ['vol', 'En relief']].map(([k, n]) => `<p class="lab">${n}</p><div class="chx">${Object.entries(ELS).filter(q => q[1][1] === k).map(([i, q]) => `<button class="b" data-k="${i}">${esc(q[0])}</button>`).join('')}</div>`).join(''), d => d.addEventListener('click', e => { const t = e.target.closest('[data-k]')?.dataset.k; if (!t) return; d.close(); const n = { id: uid(), t, x: null, w: null, h: null, y: ELS[t][1] === 'op' && t !== 'fenetre' ? 0 : t === 'coffrage' || t === 'tuyau' || t === 'plinthe' ? 0 : null, d: null, ref: 'g' }; if (t === 'plinthe') n.x = 0; memo(); mur().el.push(n); sauve(); va({ v: 'el', p: S.p, w: S.w, e: n.id }); enchaine(k => k.includes(n.id)) })),
  addP: () => {
    let f = 'rect'; dialog('Nouvelle pièce', `<form><label class="f">Nom<input id="pn" autocomplete="off" autocapitalize="sentences" placeholder="Cuisine"></label><div class="chx">${PIECES.map(n => `<button type="button" class="b" data-n="${n}">${n}</button>`).join('')}</div><p class="lab">Forme</p><div class="frm">${Object.entries(FORMES).map(([k, F]) => `<button type="button" data-f="${k}" aria-pressed="${k === f}">${ic('f' + k)}<span>${F[0]}</span></button>`).join('')}</div><p class="aide">Décrochés, pans coupés et angles se règlent ensuite, mur par mur.</p><footer><button class="b pri">Commencer</button></footer></form>`, d => {
      d.addEventListener('click', e => { const t = e.target.closest('[data-n],[data-f]'); if (!t) return; if (t.dataset.n) $('#pn', d).value = t.dataset.n; else { f = t.dataset.f; $$('[data-f]', d).forEach(b => b.setAttribute('aria-pressed', b === t)) } }); $('form', d).onsubmit = e => { e.preventDefault(); const p = Mes.piece0($('#pn', d).value.trim() || 'Pièce ' + (R.rooms.length + 1), f); d.close(); memo(); R.rooms.push(p); sauve(); va({ v: 'piece', p: p.id }); enchaine() };
    });
  },
  menuH: () => choix('Autres actions', [['imp', 'dl', 'Reprendre une sauvegarde', 'Un relevé enregistré depuis un autre appareil']], () => $('#fimp').click()),
  menuR: () => choix(R.client || R.name, [['sav', 'dl', 'Sauvegarder ce relevé', 'Un fichier à garder ou à ouvrir sur un autre appareil'], ['sup', 'suppr', 'Supprimer ce relevé']], async k => {
    if (k === 'sav') { toast('Préparation…', 60000); try { await livrer([{ n: slug(R.client || R.name) + '-sauvegarde.json', b: await Sortie.sauvegarde(R) }]) } catch (e) { console.error(e); toast('La sauvegarde a échoué.') } }
    else confirmBox('Supprimer ce relevé ?', `Les cotes, photos et remarques seront effacées ${Lien.A ? 'de tous vos appareils' : 'de cet appareil'}. Cette action est définitive.`, 'Supprimer', async () => { const r = R; R = null; H = []; clearTimeout(sauveT); sauveT = 0; await Nuage.effacer(r); Nuage.supprime(r.id); va({ v: 'home' }) });
  }),
  menuP: () => choix(pc().n, [['env', 'partage', 'Envoyer cette pièce'], ['ren', 'texte', 'Renommer'], ['sup', 'suppr', 'Supprimer la pièce']], k => {
    const p = pc(); if (k === 'env') return envoi(); if (k === 'ren') return ask('Renommer', 'Nom de la pièce', p.n, v => modif(() => { pc().n = v.trim() || p.n })); confirmBox('Supprimer cette pièce ?', `« ${p.n} », ses cotes et ses photos seront effacées. Cette action est définitive.`, 'Supprimer', async () => { R.rooms = R.rooms.filter(q => q !== p); H = []; await sauve(); for (const f of p.ph) await Photos.jeter(f.i); va({ v: 'rel' }) });
  }),
  menuM: () => { const p = pc(), w = mur(), i = p.w.indexOf(w); choix(`Forme du mur ${i + 1}`, [['av', 'fav', 'Avancée', 'Conduit, pilier, coffrage au milieu du mur'], ['re', 'fre', 'Renfoncement', 'Le mur recule puis revient'], ['rent', 'frent', 'Décroché vers l’intérieur', 'La pièce se rétrécit après ce mur'], ['sort', 'fsort', 'Décroché vers l’extérieur', 'La pièce s’élargit après ce mur'], ['pan', 'ligne', 'Pan coupé après ce mur'], ...(p.w.length > 3 ? [['sup', 'suppr', 'Retirer ce mur']] : [])], k => { modif(() => { if (k === 'sup') { Mes.retire(p, i); S = { v: 'piece', p: p.id } } else { k === 'pan' ? Mes.pan(p, i) : k === 'av' || k === 're' ? Mes.saillie(p, i, k === 'av') : Mes.decroche(p, i, k === 'rent'); S = { v: 'piece', p: p.id } } }); toast('Forme modifiée. Les murs en rouge restent à mesurer.') }) },
  appel: () => Natif.ouvrir('tel:' + R.tel.replace(/[^\d+]/g, '')), carte: () => Natif.ouvrir('geo:0,0?q=' + encodeURIComponent(R.adr))
};
document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && !t.disabled) A[t.dataset.a]?.(t.dataset) });
document.addEventListener('input', e => {
  const [a, b] = e.target.id.split('.'), o = { r: R, p: pc(), w: mur(), e: elt() }[a]; if (!b || !o) return; if (b === 'pente') return modif(() => { mur().pente = e.target.checked }); o[b] = e.target.value; if (a === 'r' && b === 'client') $('#top h1').textContent = R.client || R.name; bientot();
});
$('#phx').onclick = () => { Ecran.ferme(); rendu() };
$('#phm').onclick = () => { const f = pc().ph.find(f => $('#pho').dataset.f ? f.id === $('#pho').dataset.f : 0); if (!f) return; choix('Cette photo', [['cap', 'texte', 'Légende', f.cap || 'Aucune'], ['mur', 'mur', 'Ranger avec un mur'], ['sup', 'suppr', 'Supprimer la photo']], k => {
  if (k === 'cap') return ask('Légende', 'Ce que montre la photo', f.cap, v => { f.cap = v.trim(); $('#pht').textContent = f.cap || 'Photo'; sauve() });
  if (k === 'mur') return choix('Ranger avec', [['', 'photo', 'Toute la pièce'], ...pc().w.map((w, i) => [w.id, 'mur', 'Mur ' + (i + 1)])], v => { f.w = v || null; sauve(); toast('Photo rangée.') });
  confirmBox('Supprimer cette photo ?', 'La photo et ses annotations seront effacées. Cette action est définitive.', 'Supprimer', async () => { const p = pc(); p.ph = p.ph.filter(q => q !== f); H = []; Ecran.ferme(); await sauve(); await Photos.jeter(f.i); rendu() });
}) };
IC.mur = 'M3 5l18-2v18L3 19z';
{ const ov = Ecran.ouvre; Ecran.ouvre = x => { $('#pho').dataset.f = x.f.id; return ov(x) } }
$('#fimp').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await Sortie.restaure(await f.text()); rendu(); toast('Relevé repris.') } catch (x) { console.error(x); toast('Ce fichier n’est pas une sauvegarde de relevé.') } };
addEventListener('visibilitychange', () => { if (document.hidden && sauveT) sauve() }); addEventListener('pagehide', () => { if (sauveT) sauve() });
new ResizeObserver(() => { if (Pave.ouvert || document.activeElement?.matches('input,textarea') || $('#v').clientWidth === rendu.w) return; rendu.w = $('#v').clientWidth; rendu() }).observe($('#v'));
// ---------- lien avec les autres applis ----------
const Atl = window.Atl = (() => {
  let ok; const pret = new Promise(r => ok = r), ouvert = id => R?.id === id && (sauveT || Pave.ouvert || Ecran.ouvert || $('dialog[open]') || document.activeElement?.matches('input,textarea')), libre = async () => { if (sauveT) await sauve() };
  const fiche = r => ({ id: r.id, n: r.client || r.name, t: r.updated, s: `${pl(r.rooms.length, 'pièce')}, ${r.rooms.reduce((s, p) => s + manque(p), 0) ? pl(r.rooms.reduce((s, p) => s + manque(p), 0), 'cote') + ' à prendre' : 'cotes prises'}` });
  Nuage.pris = ouvert; Nuage.remplace = (id, r) => { if (R?.id === id) { R = r; H = []; if (!r) S = { v: 'home' }; rendu() } else if (S.v === 'home') rendu() };
  return {
    pret, depart() { ok(); if (Lien.claude?.use) (async () => { const use = n => Lien.claude.use(n).catch(() => null), [db, u, a] = await Promise.all([use('db'), use('user'), Promise.race([use('assets'), new Promise(r => setTimeout(r, 8000, null))])]); if (Lien.A && db && u) { Nuage.change(() => Nuage.etat === 'ok' && Lien.A.signale()); await Nuage.relie(db, await u.id(), a) } })().catch(console.error) },
    async aller(c) { if (!c) return; await libre(); if (c.neuf) return A.neuf(c.neuf); if (c.id) { const r = await Base.lire(c.id); if (!r) return toast('Ce relevé est introuvable.'); R = r; H = []; va({ v: 'rel' }) } },
    async pour(ch) { await libre(); return (await Base.tous()).filter(r => r.ch === ch).map(fiche) }, async libres() { await libre(); return (await Base.tous()).filter(r => !r.ch).map(fiche) },
    async lier(id, ch) { await libre(); const r = await Base.lire(id); if (!r) throw new Error('absent'); if (ch) r.ch = ch; else delete r.ch; Vers.marque(r); await Base.ecrire(r); if (R?.id === id) { R = r; H = [] } rendu(); Nuage.bientot() },
    async envoyer() { if (!R?.rooms.length) return toast('Ce relevé n’a encore aucune pièce.', 5000); await sauve(); await versEquerre(R.rooms) },
    async fichier(txt) { const r = await Sortie.restaure(txt); Nuage.bientot(); R = r; H = []; va({ v: 'rel' }); toast('Relevé repris.') },
    async index() { await libre(); const o = {}; for (const r of await Base.tous()) o[r.id] = r.updated + ' ' + JSON.stringify(Object.entries(r.vv || {}).sort()); for (const [i, u] of Object.entries(Nuage.supprimes())) o['x' + i] = u; return o },
    async sortir() { await libre(); const L = []; for (const r of await Base.tous()) L.push({ ...JSON.parse(await (await Sortie.sauvegarde(r)).text()), id: r.id }); L.push({ sup: Nuage.supprimes() }); return L },
    // si les deux ont changé, le plus récent garde sa place et l'autre version devient une copie
    async entrer(L) {
      await libre(); const c = { neuf: 0, maj: 0, copie: 0 }; const X = Nuage.unir(L.find(x => x.sup)?.sup);
      for (const j of L) {
        if (!j.releve || typeof j.r?.id !== 'string' || !/^[\w-]{3,60}$/.test(j.r.id) || !Array.isArray(j.r.rooms) || X[j.r.id] >= j.r.updated) continue; const n = j.r, r = await Base.lire(n.id); if (!r) { await images(n, j.im); await Base.ecrire(n); c.neuf++; continue }
        const v = Vers.cmp(n, r); if (v === 'egal' || v === 'moins' || ouvert(n.id)) continue; await images(n, j.im); if (v === 'plus') { await Base.ecrire(n); c.maj++ } else { const g = n.updated > r.updated ? n : r; await copie(g === n ? r : n, c); g.vv = Vers.max(n, r); await Base.ecrire(g) } Nuage.remplace(n.id, await Base.lire(n.id));
      }
      for (const r of await Base.tous()) if (X[r.id] >= r.updated && !ouvert(r.id)) { await Nuage.effacer(r); Nuage.remplace(r.id, null) }
      Nuage.bientot(); return c;
    }
  };
  async function images(r, im) { for (const p of r.rooms) { p.w.forEach(w => { w.el = (w.el || []).filter(e => ELS[e.t]) }); for (const f of p.ph) { const g = im?.[f.i]; if (g && !(await Photos.lire(f.i))) await Base.garder({ id: f.i, r: r.id, blob: new Blob([b64bytes(g.b)], { type: 'image/jpeg' }), w: +g.w, h: +g.h, ...(g.f ? { f: +g.f } : {}) }) } } }
  async function copie(r, c) { const id = (r.id + '-' + r.updated.toString(36)).slice(-60); if (await Base.lire(id)) return; const q = await Nuage.double(r); await Base.oublier(q.id); q.id = id; q.name = r.name + ' (autre appareil)'; q.client = r.client ? r.client + ' (autre appareil)' : ''; await Base.ecrire(q); c.copie++ }
})();
(async () => {
  $('#phx').innerHTML = ic('retour'); $('#phm').innerHTML = ic('points'); Pave.init(); Ecran.init(); Lien.claude?.use?.('downloads').then(x => { CAP.downloads = x }).catch(() => { });
  await Base.pret; if (!Base.durable) toast('Cet appareil refuse l’enregistrement : les relevés seront perdus à la fermeture.', 12000); navigator.storage?.persist?.().catch(() => { });
  Atl.depart();
  const i = prefs.ici; if (i?.r && i.v !== 'home') { R = await Base.lire(i.r) || null; if (R) S = { v: i.v, p: i.p, w: i.w, e: i.e } } rendu.w = $('#v').clientWidth; rendu();
})();
