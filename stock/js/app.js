{
const E = { tab: 'stock', seg: 'pan', q: '', mat: '', bl: '', bw: '', prj: null };          // état de l'écran
IC.loupe = 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5'; IC.panier = 'M3 5h3l2 11h10l2-8H7M9 20h.1M17 20h.1'; IC.scie = 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 10.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3zM12 2v3M12 19v3M2 12h3M19 12h3'; IC.boite = 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9';
const pl = (n, s, p = s + 's') => `${fr(n, 2)} ${n > 1 ? p : s}`, eur = v => (Number.isInteger(v) ? fr(v) : v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/[\u202f\u00a0]/g, ' ')) + ' €', un = (q, u) => `${fr(q, 2)} ${u === 'paire' && q > 1 ? 'paires' : u === 'boîte' && q > 1 ? 'boîtes' : u}`;
const vue = $('#vue'); let C = calculer();
const go = (t, o = {}) => { Object.assign(E, { tab: t }, o); history.replaceState(null, '', '#' + t); barre(); dessiner(); vue.scrollTop = 0 };
const numChute = () => Math.max(0, ...Db.tout('chu').map(c => c.no || 0)) + 1;

// ---------- ossature ----------
function cadre() {
  const n = C.achats.length; $('#nav').innerHTML = [['stock', 'Stock', 'boite'], ['projets', 'Projets', 'scie'], ['achats', 'Achats', 'panier']].map(([k, t, i]) => `<button data-tab="${k}" aria-current="${E.tab === k}">${ic(i)}${t}${k === 'achats' && n ? `<i>${n}</i>` : ''}</button>`).join('');
  $('#etat').textContent = { ok: 'Enregistré', envoi: 'Enregistrement…', attente: 'En attente de réseau', plein: 'Espace plein', local: 'Sur cet appareil' }[Db.etat]; const a = Db.annulable, b = $('#annuler'); b.disabled = !a; b.title = a ? 'Annuler : ' + a : 'Rien à annuler';
}
function barre() {
  const b = $('#barre'), T = { pan: ['Panneaux', 'Ajouter un panneau'], chu: ['Chutes', 'Ajouter une chute'], qui: ['Quincaillerie', 'Ajouter un article'] };
  if (E.tab === 'stock') {
    const ms = [...new Set([...Db.tout('pan'), ...Db.tout('chu')].map(x => x.m))].sort((a, b) => mat(a).n.localeCompare(mat(b).n)); if (!ms.includes(E.mat)) E.mat = '';
    b.innerHTML = `<div class="seg" role="group" aria-label="Type de stock">${Object.entries(T).map(([k, t]) => `<button data-seg="${k}" aria-pressed="${E.seg === k}">${t[0]}</button>`).join('')}</div>${E.seg === 'chu' ? `<div class="besoin"><span>Il me faut</span><input class="in" id="bl" inputmode="decimal" placeholder="longueur" aria-label="Longueur cherchée en mm" value="${esc(E.bl)}"><span>×</span><input class="in" id="bw" inputmode="decimal" placeholder="largeur" aria-label="Largeur cherchée en mm" value="${esc(E.bw)}"></div>` : ''}${E.seg === 'qui' ? `<label class="cherche">${ic('loupe')}<input class="in" id="rq" type="search" placeholder="Chercher" aria-label="Chercher un article" value="${esc(E.q)}"></label>` : ms.length > 1 ? `<select class="in" id="fm" aria-label="Matière"><option value="">Toutes les matières</option>${ms.map(m => `<option value="${esc(m)}"${m === E.mat ? ' selected' : ''}>${esc(mat(m).n)}</option>`).join('')}</select>` : ''}<span class="grow"></span><button class="b pri" data-a="nouv">${ic('plus')}${T[E.seg][1]}</button>`;
  } else if (E.tab === 'projets') b.innerHTML = `<h1>Projets</h1><span class="grow"></span><button class="b" data-a="main">Saisir à la main</button><button class="b pri" data-a="ouvrir">${ic('dossier')}Ouvrir un meuble</button>`;
  else b.innerHTML = `<h1>Liste de courses</h1><span class="grow"></span><button class="b" data-a="partager">${ic('partage')}Partager</button><button class="b pri" data-a="man">${ic('plus')}Ajouter</button>`;
}
function dessiner() {
  cadre(); $('#pied').hidden = true;
  if (E.tab === 'stock') vue.innerHTML = { pan: panneaux, chu: chutes, qui: quinc }[E.seg](); else if (E.tab === 'projets') projets(); else achats();
}
const rafraichir = () => { C = calculer(); const f = document.activeElement?.id, y = vue.scrollTop; if (E.tab === 'stock' && !['bl', 'bw', 'rq'].includes(f)) barre(); dessiner(); vue.scrollTop = y };

// ---------- stock ----------
const vide = (t, p, b) => `<div class="vide"><h2>${t}</h2><p>${p}</p>${b}</div>`;
function planche(o, max, no) {                                                    // panneau ou chute à l'échelle, empilé selon la quantité
  const k = 190 / max, w = Math.max(16, o.L * k), h = Math.max(10, o.l * k), c = mat(o.m).c, som = lum(c) < .45, n = Math.min(4, Math.max(1, o.q)), g = mat(o.m).g; let s = '';
  for (let i = n - 1; i >= 0; i--) s += `<rect x="${1 + i * 4}" y="${1 + (n - 1 - i) * 4}" width="${r1(w)}" height="${r1(h)}" fill="${esc(shade(c, i ? .82 - i * .05 : 1))}" stroke="#17212b" stroke-opacity=".45"/>`;
  const y0 = 1 + (n - 1) * 4; if (g) for (let i = 1; i < h / 7; i++) s += `<path d="M2 ${r1(y0 + i * 7)}q${r1(w / 4)} ${i % 3 - 1} ${r1(w / 2)} 0t${r1(w / 2 - 2)} 0" fill="none" stroke="${esc(shade(c, .84))}" stroke-width=".8"/>`;
  if (no) { const z = clamp(Math.min(h * .62, w * .3), 9, 30); s += `<text x="${r1(1 + w / 2)}" y="${r1(y0 + h / 2 + z * .35)}" font-size="${r1(z)}" text-anchor="middle" fill="${som ? '#fff' : '#17212b'}">${esc(no)}</text>` }
  return `<svg viewBox="0 0 208 ${r1(h + (n - 1) * 4 + 2)}" class="pl${o.q ? '' : ' zero'}" aria-hidden="true">${s}</svg>`;
}
const pas = (id, q) => `<div class="pas"><button data-pas="-1" data-id="${esc(id)}" aria-label="Retirer un">${ic('moins')}</button><button class="q" data-qte="${esc(id)}" aria-label="Quantité ${esc(q)}, modifier">${fr(q, 2)}</button><button data-pas="1" data-id="${esc(id)}" aria-label="Ajouter un">${ic('plus')}</button></div>`;
function panneaux() {
  const T = Db.tout('pan'), L = T.filter(x => !E.mat || x.m === E.mat), max = Math.max(1, ...T.map(x => x.L), ...T.map(x => x.l * 1.2));
  if (!T.length) return vide('Aucun panneau en stock', 'Ajoute les panneaux que tu as à l’atelier, ou ouvre un meuble dessiné dans Équerre pour savoir lesquels acheter.', `<button class="b pri" data-a="nouv">Ajouter un panneau</button><button class="b" data-a="ouvrir">Ouvrir un meuble</button>`);
  return `<div class="cartes">${L.sort((a, b) => mat(a.m).n.localeCompare(mat(b.m).n) || a.e - b.e || b.L - a.L).map(x => `<article class="${x.min > 0 && x.q < x.min ? 'bas' : ''}"><button class="ouvre" data-ed="${esc(x.id)}" aria-label="Modifier ${esc(nomDe(x))}">${planche(x, max)}<b>${esc(mat(x.m).n)}</b><span>${fr(x.e, 1)} mm, ${fr(x.L)} × ${fr(x.l)}</span>${x.lieu ? `<span>${esc(x.lieu)}</span>` : ''}${x.min > 0 && x.q < x.min ? `<em>Sous le minimum de ${fr(x.min)}</em>` : ''}</button>${pas(x.id, x.q)}</article>`).join('')}</div>`;
}
function chutes() {
  const T = Db.tout('chu'), a = num(E.bl, 0), b = num(E.bw, 0), max = Math.max(1, ...T.map(x => x.L), ...T.map(x => x.l * 1.2));
  if (!T.length) return vide('Aucune chute rangée', 'Chaque chute reçoit un numéro à écrire dessus. Quand tu débites un projet, les chutes utiles sont proposées ici toutes seules.', `<button class="b pri" data-a="nouv">Ajouter une chute</button>`);
  const va = x => (!a && !b) || (x.L >= a && x.l >= b) || (!mat(x.m).g && x.l >= a && x.L >= b), L = T.filter(x => (!E.mat || x.m === E.mat) && va(x)).sort((a, b) => a.L * a.l - b.L * b.l); if (!L.length) return vide('Aucune chute assez grande', 'Pour les bois avec un fil, la longueur cherchée suit le sens du fil.', '');
  const carte = x => `<article><button class="ouvre" data-ed="${esc(x.id)}" aria-label="Modifier la chute ${esc(x.no)}">${planche(x, max, 'n° ' + x.no)}<b>${fr(x.L)} × ${fr(x.l)}</b><span>${esc(mat(x.m).n)}, ${fr(x.e, 1)} mm${x.q > 1 ? `, ${fr(x.q)} pièces` : ''}</span>${x.lieu ? `<span>${esc(x.lieu)}</span>` : ''}</button><button class="b sortir" data-sortir="${esc(x.id)}">Utilisée</button></article>`;
  if (a || b) return `<h2>${pl(L.length, 'chute')} assez ${L.length > 1 ? 'grandes' : 'grande'}, la plus juste d’abord</h2><div class="cartes">${L.map(carte).join('')}</div>`;
  return `<div class="cartes">${L.sort((a, b) => mat(a.m).n.localeCompare(mat(b.m).n) || a.e - b.e || b.L * b.l - a.L * a.l).map(carte).join('')}</div>`;
}
function quinc() {
  const T = Db.tout('qui'), k = normal(E.q), L = T.filter(x => !k || normal([x.n, x.ref, x.four, x.lieu, ...(x.al || [])].join(' ')).includes(k)).sort((a, b) => a.n.localeCompare(b.n, 'fr', { numeric: true }));
  if (!T.length) return vide('Aucun article de quincaillerie', 'Charnières, coulisses, vis, tourillons, chants : ajoute ce que tu gardes d’avance, avec un minimum si tu veux être prévenu.', `<button class="b pri" data-a="nouv">Ajouter un article</button>`);
  if (!L.length) return vide('Aucun article trouvé', 'Essaie un autre mot, une référence ou un fournisseur.', '');
  return `<div class="lignes">${L.map(x => { const r = C.reste.get(x.id) ?? x.q, pris = Math.round((x.q - r) * 100) / 100, bas = x.min > 0 && r < x.min; return `<div class="ligne${bas ? ' bas' : ''}"><button class="ouvre" data-ed="${esc(x.id)}"><b>${esc(x.n)}</b><span>${[x.lieu, x.four, x.ref].filter(Boolean).map(esc).join(', ') || esc(un(x.q, x.un))}</span></button><p>${pris ? `${fr(pris, 2)} pour les projets, reste ${fr(r, 2)}` : ''}${bas ? `<em>Minimum ${fr(x.min, 2)}</em>` : ''}</p>${pas(x.id, x.q)}<small>${esc(x.un)}</small></div>` }).join('')}</div>`;
}

// ---------- formulaires ----------
// champ : [clé, libellé, type, options]  types : t texte, n nombre, s liste, c case, m matière, l texte avec suggestions
function formulaire(titre, champs, v, valider, { suppr, plus = '', ok = 'Enregistrer' } = {}) {
  const html = champs.map(([k, l, t, o]) => {
    if (t === 'm') return `<label class="f w">${l}<select id="f-${k}">${[...Object.entries(MATS).map(([i, m]) => [i, m.n]), ...Db.tout('mat').map(m => [m.id, m.n]), ['+', 'Autre matière…']].map(([i, n]) => `<option value="${esc(i)}"${i === v[k] ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><div class="w autre" hidden><label class="f">Nom de la matière<input id="f-mn"></label><label class="c"><input type="checkbox" id="f-mg">Le bois a un fil</label></div>`;
    if (t === 's') return `<label class="f">${l}<select id="f-${k}">${o.map(([i, n]) => `<option value="${esc(i)}"${String(i) === String(v[k]) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    if (t === 'c') return `<label class="c w"><input type="checkbox" id="f-${k}"${v[k] ? ' checked' : ''}>${l}</label>`;
    return `<label class="f${t === 'l' || t === 'T' ? ' w' : ''}">${l}<input id="f-${k}" ${t === 'n' ? 'inputmode="decimal"' : ''} ${o ? `list="dl-${k}"` : ''} value="${esc(t === 'n' && v[k] ? String(v[k]).replace('.', ',') : v[k] ?? '')}" autocomplete="off">${o ? `<datalist id="dl-${k}">${o.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}</label>`;
  }).join('');
  dialog(titre, `<form novalidate><div class="champs">${html}</div>${plus}<p class="err" role="alert" hidden></p><footer>${suppr ? '<button type="button" class="b dan" data-suppr>Supprimer</button><span class="grow"></span>' : ''}<button class="b pri">${ok}</button></footer></form>`, d => {
    const sm = $('#f-m', d), au = $('.autre', d); if (sm) sm.onchange = () => { au.hidden = sm.value !== '+'; if (!au.hidden) $('#f-mn', d).focus() };
    if (suppr) $('[data-suppr]', d).onclick = () => { d.close(); suppr() };
    $('form', d).onsubmit = e => {
      e.preventDefault(); const r = {}, L = []; for (const [k, , t] of champs) { const i = $('#f-' + k, d); r[k] = t === 'n' ? Math.max(0, num(i.value, 0)) : t === 'c' ? i.checked : i.value.trim() }
      if (sm && r.m === '+') { const n = $('#f-mn', d).value.trim(); if (!n) return faute(d, 'Donne un nom à la matière.'); const x = Db.tout('mat').find(m => normal(m.n) === normal(n)); if (x) r.m = x.id; else { r.m = uid(); L.push([r.m, { k: 'mat', n, c: '#c8b08a', g: $('#f-mg', d).checked ? 1 : 0 }]) } }
      const m = valider(r, L); if (m) return faute(d, m); d.close();
    };
  });
}
const faute = (d, m) => { const e = $('.err', d); e.textContent = m; e.hidden = false };
const dans = k => [...new Set([...Db.tout('pan'), ...Db.tout('qui'), ...Db.tout('chu'), ...Db.tout('man')].map(x => x[k]).filter(Boolean))].sort();
const COURANT = ['Charnières invisibles', ...[300, 350, 400, 450, 500, 550].map(l => `Coulisses à sortie totale, ${l} mm`), 'Taquets d’étagère', 'Poignées ou boutons', 'Compas ou vérins d’abattant', 'Pieds', 'Tourillons bois 8 × 30 mm', 'Vis de panneau 7 × 50 mm', 'Lamellos n° 20', 'Excentriques avec goujon'];
const UN = [['pce', 'pièce'], ['paire', 'paire'], ['m', 'mètre'], ['jeu', 'jeu'], ['kg', 'kg'], ['L', 'litre']];
function edPan(v, suite) {
  const o = reglages(), x = v.id && Db.get(v.id); formulaire(x ? 'Panneau' : 'Nouveau panneau', [['m', 'Matière', 'm'], ['e', 'Épaisseur (mm)', 'n'], ['q', 'Quantité', 'n'], ['L', 'Longueur, sens du fil (mm)', 'n'], ['l', 'Largeur (mm)', 'n'], ['prix', 'Prix HT du panneau (€)', 'n'], ['min', 'Minimum à garder', 'n'], ['four', 'Fournisseur', 't', dans('four')], ['ref', 'Référence', 't'], ['lieu', 'Emplacement', 'l', dans('lieu')]], { m: 'blanc', e: 19, q: 1, L: o.pl, l: o.pw, ...v }, (r, L) => {
    if (!(r.e > 0 && r.L > 0 && r.l > 0)) return 'Indique l’épaisseur, la longueur et la largeur.'; const id = v.id || uid(), nm = L[0]?.[1].n || mat(r.m).n; Db.faire(`${x ? 'Panneau modifié' : 'Panneau ajouté'} : ${nm} ${fr(r.e, 1)} mm`, [...L, [id, { ...(x || {}), k: 'pan', ...r }]]); suite?.();
  }, x && { suppr: () => { Db.faire(`Panneau supprimé : ${mat(x.m).n} ${fr(x.e, 1)} mm`, [[x.id, null]]); toast('Panneau supprimé. La flèche du haut l’annule.') } });
}
function edChu(v = {}) {
  const x = v.id && Db.get(v.id), no = x ? x.no : numChute(); formulaire(`Chute n° ${no}`, [['m', 'Matière', 'm'], ['L', 'Longueur, sens du fil (mm)', 'n'], ['l', 'Largeur (mm)', 'n'], ['e', 'Épaisseur (mm)', 'n'], ['q', 'Quantité', 'n'], ['lieu', 'Emplacement', 'l', dans('lieu')]], { m: 'blanc', e: 19, q: 1, L: '', l: '', ...v }, (r, L) => {
    if (!(r.e > 0 && r.L > 0 && r.l > 0)) return 'Indique la longueur, la largeur et l’épaisseur.'; if (!r.q) r.q = 1; Db.faire(`Chute n° ${no} ${x ? 'modifiée' : 'ajoutée'}`, [...L, [x ? x.id : uid(), { ...(x || {}), k: 'chu', no, ...r }]]); if (!x) toast(`Écris le numéro ${no} sur la chute.`);
  }, x && { suppr: () => Db.faire(`Chute n° ${no} supprimée`, [[x.id, null]]) });
}
function edQui(v = {}, suite) {
  const x = v.id && Db.get(v.id), prj = [...new Set(Db.tout('prj').flatMap(p => fournitures(p).map(f => f[0])))]; formulaire(x ? 'Article' : 'Nouvel article', [['n', 'Nom', 'l', [...new Set([...prj, ...COURANT])]], ['q', 'Quantité en stock', 'n'], ['un', 'Unité', 's', UN], ['min', 'Minimum à garder', 'n'], ['lot', 'Vendu par lot de', 'n'], ['prix', 'Prix HT du lot (€)', 'n'], ['four', 'Fournisseur', 't', dans('four')], ['ref', 'Référence', 't'], ['lieu', 'Emplacement', 't', dans('lieu')]], { q: 0, un: 'pce', lot: 1, ...v }, r => {
    if (!r.n) return 'Donne un nom à l’article.'; const d = trouveQui(r.n); if (d && d.id !== x?.id) return 'Cet article existe déjà dans le stock.'; if (!r.lot) r.lot = 1; const id = v.id || uid(); Db.faire(`${x ? 'Article modifié' : 'Article ajouté'} : ${r.n}`, [[id, { ...(x || {}), al: v.al || x?.al || [], k: 'qui', ...r }]]); suite?.();
  }, { ...(x && { suppr: () => { Db.faire('Article supprimé : ' + x.n, [[x.id, null]]); toast('Article supprimé. La flèche du haut l’annule.') } }), plus: (v.al || []).length ? `<p class="note">Sert aussi pour : ${v.al.map(esc).join(', ')}</p>` : '' });
}
const editer = id => { const x = Db.get(id); x && { pan: edPan, chu: edChu, qui: edQui }[x.k](x) };
const nomDe = x => x.k === 'qui' ? x.n : x.k === 'pan' ? `${mat(x.m).n} ${fr(x.e, 1)} mm` : `Chute n° ${x.no}`;
function changer(id, q) { const x = Db.get(id); if (!x) return; q = Math.max(0, Math.round(q * 100) / 100); if (q !== x.q) Db.faire(`${nomDe(x)} : ${fr(x.q, 2)} → ${fr(q, 2)}`, [[id, { ...x, q }]]) }

// ---------- projets ----------
function chiffres(p, R) {
  const n = t => R.G.reduce((a, g) => a + g.bins.filter(b => b.t === t).length, 0); let cout = 0, sans = 0; const dep = [];
  for (const g of R.G) { let c = 0, k = 0; for (const b of g.bins) if (b.t !== 'chu') { const x = b.src.prix || b.prix || 0; x ? (c += x, k++) : sans++ } if (c) dep.push([`${mat(g.m).n} ${fr(g.e, 1)} mm, ${pl(k, 'panneau', 'panneaux')}`, c]); cout += c }
  for (const h of R.H) { const x = (h.it?.prix || 0) / (h.it?.lot || 1) || p.prix?.['q:' + h.n] || 0; x ? (cout += x * h.q, dep.push([`${h.n}, ${un(h.q, h.u)}`, x * h.q])) : sans++ } return { pan: n('pan'), chu: n('chu'), buy: n('buy'), manque: R.H.filter(h => h.manque > 0).length, cout, sans, dep };
}
const vieux = p => p.src === 'equerre' && p.st !== 'fini' && (p.mo || 4) < MOTEUR;           // compté par un ancien calcul
const planDe = p => p.st === 'fini' ? null : C.plans[p.id] || planifier(p, stockReel());
function projets() {
  const L = Db.tout('prj').sort((a, b) => 'todo pause fini'.indexOf(a.st) - 'todo pause fini'.indexOf(b.st) || (a.st === 'fini' ? b.fin.t - a.fin.t : a.rang - b.rang));
  if (!L.length) { vue.innerHTML = vide('Aucun projet', (Lien.A ? 'Choisis un meuble dessiné dans Équerre : tu obtiens' : 'Dans Équerre, ouvre le Dossier et enregistre le « Fichier projet ». Ouvre-le ici : tu obtiens') + ' les panneaux, les chutes réutilisables et la quincaillerie qui manque.', `<button class="b pri" data-a="ouvrir">Ouvrir un meuble</button><button class="b" data-a="main">Saisir à la main</button>`); return }
  const large = innerWidth >= 900; if (!L.some(p => p.id === E.prj)) E.prj = large ? L[0].id : null; if (large && !E.prj) E.prj = L[0].id;
  const T = { todo: 'À faire, dans l’ordre', pause: 'En pause', fini: 'Débités' }; let last = '';
  const liste = L.map(p => { const h = p.st !== last ? `<h3>${T[last = p.st]}</h3>` : '', R = planDe(p), c = R && chiffres(p, R), s = p.st === 'fini' ? 'Débité le ' + new Date(p.fin.t).toLocaleDateString('fr-FR') : c.buy || c.manque ? [c.buy && pl(c.buy, 'panneau', 'panneaux'), c.manque && pl(c.manque, 'article')].filter(Boolean).join(' et ') + ' à acheter' : 'Tout est en stock'; return `${h}<button class="prj${p.id === E.prj ? ' on' : ''}" data-prj="${esc(p.id)}"><b>${esc(p.n)}</b><span class="${c && !c.buy && !c.manque ? 'bon' : ''}">${s}</span></button>` }).join('');
  const p = E.prj && Db.get(E.prj); vue.innerHTML = `<div class="deux${p ? ' ouvert' : ''}"><aside>${liste}</aside>${p ? `<section>${detail(p)}</section>` : ''}</div>`;
}
const legende = (b) => b.t === 'chu' ? (b.src?.no || b.no ? `Chute n° ${b.src?.no || b.no}` : `Chute de ${b.src?.de || b.de}`) : b.t === 'pan' ? 'Panneau du stock' : 'Panneau à acheter';
function dessins(G) { return `<div class="plans">${G.flatMap(g => { const mx = Math.max(...g.bins.map(b => b.L)); return g.bins.map(b => `<figure class="${b.t}" style="--w:${Math.round(clamp(b.L / mx, .45, 1) * 100)}%"><figcaption><b>${esc(legende(b))}</b> ${esc(mat(g.m).n)}, ${fr(g.e, 1)} mm, ${fr(b.L)} × ${fr(b.l)}</figcaption>${svgPlein(dwgSupport(b, g.m))}</figure>`) }).join('')}</div>` }
function detail(p) {
  const fini = p.st === 'fini', R = planDe(p) || { G: p.fin.G, H: [] }, c = fini ? null : chiffres(p, R), gros = R.G.flatMap(g => g.gros || []), lib = Db.tout('prj').filter(x => x.st === 'todo').length > 1;
  return `<button class="b retour" data-a="retour">Tous les projets</button><div class="tete"><div><h1>${esc(p.n)}</h1><p>${esc([p.client, { equerre: 'ouvert depuis Équerre', csv: 'ouvert depuis une liste CSV', main: 'saisi à la main' }[p.src]].filter(Boolean).join(', '))}</p></div>${fini ? '' : `<button class="b pri" data-a="debiter">${ic('scie')}Débiter</button>`}<button class="ib" data-a="plusprj" aria-label="Autres actions">${ic('menu')}</button></div>
  ${c ? `<dl class="chif"><div class="${c.buy ? 'mq' : ''}"><dd>${c.buy}</dd><dt>${c.buy > 1 ? 'panneaux' : 'panneau'} à acheter</dt></div><div><dd>${c.pan}</dd><dt>pris dans le stock</dt></div><div><dd>${c.chu}</dd><dt>${c.chu > 1 ? 'chutes réutilisées' : 'chute réutilisée'}</dt></div><div class="${c.manque ? 'mq' : ''}"><dd>${c.manque}</dd><dt>${c.manque > 1 ? 'articles manquants' : 'article manquant'}</dt></div><div><dd>${c.cout ? eur(Math.round(c.cout)) : '–'}</dd><dt>de matière HT${c.sans ? `, ${c.sans} prix à saisir` : ''}</dt></div></dl>` : `<p class="note">Débité le ${new Date(p.fin.t).toLocaleDateString('fr-FR')}. Le stock a été mis à jour.</p>`}
  ${vieux(p) ? `<div class="alerte refaire"><p>Équerre a changé depuis l’ouverture de ce projet. ${Lien.A && p.sid ? 'Relis son dessin pour recompter les pièces.' : 'Enregistre à nouveau son « Fichier projet » et rouvre-le ici pour recompter les pièces.'}</p><button class="b" data-a="relire">${Lien.A && p.sid ? 'Recompter' : 'Rouvrir'}</button></div>` : ''}
  ${gros.length ? `<p class="alerte"><b>Trop grand pour les panneaux :</b> ${[...new Set(gros.map(x => `${x.n}, ${fr(x.L)} × ${fr(x.l)}`))].map(esc).join(' ; ')}. À faire en deux parties ou dans un autre format.</p>` : ''}
  ${!fini && p.meubles.length && p.src !== 'main' ? `<h2>Meubles</h2><div class="lignes">${p.meubles.map((m, i) => `<div class="ligne"><div class="ouvre"><b>${esc(m.n)}</b></div><div class="pas"><button data-mq="-1" data-i="${i}" aria-label="Un de moins">${ic('moins')}</button><span class="q">${+m.q}</span><button data-mq="1" data-i="${i}" aria-label="Un de plus">${ic('plus')}</button></div></div>`).join('')}</div>` : ''}
  ${R.G.length ? `<div class="tit"><h2>Plan de découpe</h2><button class="b" data-a="pdfplan">PDF</button></div>${dessins(R.G)}` : ''}
  ${R.H.length ? `<h2>Quincaillerie et chants</h2><table><tbody>${R.H.map((h, i) => `<tr><td>${esc(h.n)}${h.it && normal(h.it.n) !== normal(h.n) ? `<small>${esc(h.it.n)}</small>` : ''}</td><td class="n">${esc(un(h.q, h.u))}</td><td class="${h.manque > 0 ? 'mq' : 'bon'}">${h.manque > 0 ? 'Manque ' + fr(h.manque, 2) : 'En stock'}</td><td class="n">${h.it ? '' : `<button class="b" data-lier="${i}">Relier</button>`}</td></tr>`).join('')}</tbody></table>` : ''}
  <details${p.src === 'main' ? ' open' : ''}><summary>Pièces à débiter (${p.p.reduce((a, x) => a + x.q * qMeuble(p, x.f), 0)})</summary>${p.p.length ? `<div class="scroll"><table><thead><tr><th>Rep.</th><th>Pièce</th><th class="n">Qté</th><th class="n">Dimensions</th><th>Matière</th></tr></thead><tbody>${p.p.map((x, i) => `<tr><td>${esc(x.r)}</td><td>${p.src === 'main' && !fini ? `<button class="lien" data-piece="${i}">${esc(x.n)}</button>` : esc(x.n)}</td><td class="n">${x.q * qMeuble(p, x.f)}</td><td class="n">${fr(x.L, 1)} × ${fr(x.l, 1)} × ${fr(x.e, 1)}</td><td>${esc(mat(x.m).n)}${x.b && !x.dc ? ', coupe biaise' : ''}${x.s ? ', bois massif ou barre' : ''}${(x.dc || []).map(t => `<small>${esc(t)}</small>`).join('')}</td></tr>`).join('')}</tbody></table></div>` : ''}</details>
  ${p.src === 'main' && !fini ? `<div class="row"><button class="b pri" data-a="piece">${ic('plus')}Ajouter une pièce</button><button class="b" data-a="four">Ajouter une fourniture</button></div>` : ''}`;
}
const maj = (p, ch, t = '') => Db.faire(t, [[p.id, { ...p, ...ch }]]), cour = () => Db.get(E.prj);
function edPiece(p, i) {
  const x = p.p[i], av = p.p.at(-1); formulaire(x ? 'Pièce' : 'Nouvelle pièce', [['n', 'Nom', 'l', ['Côté', 'Étagère', 'Dessus', 'Dessous', 'Porte', 'Façade', 'Fond']], ['L', 'Longueur, sens du fil (mm)', 'n'], ['l', 'Largeur (mm)', 'n'], ['e', 'Épaisseur (mm)', 'n'], ['q', 'Quantité', 'n'], ['m', 'Matière', 'm'], ['ch', 'Chants', 's', [['', 'Aucun'], ['1 L', '1 grand côté'], ['2 L', '2 grands côtés'], ['1 L 2 l', '1 grand, 2 petits'], ['4 côtés', '4 côtés']]]], x || { m: av?.m || 'blanc', e: av?.e || 19, q: 1, ch: '' }, (r, L) => {
    if (!(r.L > 0 && r.l > 0 && r.e > 0)) return 'Indique la longueur, la largeur et l’épaisseur.'; const l = [...p.p], y = { ...r, q: Math.max(1, Math.round(r.q)), n: r.n || 'Pièce', r: x?.r || String(Math.max(0, ...p.p.map(z => +z.r || 0)) + 1), f: 0 }; x ? l[i] = y : l.push(y); Db.faire('', [...L, [p.id, { ...p, p: l }]]);
  }, x && { suppr: () => maj(p, { p: p.p.filter((_, j) => j !== i) }) });
}
function relier(h) {
  const L = Db.tout('qui').sort((a, b) => a.n.localeCompare(b.n)), creer = () => edQui({ n: h.n, un: h.u, q: 0 }); if (!L.length) return creer();
  dialog('Relier à un article', `<p>Équerre demande « ${esc(h.n)} ». Choisis l’article de ton stock qui convient, il sera reconnu à chaque fois.</p><div class="choix">${L.map(x => `<button data-x="${esc(x.id)}"><b>${esc(x.n)}</b><span>${esc(un(x.q, x.un))}</span></button>`).join('')}</div><footer><button class="b" id="cr">Créer cet article</button></footer>`, d => { $('#cr', d).onclick = () => { d.close(); creer() }; $('.choix', d).onclick = e => { const x = Db.get(e.target.closest('[data-x]')?.dataset.x); if (!x) return; d.close(); Db.faire(`${h.n} relié à ${x.n}`, [[x.id, { ...x, al: [...(x.al || []), h.n] }]]) } });
}
function debiter(p) {
  const R = planifier(p, stockReel()), S = new Map(), nouv = []; let buy = 0; R.G.forEach(g => g.bins.forEach(b => { b.t === 'buy' ? buy++ : S.set(b.src.id, (S.get(b.src.id) || 0) + 1); b.garde.forEach(r => nouv.push({ m: g.m, e: g.e, L: r.w, l: r.h, bin: b })) }));
  if (!R.G.length && !R.H.length) return toast('Ce projet n’a encore aucune pièce.'); const n0 = numChute(), sorties = [...S].map(([id, q]) => { const x = Db.get(id); return x.k === 'chu' ? `Chute n° ${x.no}` : `${pl(q, 'panneau', 'panneaux')} ${mat(x.m).n} ${fr(x.e, 1)} mm` });
  dialog('Débiter ' + p.n, `${buy ? `<p class="alerte">${buy > 1 ? `${buy} panneaux ne sont pas` : 'Un panneau n’est pas'} dans le stock. Si tu les as déjà achetés, continue : ils seront comptés comme utilisés.</p>` : ''}${sorties.length ? `<h3>Sort du stock</h3><p>${sorties.map(esc).join(', ')}</p>` : ''}${nouv.length ? `<h3>Chutes à garder</h3><p class="note">Décoche celles que tu jettes, corrige les cotes si besoin et écris le numéro sur le bois.</p><div class="gard">${nouv.map((c, i) => `<div><label class="c"><input type="checkbox" data-g="${i}" checked><b>n° ${n0 + i}</b></label><input class="in" data-gl="${i}" inputmode="decimal" value="${c.L}" aria-label="Longueur"><span>×</span><input class="in" data-gw="${i}" inputmode="decimal" value="${c.l}" aria-label="Largeur"><small>${esc(mat(c.m).n)}, ${fr(c.e, 1)} mm</small></div>`).join('')}</div>` : ''}${R.H.some(h => h.pris) ? `<label class="c"><input type="checkbox" id="dq" checked>Sortir aussi la quincaillerie du stock</label>` : ''}<footer><button class="b" data-close>Annuler</button><button class="b pri" id="dok">Valider le débit</button></footer>`, d => $('#dok', d).onclick = () => {
    const L = []; for (const [id, q] of S) { const x = Db.get(id), r = x.q - q; L.push([id, x.k === 'chu' && r <= 0 ? null : { ...x, q: Math.max(0, r) }]) }
    nouv.forEach((c, i) => { if (!$(`[data-g="${i}"]`, d).checked) return; const a = num($(`[data-gl="${i}"]`, d).value, 0), b = num($(`[data-gw="${i}"]`, d).value, 0); if (a > 0 && b > 0) L.push([uid() + i, { k: 'chu', no: n0 + i, m: c.m, e: c.e, L: a, l: b, q: 1, lieu: '', de: p.n }]) });
    if ($('#dq', d)?.checked) { const M = new Map(); R.H.forEach(h => h.it && M.set(h.it.id, (M.get(h.it.id) || 0) + h.pris)); M.forEach((q, id) => { const x = Db.get(id); L.push([id, { ...x, q: Math.max(0, Math.round((x.q - q) * 100) / 100) }]) }) }
    const c = chiffres(p, R), G = R.G.map(g => ({ m: g.m, e: g.e, bins: g.bins.map(b => ({ t: b.t, no: b.src.no || 0, L: b.L, l: b.l, it: b.it.map(({ r, x, y, w, h }) => ({ r, x: r1(x), y: r1(y), w: r1(w), h: r1(h) })), garde: b.garde })) }));
    L.push([p.id, { ...p, st: 'fini', fin: { t: Date.now(), G, dep: c.dep } }]); d.close(); Db.faire('Projet débité : ' + p.n, L); toast('Débit validé, le stock est à jour. La flèche du haut l’annule.', 5000);
  });
}
function pdfPlan(p) {
  const R = planDe(p) || { G: p.fin.G }, pdf = new PDF(297, 210), all = R.G.flatMap(g => g.bins.map(b => ({ g, b }))); let x = 14, y = 26, hl = 0; const tete = () => { pdf.page().put(new Dwg(1).text(14, 14, 'Plan de découpe : ' + p.n, 5, { a: 's', b: 1 }).text(283, 14, new Date().toLocaleDateString('fr-FR'), 3.2, { a: 'e' })) }; tete();
  for (const { g, b } of all) { const d = dwgSupport(b, g.m, b.L / 84), h = b.l / d.S; if (x + 84 > 290) { x = 14; y += hl + 14; hl = 0 } if (y + h > 200) { tete(); x = 14; y = 26; hl = 0 } pdf.put(new Dwg(1).text(x, y - 5, legende(b), 3.4, { a: 's', b: 1 }).text(x, y - 1.4, `${mat(g.m).n}, ${fr(g.e, 1)} mm, ${fr(b.L)} × ${fr(b.l)}`, 2.6, { a: 's' })); pdf.put(d, x, y); x += 93; hl = Math.max(hl, h) }
  enregistrer(slug(p.n) + '-decoupe.pdf', pdf.blob());
}
const jourDe = t => { const D = new Date(t); return `${D.getFullYear()}-${String(D.getMonth() + 1).padStart(2, '0')}-${String(D.getDate()).padStart(2, '0')}` };
const depDe = p => { const L = p.st === 'fini' ? p.fin.dep || [] : chiffres(p, planDe(p)).dep, d = jourDe(p.fin?.t || Date.now()); return L.map(([n, m]) => ({ id: `stock-${p.id}-${slug(n.replace(/, [^,]*$/, ''))}`, d, n, m: Math.round(m * 100) / 100, chantier: p.n, ...(p.ch ? { ch: p.ch } : {}) })) };
// projet pris directement dans Équerre, sans fichier
async function depuisEquerre(id, ch) { const t = await Lien.A.appel('equerre', 'projet', id); if (!t) return toast('Ce dessin est introuvable dans Équerre.'); const q = lireProjet(JSON.parse(t)); if (ch) q.ch = ch; poser([q]) }
async function choisirDessin() {
  let L; try { L = JSON.parse(await Lien.A.appel('equerre', 'tous')) } catch (e) { console.error(e); return $('#fichier').click() }
  dialog('Ouvrir un meuble', `<div class="choix">${L.map(p => `<button data-x="${esc(p.id)}"><b>${esc(p.n)}</b><span>${new Date(p.t).toLocaleDateString('fr-FR')}</span></button>`).join('') || '<p>Aucun dessin dans Équerre pour l’instant.</p>'}</div><footer><button class="b" id="fi">Ouvrir un fichier</button></footer>`, d => { $('#fi', d).onclick = () => { d.close(); $('#fichier').click() }; $('.choix', d).onclick = e => { const x = e.target.closest('[data-x]')?.dataset.x; if (x) { d.close(); depuisEquerre(x).catch(e => { console.error(e); toast('Ce dessin n’a pas pu être lu.') }) } } });
}
function plusPrj(p) {
  const A = [['ren', 'Renommer'], p.src !== 'main' && ['reop', 'Mettre à jour depuis Équerre'], p.st === 'todo' && ['haut', 'Passer en premier'], p.st === 'todo' && ['pause', 'Mettre en pause'], p.st === 'pause' && ['repr', 'Reprendre'], p.st !== 'fini' && ['ch', p.sansChant ? 'Compter les chants' : 'Ne pas compter les chants'], Lien.A && p.ch ? ['chant', 'Ouvrir le chantier'] : 0, ['dep', Lien.A && p.ch ? 'Compter le coût dans le chantier' : 'Exporter le coût pour le suivi de chantier'], ['sup', 'Supprimer le projet']].filter(Boolean);
  dialog(p.n, `<div class="choix">${A.map(([k, t]) => `<button data-k="${k}"${k === 'sup' ? ' class="dan"' : ''}>${t}</button>`).join('')}</div>`, d => $('.choix', d).onclick = e => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close(); const rg = actifs().map(x => x.rang);
    if (k === 'ren') ask('Renommer le projet', 'Nom', p.n, v => v.trim() && maj(p, { n: v.trim() })); if (k === 'reop') Lien.A && p.sid ? depuisEquerre(p.sid, p.ch).catch(() => toast('Ce dessin n’a pas pu être lu.')) : $('#fichier').click(); if (k === 'chant') Lien.A.ouvrir('suivi', { ch: p.ch }); if (k === 'haut') maj(p, { rang: Math.min(...rg) - 1 }); if (k === 'pause') maj(p, { st: 'pause' }); if (k === 'repr') maj(p, { st: 'todo', rang: Math.max(0, ...rg) + 1 }); if (k === 'ch') maj(p, { sansChant: !p.sansChant });
    if (k === 'sup') confirmBox('Supprimer ce projet ?', p.st === 'fini' ? 'Le stock ne change pas.' : 'Ses besoins disparaissent de la liste de courses. Le stock ne change pas.', 'Supprimer', () => { E.prj = null; Db.faire('Projet supprimé : ' + p.n, [[p.id, null]]) });
    if (k === 'dep') { const L = depDe(p); if (!L.length) return toast('Aucun prix saisi pour ce projet.'); if (Lien.A && p.ch) return Lien.A.appel('suivi', 'depenses', JSON.stringify(L), p.ch).then(n => toast(n ? 'Coût compté dans les dépenses du chantier.' : 'Ce chantier est introuvable.', 5000), () => toast('Le coût n’a pas pu être envoyé.')); enregistrer(slug(p.n) + '-depenses.json', JSON.stringify({ suivi: 1, depenses: L })) }
  });
}

// ---------- achats ----------
const coches = () => Db.get('coches')?.c || {};
const parFour = () => { const G = new Map(); for (const a of C.achats) { const k = a.four || ''; G.has(k) || G.set(k, []); G.get(k).push(a) } return [...G].sort((a, b) => !a[0] - !b[0] || a[0].localeCompare(b[0])) };
const quant = a => a.lot > 1 ? `${fr(a.lots)} × ${fr(a.lot, 2)} ${a.u}` : a.t === 'pan' ? pl(a.q, 'panneau', 'panneaux') : un(a.q, a.u);
const sousA = a => a.t === 'pan' ? `${fr(a.L)} × ${fr(a.l)}` : '';
function achats() {
  if (!C.achats.length) { vue.innerHTML = vide('Rien à acheter', actifs().length ? 'Tout ce qu’il faut pour tes projets est en stock.' : 'Ouvre un meuble d’Équerre : ce qui manque arrive ici, classé par fournisseur.', `<button class="b pri" data-a="ouvrir">Ouvrir un meuble</button>`); return }
  const c = coches(), n = C.achats.filter(a => c[a.key]).length, tot = C.achats.reduce((s, a) => s + a.cout, 0), sans = C.achats.filter(a => !a.prix).length;
  vue.innerHTML = `<div class="courses">${parFour().map(([f, L]) => `<h2>${esc(f || 'Fournisseur à préciser')}</h2>${L.map(a => `<div class="achat${c[a.key] ? ' ok' : ''}"><label><input type="checkbox" data-co="${esc(a.key)}"${c[a.key] ? ' checked' : ''} aria-label="${esc(a.n)} acheté"></label><button class="ouvre" data-ach="${esc(a.key)}"><b>${esc(a.n)}</b><span>${[sousA(a), a.it?.ref, a.why.join(', ')].filter(Boolean).map(esc).join(', ')}</span></button><p><b>${esc(quant(a))}</b><span>${a.prix ? eur(a.cout) : 'Prix à saisir'}</span></p></div>`).join('')}`).join('')}</div>`;
  $('#pied').hidden = false; $('#pied').innerHTML = `<p><b>${tot ? eur(tot) + ' HT' : 'Total à venir'}</b><span>${sans ? `${sans} prix à saisir` : 'Tous les prix sont connus'}</span></p><button class="b pri" data-a="ranger"${n ? '' : ' disabled'}>${n ? `Ranger ${pl(n, 'article')}` : 'Coche ce que tu as acheté'}</button>`;
}
function edAchat(a) {
  if (a.t === 'pan') return edPan(a.it || { m: a.m, e: a.e, L: a.L, l: a.l, q: 0, prix: a.prix }); if (a.t === 'qui') return edQui(a.it || { n: a.n, un: a.u, q: 0, prix: a.prix });
  edMan(a.man);
}
function edMan(x) {
  formulaire(x ? 'Achat' : 'Ajouter à la liste', [['n', 'Article', 'l', Db.tout('qui').map(q => q.n)], ['q', 'Quantité', 'n'], ['un', 'Unité', 's', UN], ['prix', 'Prix HT unitaire (€)', 'n'], ['four', 'Fournisseur', 't', dans('four')]], x || { q: 1, un: 'pce' }, r => { if (!r.n) return 'Écris ce qu’il faut acheter.'; if (!r.q) r.q = 1; Db.faire(`${x ? 'Achat modifié' : 'Ajouté à la liste'} : ${r.n}`, [[x?.id || uid(), { ...(x || {}), k: 'man', ...r }]]) }, x && { suppr: () => Db.faire('Retiré de la liste : ' + x.n, [[x.id, null]]) });
}
function ranger() {
  const c = coches(), L = C.achats.filter(a => c[a.key]); dialog('Ranger dans le stock', `<p>Vérifie les quantités et les prix payés.</p><div class="rang">${L.map((a, i) => `<div><b>${esc(a.n)}</b><label class="f">Quantité${a.t === 'pan' ? '' : ` (${esc(a.u)})`}<input data-rq="${i}" inputmode="decimal" value="${String(a.q).replace('.', ',')}"></label><label class="f">Prix HT ${a.lot > 1 ? `du lot de ${fr(a.lot)}` : 'unitaire'}<input data-rp="${i}" inputmode="decimal" value="${a.prix ? String(a.prix).replace('.', ',') : ''}"></label></div>`).join('')}</div><footer><button class="b" data-close>Annuler</button><button class="b pri" id="rok">Ranger</button></footer>`, d => $('#rok', d).onclick = () => {
    const M = new Map(), lire = id => M.has(id) ? M.get(id) : Db.get(id); L.forEach((a, i) => {
      const q = Math.max(0, num($(`[data-rq="${i}"]`, d).value, 0)), prix = Math.max(0, num($(`[data-rp="${i}"]`, d).value, 0)); let it = a.it;
      if (a.t === 'man') { it = trouveQui(a.n); M.set(a.man.id, null); if (!it) return; const y = lire(it.id); return M.set(it.id, { ...y, q: Math.round((y.q + q) * 100) / 100 }) }
      const id = it ? it.id : uid() + i, y = it ? lire(id) : a.t === 'pan' ? { k: 'pan', m: a.m, e: a.e, L: a.L, l: a.l, q: 0, min: 0, four: '', ref: '', lieu: '' } : { k: 'qui', n: a.n, un: a.u, q: 0, min: 0, lot: 1, four: '', ref: '', lieu: '', al: [] }; M.set(id, { ...y, q: Math.round((y.q + q) * 100) / 100, prix: prix || y.prix || 0 });
    }); d.close(); Db.poser('coches', { k: 'coc', c: {} }); Db.faire(`Achats rangés : ${pl(L.length, 'article')}`, [...M]); toast('Achats rangés dans le stock.');
  });
}
const texteListe = () => 'Liste de courses\n' + parFour().map(([f, L]) => `\n${f || 'Fournisseur à préciser'}\n` + L.map(a => `- ${quant(a)} : ${[a.n, sousA(a), a.it?.ref && 'réf. ' + a.it.ref].filter(Boolean).join(', ')}`).join('\n')).join('\n') + '\n';
function partager() {
  if (!C.achats.length) return toast('La liste est vide.'); dialog('Partager la liste', `<textarea class="in" id="tx" readonly aria-label="Liste de courses">${esc(texteListe())}</textarea><footer><button class="b" data-s="csv">Tableur (CSV)</button><button class="b" data-s="pdf">PDF</button><button class="b pri" data-s="cp">Copier le texte</button></footer>`, d => $('footer', d).onclick = async e => {
    const k = e.target.closest('[data-s]')?.dataset.s; if (k === 'cp') { try { await navigator.clipboard.writeText($('#tx', d).value); toast('Liste copiée.') } catch { $('#tx', d).select(); toast('Copie refusée ici. Le texte est sélectionné, copie-le à la main.') } }
    if (k === 'csv') enregistrer('liste-de-courses.csv', csv([['Fournisseur', 'Article', 'Dimensions', 'Référence', 'Quantité', 'Unité', 'Prix HT', 'Pour'], ...C.achats.map(a => [a.four, a.n, sousA(a), a.it?.ref || '', a.q, a.u, a.cout || '', a.why.join(', ')])]));
    if (k === 'pdf') { const pdf = new PDF(210, 297); let y = 999; const l = (s, z, o = {}, r = '') => { if (y > 280) { pdf.page(); y = 20 } const D = new Dwg(1).text(o.x || 16, y, s, z, { a: 's', ...o }); if (r) D.text(194, y, r, z, { a: 'e' }); pdf.put(D); y += z * 1.9 }; l('Liste de courses, ' + new Date().toLocaleDateString('fr-FR'), 6, { b: 1 }); for (const [f, L] of parFour()) { y += 4; if (y > 265) y = 999; l(f || 'Fournisseur à préciser', 4.4, { b: 1 }); for (const a of L) { if (y > 280) { pdf.page(); y = 20 } pdf.put(new Dwg(1).rect(16, y - 3, 3.4, 3.4, { w: .3 })); let n = [a.n, sousA(a), a.it?.ref].filter(Boolean).join(', '); while (textW(n, 3.6) > 128) n = n.slice(0, -2) + '…'; l(n, 3.6, { x: 22 }, quant(a)) } } enregistrer('liste-de-courses.pdf', pdf.blob()) }
  });
}

// ---------- fichiers ----------
const csv = L => '\ufeff' + L.map(r => r.map(c => typeof c === 'number' ? String(c).replace('.', ',') : `"${String(c ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`).join(';')).join('\r\n');
const enregistrer = (n, d) => saveFile(n, d);
const poser = (L, muet) => { let rg = Math.max(0, ...actifs().map(p => p.rang)), id; const M = L.map(q => { const old = q.sid ? Db.tout('prj').find(p => p.sid === q.sid && p.st !== 'fini') : q.src === 'csv' ? Db.tout('prj').find(p => p.src === 'csv' && p.n === q.n && p.st !== 'fini') : null; id = old?.id || uid() + rg; return [id, { ...q, st: old?.st || 'todo', rang: old ? old.rang : ++rg, ...(old ? { n: old.n, sansChant: old.sansChant || false, ...(q.ch || old.ch ? { ch: q.ch || old.ch } : {}) } : {}) }] }); Db.faire(`Projet ouvert : ${L.map(q => q.n).join(', ')}`, M); if (muet) return id; go('projets', { prj: id }); if (!L.some(q => q.p.length)) toast('Ce projet ne contient aucun meuble à fabriquer. Ceux marqués comme existants ne sont pas comptés.', 5000) };
async function ouvrirFichier(f) {
  let r; try { r = lireFichier(f.name, await f.text()) } catch (e) { console.error(e); return dialog('Fichier non reconnu', '<p>Choisis le « Fichier projet » (.json) ou la « Liste CSV » enregistrés depuis le Dossier d’Équerre, ou une sauvegarde de cette application.</p>') }
  if (r.sauvegarde) return confirmBox('Restaurer cette sauvegarde ?', `${pl(r.sauvegarde.length, 'fiche')} : elles remplacent tout le contenu actuel.`, 'Restaurer', () => { const ids = new Set(r.sauvegarde.map(v => v.id)); Db.faire('Sauvegarde restaurée', [...Db.tout().filter(v => !ids.has(v.id) && v.k !== 'jrn').map(v => [v.id, null]), ...r.sauvegarde.filter(v => v.k !== 'jrn').map(v => [v.id, v])]) });
  if (r.projets.length < 2) return r.projets.length ? poser(r.projets) : toast('Aucun meuble dans ce fichier.');
  dialog('Quels projets ouvrir ?', `<div class="cases">${r.projets.map((p, i) => `<label class="c"><input type="checkbox" value="${i}">${esc(p.n)}<small>${pl(p.meubles.length, 'meuble')}</small></label>`).join('')}</div><footer><button class="b pri" id="ok">Ouvrir</button></footer>`, d => $('#ok', d).onclick = () => { const L = $$('input:checked', d).map(i => r.projets[i.value]); if (!L.length) return; d.close(); poser(L) });
}
function menu() {
  dialog('Menu', `<div class="choix"><button data-k="reg">Réglages de découpe</button><button data-k="jrn">Journal du stock</button><button data-k="inv">Exporter l’inventaire (CSV)</button><button data-k="sauv">Enregistrer une sauvegarde</button><button data-k="rest">Restaurer une sauvegarde</button></div>`, d => $('.choix', d).onclick = e => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close();
    if (k === 'reg') formulaire('Réglages de découpe', [['ks', 'Trait de scie (mm)', 'n'], ['af', 'Bord de panneau recoupé (mm)', 'n'], ['mc', 'Petit côté minimum d’une chute (mm)', 'n'], ['ml', 'Grand côté minimum d’une chute (mm)', 'n'], ['pl', 'Longueur d’un panneau neuf (mm)', 'n'], ['pw', 'Largeur d’un panneau neuf (mm)', 'n'], ['ch', 'Marge sur les chants (%)', 'n']], reglages(), r => { if (!(r.pl > 100 && r.pw > 100)) return 'Vérifie le format des panneaux.'; Db.faire('Réglages modifiés', [['reglages', { k: 'set', ...r }]]) });
    if (k === 'jrn') { const l = Db.get('journal')?.l || []; dialog('Journal du stock', l.length ? `<ul class="jrn">${l.map(x => `<li><time>${new Date(x.t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>${esc(x.s)}</li>`).join('')}</ul>` : '<p>Aucun mouvement pour l’instant.</p>') }
    if (k === 'inv') enregistrer('inventaire.csv', csv([['Type', 'Article', 'Épaisseur', 'Longueur', 'Largeur', 'Quantité', 'Unité', 'Prix HT', 'Lot', 'Fournisseur', 'Référence', 'Emplacement'], ...Db.tout('pan').map(x => ['Panneau', mat(x.m).n, x.e, x.L, x.l, x.q, 'pce', x.prix || '', 1, x.four, x.ref, x.lieu]), ...Db.tout('chu').map(x => ['Chute n° ' + x.no, mat(x.m).n, x.e, x.L, x.l, x.q, 'pce', '', '', '', '', x.lieu]), ...Db.tout('qui').map(x => ['Quincaillerie', x.n, '', '', '', x.q, x.un, x.prix || '', x.lot, x.four, x.ref, x.lieu])]));
    if (k === 'sauv') enregistrer(`stock-sauvegarde-${new Date().toLocaleDateString('fr-CA')}.json`, JSON.stringify({ stockAchats: 1, docs: Db.tout() })); if (k === 'rest') $('#fichier').click();
  });
}

// ---------- gestes ----------
document.addEventListener('click', e => {
  if (e.target.closest('dialog')) return; const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.tab) return go(D.tab, D.tab === 'projets' && E.tab === 'projets' ? { prj: null } : {}); if (D.seg) { E.seg = D.seg; barre(); dessiner(); vue.scrollTop = 0; return } if (b.id === 'menu') return menu(); if (b.id === 'annuler') { const t = Db.annuler(); t !== undefined && toast('Annulé' + (t ? ' : ' + t : '')); return }
  if (D.ed) return editer(D.ed); if (D.pas) { const x = Db.get(D.id); return x && changer(D.id, x.q + +D.pas) } if (D.qte) { const x = Db.get(D.qte); return ask(nomDe(x), 'Quantité en stock', String(x.q).replace('.', ','), v => changer(x.id, num(v, x.q)), 'num') }
  if (D.sortir) { const x = Db.get(D.sortir); Db.faire(`Chute n° ${x.no} utilisée`, [[x.id, x.q > 1 ? { ...x, q: x.q - 1 } : null]]); return toast(`Chute n° ${x.no} sortie du stock.`) }
  if (D.prj) { E.prj = D.prj; dessiner(); vue.scrollTop = 0; return } if (D.mq) { const p = cour(), m = clone(p.meubles); m[D.i].q = clamp(m[D.i].q + +D.mq, 0, 99); return maj(p, { meubles: m }) }
  if (D.piece) return edPiece(cour(), +D.piece); if (D.lier) return relier(planDe(cour()).H[+D.lier]); if (D.ach) return edAchat(C.achats.find(a => a.key === D.ach));
  const A = { nouv: () => ({ pan: edPan, chu: edChu, qui: edQui }[E.seg]({})), ouvrir: () => Lien.A ? choisirDessin() : $('#fichier').click(), relire: () => { const p = cour(); Lien.A && p.sid ? depuisEquerre(p.sid, p.ch).catch(() => toast('Ce dessin n’a pas pu être lu.')) : $('#fichier').click() }, man: () => edMan(), partager, ranger, retour: () => { E.prj = null; dessiner() }, debiter: () => debiter(cour()), pdfplan: () => pdfPlan(cour()), plusprj: () => plusPrj(cour()), piece: () => edPiece(cour()),
    main: () => ask('Nouveau projet', 'Nom', '', v => { if (!v.trim()) return; const id = uid(); Db.faire('Projet créé : ' + v.trim(), [[id, { k: 'prj', n: v.trim(), client: '', src: 'main', meubles: [{ n: v.trim(), q: 1 }], p: [], h: [], opt: {}, prix: {}, st: 'todo', rang: Math.max(0, ...actifs().map(p => p.rang)) + 1 }]]); go('projets', { prj: id }) }),
    four: () => { const p = cour(); formulaire('Fourniture', [['n', 'Article', 'l', [...new Set([...Db.tout('qui').map(q => q.n), ...COURANT])]], ['q', 'Quantité', 'n'], ['un', 'Unité', 's', UN]], { q: 1, un: 'pce' }, r => { if (!r.n || !r.q) return 'Indique l’article et la quantité.'; maj(p, { h: [...p.h, [r.n, r.q, r.un, 0]] }) }) } }[D.a]; A?.();
});
document.addEventListener('input', e => { const i = e.target.id; if (i === 'rq') E.q = e.target.value; else if (i === 'bl') E.bl = e.target.value; else if (i === 'bw') E.bw = e.target.value; else return; dessiner() });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'fm') { E.mat = t.value; dessiner() } if (t.dataset.co) { const c = { ...coches() }; t.checked ? c[t.dataset.co] = 1 : delete c[t.dataset.co]; for (const k in c) if (!C.achats.some(a => a.key === k)) delete c[k]; Db.poser('coches', { k: 'coc', c }) } });
$('#fichier').onchange = e => { const f = e.target.files[0]; e.target.value = ''; f && ouvrirFichier(f) };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; f && ouvrirFichier(f) });
let lg = innerWidth >= 900; addEventListener('resize', () => { if (lg !== (lg = innerWidth >= 900) && E.tab === 'projets') dessiner() });
addEventListener('hashchange', () => { const t = location.hash.slice(1); if (['stock', 'projets', 'achats'].includes(t) && t !== E.tab) go(t) });

// ---------- lien avec les autres applis ----------
let pretA; const fichePrj = p => { const R = planDe(p), c = R && chiffres(p, R), m = depDe(p).reduce((s, x) => s + x.m, 0); return { id: p.id, sid: p.sid, n: p.n, t: p.u, m: Math.round(m * 100) / 100, s: p.st === 'fini' ? 'Débité le ' + new Date(p.fin.t).toLocaleDateString('fr-FR') : c.buy || c.manque ? [c.buy && pl(c.buy, 'panneau', 'panneaux'), c.manque && pl(c.manque, 'article')].filter(Boolean).join(' et ') + ' à acheter' : 'Tout est en stock' } };
window.Atl = {
  pret: new Promise(r => pretA = r), aller(c) { if (c?.id && Db.get(c.id)) go('projets', { prj: c.id }) }, pour: ch => Db.tout('prj').filter(p => p.ch === ch).map(fichePrj), libres: () => Db.tout('prj').filter(p => !p.ch).map(fichePrj),
  lier(id, ch) { const p = Db.get(id); if (!p) throw new Error('absent'); const { ch: _, ...q } = p; Db.faire('', [[id, ch ? { ...q, ch } : q]]) }, ajouter(t, ch) { const q = lireProjet(JSON.parse(t)); if (!q.p.length) return 0; if (ch) q.ch = ch; poser([q], true); return q.p.length }, depenses: id => depDe(Db.get(id)),
  fichier: t => ouvrirFichier({ name: 'fichier.json', text: async () => t }),
  index: () => Object.fromEntries(Db.fiches().map(r => [r.id, r.u])), sortir: () => Db.fiches(), entrer(L) { const K = ['pan', 'chu', 'qui', 'prj', 'man', 'mat', 'set', 'coc', 'jrn']; Db.entrer(L.filter(r => typeof r?.id === 'string' && /^[\w-]{1,60}$/.test(r.id) && +r.u > 0 && (!r.v || K.includes(r.v.k)))); return {} }
};
window.retour = () => { if ($('#dlg').open) { $('#dlg').close(); return true } if (E.tab === 'projets' && E.prj && innerWidth < 900) { E.prj = null; dessiner(); return true } if (E.tab !== 'stock') { go('stock'); return true } return false };
$('#ttl').insertAdjacentHTML('beforebegin', Lien.bouton());
// ---------- démarrage ----------
$('#annuler').innerHTML = ic('undo'); $('#menu').innerHTML = ic('menu');
async function demarrer(s) {
  if (s?.tab) Object.assign(E, s); else if (['projets', 'achats'].includes(location.hash.slice(1))) E.tab = location.hash.slice(1);
  await Db.ouvrir(); C = calculer(); barre(); dessiner(); Db.change(rafraichir); pretA(); if (Lien.A) Db.change(() => Lien.A.signale());
  if (Lien.claude?.use) { const use = n => Lien.claude.use(n).catch(() => null); use('downloads').then(x => CAP.downloads = x); const [db, user] = await Promise.all([use('db'), use('user')]); try { await Db.connecter(db, user && await user.id()) } catch (e) { console.error(e) } }
}
const hot = Lien.claude?.hot; hot?.snapshot?.(() => ({ ...E })); hot?.ready ? hot.ready(demarrer) : demarrer(hot?.data);
}
