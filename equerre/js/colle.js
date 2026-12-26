// Colle : où en mettre (entre pièces, au mur, sur un autre support), laquelle, combien, et comment. Leçons : js/cours-bois.js
// f.gl = { li lieu, j: { 'pièceA>pièceB': { t colle choisie, sinon la conseillée } }, s: [{ id, p pièce ou '' pour tout le meuble, s support, t }] }
IC.colle = 'M10 3h4v4l2 3v11H8V10l2-3zM8 14h8M18 17c1.500 2 1.500 3 0 3s-1.500-1 0-3z';
const LIEU = { sec: 'Pièce sèche', hum: 'Cuisine ou salle de bains', ext: 'Dehors' };
const SRC = {
  pcl: ['Pattex, colle à bois D2', 'https://datasheets.tdx.henkel.com/PATTEX-Wood-Classic-fr_FR.pdf'], pd3: ['Pattex, colle à bois D3', 'https://datasheets.tdx.henkel.com/PATTEX-WOOD-WATERPROOF-D3-fr_FR.pdf'], ppu: ['Pattex, colle PU bois extérieur', 'https://datasheets.tdx.henkel.com/PATTEX-PU-Wood-ext-fr_FR.pdf'],
  k308: ['Kleiberit 308, colle pour vernis et mélaminé', 'https://media.trenois.com/static/colle-pour-vernis-308-0_kle090_fiche-technique.pdf'], tmel: ['Titebond Melamine Glue', 'https://titebond.com/product/glues/c9121dfd-2a9d-46d0-bd6d-c183e64bd0cd'], eep: ['Bostik, époxy Eponal 316', 'https://www.bostik.com/files/live/sites/shared_bostik/files/document/France/technical_data_sheets/Bostik_FR_Fiche_Technique_Eponal_316_30165382_TDS_2020.pdf'], sep: ['Sader, époxy rapide', 'https://www.entrepot-du-bricolage.fr/mediaw/asset/fiche_technique_colle-bi-composant-epoxy-rapide-25-ml-sader.pdf'],
  pco: ['Pattex, colle contact', 'https://datasheets.tdx.henkel.com/PATTEX-Contact-fr_FR.pdf'], msp: ['Bostik MSP 108', 'https://www.bostik.com/files/live/sites/shared_bostik/files/document/France/technical_data_sheets/BOSTIK_FR_FICHE_TECHNIQUE_MSP_108_RENOFIX_30621128_TDS_2022.pdf'], agc: ['AGC, pose des miroirs', 'https://agc-yourglass.com/sites/default/files/2024-09/IG_Mirox_V06_FR.pdf'], pmi: ['Pattex, fixation miroir', 'https://datasheets.tdx.henkel.com/PATTEX-Fixation-Mirror-fr_FR.pdf'],
  d204: ['Den Braven, classes des colles', 'https://www.denbraven.com/documents/62/if-11_colles_classification.pdf'], tip: ['Titebond, conseils d’application', 'https://titebond.com/resources/use/glues/applicationtips'], tgu: ['Titebond, guide technique', 'https://blog.eroko.com/titebond-wood-glues-product-and-application-technical-guide'], fpl: ['Forest Products Laboratory, collage du bois', 'https://research.fs.usda.gov/download/treesearch/62250.pdf']
};
// n nom, hw article et g grammes (ou m mètres de cordon) par emballage, q g/m² sur le joint, o minutes pour assembler, s minutes de serrage, h heures avant effort, p pression, v ce qui reste à vérifier, r sources
const GLU = {
  d2: { n: 'Colle à bois D2', hw: 'Colle à bois D2, flacon de 250 g', g: 250, q: 150, o: 15, s: 20, h: 24, c: 'c_vin', why: 'La colle blanche courante, pour un meuble d’intérieur au sec.', r: ['pcl', 'd204'] },
  d3: { n: 'Colle à bois D3', hw: 'Colle à bois D3, flacon de 250 g', g: 250, q: 150, o: 15, s: 20, h: 24, c: 'c_vin', why: 'Résiste à l’humidité et aux projections d’eau. Même emploi que la D2.', r: ['pd3', 'd204'] },
  pu: { n: 'Colle polyuréthane D4', hw: 'Colle polyuréthane D4, flacon de 250 g', g: 250, q: 180, o: 20, s: 120, h: 24, c: 'c_pu', why: 'Tient dehors, sur bois humide et sur bois gras. Elle mousse : protégez autour.', r: ['ppu', 'fpl'] },
  mela: { n: 'Colle pour surfaces lisses', hw: 'Colle pour mélaminé et vernis, flacon de 500 g', g: 500, q: 150, o: 6, s: 40, h: 24, c: 'c_mela', v: 'le temps de serrage', why: 'Faite pour coller du bois sur du mélaminé, du stratifié ou du vernis.', r: ['k308', 'tmel'] },
  epo: { n: 'Colle époxy à deux composants', hw: 'Colle époxy lente à deux composants, 250 g', g: 250, q: 330, o: 45, s: 1440, h: 168, c: 'c_epo', v: 'le temps de travail de la vôtre', why: 'Bois et métal, bois gras, joint qui a du jeu. Elle remplit les vides.', r: ['eep', 'sep', 'fpl'] },
  neo: { n: 'Colle contact', hw: 'Colle contact, pot de 750 g', g: 750, q: 300, o: 120, s: 0, h: 24, c: 'c_neo', v: 'le délai avant usage', why: 'Prise immédiate sur une grande surface, sans serre-joints. Aucune retouche possible.', r: ['pco'] },
  ms: { n: 'Mastic-colle MS polymère', hw: 'Mastic-colle MS polymère, cartouche de 290 ml', m: 10, o: 15, s: 0, h: 48, c: 'c_mur', why: 'Souple, pour les murs, le métal, le carrelage et la pierre. Rattrape un support irrégulier.', r: ['msp'] },
  mir: { n: 'Mastic-colle pour miroir', hw: 'Mastic-colle pour miroir, cartouche de 290 ml', m: 10, o: 15, s: 0, h: 48, c: 'c_mur', why: 'N’attaque pas le dos argenté du miroir.', r: ['agc', 'pmi'] }
};
// supports autres que les pièces du meuble : nom, famille, précaution
const SUP = {
  platre: ['Plâtre ou plaque de plâtre, nu', 'mur', 'Dépoussiérez et passez une sous-couche : un plâtre poudreux ne retient rien.'], peint: ['Mur peint', 'mur', 'La colle ne tient pas mieux que la peinture. Faites l’essai du ruban adhésif : si la peinture vient avec, grattez jusqu’au support.'], beton: ['Béton, brique ou enduit', 'mur', 'Brossez et dépoussiérez. Le support doit être sec.'], carre: ['Carrelage ou pierre', 'mur', 'Dégraissez, rincez, laissez sécher.'], papier: ['Papier peint', 'non', 'Rien ne tient sur du papier peint : retirez-le à l’endroit du collage.'],
  sol: ['Sol dur', 'mur', 'Dégraissez. Pensez à la découpe si le sol est chauffant ou doit être refait.'], bois: ['Bois brut', 'bois', 'Poncez légèrement et dépoussiérez.'], lisse: ['Mélaminé, stratifié ou bois verni', 'lisse', 'Dégraissez et dépolissez au grain 180.'], metal: ['Métal', 'metal', 'Dépolissez au grain 120, puis dégraissez à l’acétone.'], verre: ['Verre', 'verre', 'Dégraissez. La colle se voit à travers le verre.'], miroir: ['Dos d’un miroir', 'miroir', 'Pas de silicone acétique, celui qui sent le vinaigre : il attaque l’argenture.']
};
const Co = (() => {
  let on = false, sel = null; const GLUED = ['colle', 'tour', 'lam', 'tens'], DEM = ['clam', 'cabi', 'rafi', 'exc', 'clip'], own = (o, k) => Object.hasOwn(o, k ?? '');
  // famille d'une matière : bois, gras (teck), lisse (mélaminé, stratifié, laqué), métal, verre
  const kind = m => { const n = MATS[m]?.n || ''; return m === 'alu' ? 'metal' : m === 'verre' ? 'verre' : /teck|iroko|ip[ée]/i.test(n) ? 'gras' : /m[ée]lamin|stratifi|\blaqu/i.test(n) || !own(MATS, m) ? 'lisse' : 'bois' };
  const lieu = f => own(LIEU, f?.gl?.li) ? f.gl.li : 'sec', fixT = (f, k) => f.fx?.[k.id]?.t || (f.jn && f.jn !== 'aucun' ? f.jn : '');
  // le choix : a, b familles ; o = { li lieu, fix fixation, ff face contre face, m2 surface }. Rend { t, why, alt : [[colle, raison]], bad : problèmes, prep : gestes }
  function pick(a, b, o = {}) {
    const S = [a, b], has = k => S.includes(k), li = o.li || 'sec', alt = [], bad = [], prep = [], A = (t, w) => alt.push([t, w || GLU[t].why]); let t, why;
    if (has('non')) return { t: '', why: '', alt, bad: ['Rien ne tient durablement sur ce support.'], prep };
    if (has('miroir')) { t = 'mir'; prep.push('Posez des cordons verticaux, jamais horizontaux : l’air doit circuler derrière.', 'Soutenez le miroir par des cales jusqu’à la prise complète.') }
    else if (has('verre') || has('mur')) { t = 'ms'; if (has('mur')) prep.push('Posez des cordons verticaux, puis pressez à la main.') }
    else if (has('metal')) { const p = (o.m2 || 0) < .02; t = p ? 'epo' : 'ms'; A(p ? 'ms' : 'epo', p ? 'Plus souple, si les pièces bougent ou chauffent.' : 'Plus rigide et plus forte, pour une petite surface très sollicitée.'); prep.push('Dépolissez le métal au grain 120, puis dégraissez-le à l’acétone.') }
    else if (has('gras')) { t = 'pu'; A('epo', 'Encore plus sûre si le joint a du jeu.'); prep.push('Essuyez le bois gras à l’acétone, ou poncez-le, juste avant de coller.') }
    else if (a === 'lisse' && b === 'lisse') { t = o.ff && li !== 'ext' ? 'neo' : li === 'sec' ? 'mela' : 'pu'; A(t === 'mela' ? 'pu' : 'mela'); if (!GLUED.slice(1).includes(o.fix)) bad.push('Deux faces lisses se collent mal : dépolissez-les au grain 180, faites un essai, ou ajoutez une fixation.') }
    else if (has('lisse')) {
      if (GLUED.slice(1).includes(o.fix)) { t = li === 'ext' ? 'pu' : li === 'hum' ? 'd3' : 'd2'; why = `La colle travaille dans les ${o.fix === 'tour' ? 'trous' : 'rainures'}, où le bois est nu. Celle posée sur la face lisse ne sert à rien.`; if (li === 'sec') A('mela', 'Pour que la face lisse colle aussi.') }
      else { t = li === 'sec' ? 'mela' : 'pu'; A(li === 'sec' ? 'pu' : 'epo'); if (o.ff) A('neo'); prep.push('Dégraissez la face lisse et dépolissez-la au grain 180.') }
    } else { t = li === 'ext' ? 'pu' : li === 'hum' ? 'd3' : 'd2'; if (t !== 'd3') A('d3'); if (t !== 'pu') A('pu'); if (o.ff && (o.m2 || 0) > .3 && li !== 'ext') A('neo') }
    if (o.ff && (o.m2 || 0) > .5 && !['neo', 'ms', 'mir'].includes(t)) prep.push('Grande surface : étalez à la spatule crantée et préparez vos serre-joints avant d’ouvrir le pot.');
    return { t, why: why || GLU[t].why, alt: alt.filter(([k]) => k !== t), bad, prep };
  }
  // ----- jonctions -----
  const L = f => { try { return Jt.links(Bcache(f)) } catch { return [] } }, get = (f, id) => L(f).find(k => k.id === id), nm = k => `${k.E.p.n} et ${k.F.p.n}`, m2 = k => k.len * k.wd / 1e6;
  // au chant, c'est le cœur du panneau qui reçoit la colle : du bois, même sous un mélaminé
  const kE = k => { const q = kind(k.E.p.m); return !k.ff && q === 'lisse' ? 'bois' : q }, adv = (f, k) => pick(kE(k), kind(k.F.p.m), { li: lieu(f), fix: fixT(f, k), ff: k.ff, m2: m2(k) });
  // colle réellement posée sur une jonction, ou null
  const at = (f, k) => { const x = f.gl?.j?.[k.id]; return x ? own(GLU, x.t) ? x.t : adv(f, k).t : null }, tS = (f, x) => own(GLU, x.t) ? x.t : advS(f, x).t;
  const partS = (f, x) => x.p ? Bcache(f).parts.find((p, i) => key(f, p, i) === x.p) : null, key = (f, p, i) => f.kind === 'libre' ? p.ref?.id : (p.k || '') + '~' + i, parts = f => Bcache(f).parts.map((p, i) => [key(f, p, i), p]).filter(([k, p]) => k && !p.deco && !p.metal);
  const advS = (f, x) => { const p = partS(f, x); return pick(p ? kind(p.m) : 'bois', SUP[x.s]?.[1] || 'mur', { li: lieu(f), ff: 1, m2: areaS(f, x) }) };
  const dimS = (f, x) => { const p = partS(f, x); return p ? [p.L, p.l].sort((a, b) => b - a) : [f.H, f.W] }, areaS = (f, x) => { const [a, b] = dimS(f, x); return a * b / 1e6 }, kgS = (f, x) => { const p = partS(f, x); return p ? poidsB({ parts: [p] }) : poidsB(Bcache(f)) };
  // cordons sur un support : un tous les 300 mm au plus, à 30 mm des bords
  const beads = (f, x) => { const [h, w] = dimS(f, x), n = w < 80 ? 1 : Math.max(2, Math.ceil((w - 60) / 300) + 1); return { n, m: n * Math.max(20, h - 40) / 1000 } };
  const all = f => [...L(f).map(k => ({ k, t: at(f, k) })).filter(q => q.t), ...(f.gl?.s || []).map(x => ({ x, t: tS(f, x) })).filter(q => q.t)];
  function need(f, N = {}, q = 1) { if (!f.gl) return N; for (const { k, x, t } of all(f)) { const G = GLU[t]; N[t] = (N[t] || 0) + q * (G.m ? x ? beads(f, x).m : Math.max(1, Math.ceil(k.wd / 150)) * k.len / 1000 : (x ? areaS(f, x) : m2(k)) * G.q) } return N }
  const packs = N => Object.keys(GLU).filter(t => N[t] > 0).map(t => [GLU[t].hw, Math.ceil(N[t] * 1.1 / (GLU[t].m || GLU[t].g)), 'pce']), hw = Bs => { const N = {}; for (const { B, q } of Bs) need(B.f, N, q); return packs(N) };
  const h0 = Jt.hw; Jt.hw = Bs => h0(Bs).concat(hw(Bs));
  const hm = m => m >= 60 ? `${fr(m / 60, 1)} h` : `${m} min`, days = h => h >= 48 ? `${fr(h / 24)} jours` : `${h} h`, times = t => { const G = GLU[t]; return `${t === 'neo' ? 'Encollez les deux faces, attendez 10 à 20 min, puis pressez fort : c’est collé.' : `Assemblez en moins de ${hm(G.o)}. ${G.s ? `Serrez ${t === 'pu' ? 'jusqu’à ' : ''}${hm(G.s)}.` : 'Maintenez avec du ruban ou des cales.'}`} Attendez ${days(G.h)} avant d’y mettre un effort.` };
  // ----- contrôles -----
  function check(f) {
    const o = [], add = (l, t) => o.push({ l, t, open: 'col' }); if (!f.gl) return o; const S = new Map();
    for (const { k, x, t } of all(f)) { if (k) { const r = fixT(f, k); if (DEM.includes(r)) S.set('dem', (S.get('dem') || 0) + 1); const a = adv(f, k), ok = t === a.t || a.alt.some(q => q[0] === t); if (!ok || lieu(f) !== 'sec' && ['d2', 'mela'].includes(t) || lieu(f) === 'ext' && t === 'd3') S.set('bad:' + t, nm(k)); else if (a.bad.length) S.set('lis', nm(k)) } else {
      const p = partS(f, x), n = p ? p.n : 'Le meuble', kg = kgS(f, x); if (x.p && !p) continue; if (SUP[x.s]?.[1] === 'mur' && x.s !== 'sol' && !x.p) add(2, `${n} pèse environ ${fr(Math.ceil(kg))} kg vide : la colle seule ne doit pas le retenir au mur. Prévoyez aussi une fixation au mur.`); else if (SUP[x.s]?.[1] === 'mur' && x.s !== 'sol' && kg > 8) add(1, `« ${n} » pèse environ ${fr(Math.ceil(kg))} kg : soutenez la pièce pendant la prise, et ajoutez des vis si quelqu’un peut s’y appuyer.`) } }
    for (const x of f.gl.s || []) if (SUP[x.s]?.[1] === 'non') add(2, SUP[x.s][2]);
    for (const [k, v] of S) { if (k === 'dem') add(1, `${v} jonction${v > 1 ? 's' : ''} démontable${v > 1 ? 's' : ''} ${v > 1 ? 'sont' : 'est'} aussi collée${v > 1 ? 's' : ''} : le meuble ne se démontera plus.`); else if (k === 'lis') add(1, `Deux faces lisses collées entre elles (${v}) : dépolissez-les et faites un essai avant.`); else add(1, `${GLU[k.slice(4)].n} ne convient pas ${lieu(f) === 'ext' ? 'dehors' : lieu(f) === 'hum' ? 'dans une pièce humide' : 'à ces matières'} (${v}).`) }
    return o;
  }
  // ----- panneau -----
  const list = (f, t, A, at_) => { const T = [[A.t, A.why], ...A.alt, ...(t && t !== A.t && !A.alt.some(q => q[0] === t) ? [[t, 'Votre choix.']] : [])].filter(q => q[0]); return `<div class="fxl">${T.map(([q, r], i) => `<button class="${q === t ? 'on' : ''}" data-gt="${q}" data-gw="${esc(at_)}"><b>${GLU[q].n}${i ? '' : ' <em>Conseillée</em>'}</b><span>${esc(r)}</span></button>`).join('')}</div>` };
  const after_ = (t, A) => `${A.bad.map(b => `<div class="warn"><p>${esc(b)}</p></div>`).join('')}${A.prep.map(b => `<p class="hint">${esc(b)}</p>`).join('')}${t ? `<p class="hint"><b>${esc(times(t))}</b>${GLU[t].v ? ` À vérifier sur l’emballage : ${GLU[t].v}.` : ''}</p>` : ''}`;
  function card(f, k) {
    const t = at(f, k), A = adv(f, k), r = fixT(f, k), n = L(f).filter(q => q !== k && same(f, q, k)).length; return `<div class="selbox" id="glc"><h2 style="font-size:18px">${esc(nm(k))}</h2><p class="hint">Contact de ${fr(k.len)} × ${fr(k.wd, 1)} mm${r && r !== 'colle' && r !== 'rien' && Jt.fxN ? `, avec : ${esc(low(Jt.fxN(k, { t: r }) || ''))}` : ''}.</p>${list(f, t, A, 'j')}${t ? after_(t, A) : A.bad.map(b => `<div class="warn"><p>${esc(b)}</p></div>`).join('')}${t && DEM.includes(r) ? '<div class="warn"><p>Cette fixation se démonte. La colle la rendrait définitive.</p></div>' : ''}
    <div class="row">${t && n ? `<button class="b" data-gk="like">Pareil pour ${n > 1 ? `les ${n} jonctions semblables` : 'la jonction semblable'}</button>` : ''}${t ? `<button class="b" data-crs="${GLU[t].c}">${ic('guidel')}Comment faire ?</button><button class="b dan" data-gk="no">Retirer</button>` : ''}</div></div>`;
  }
  const low = s => s && s[0].toLowerCase() + s.slice(1), same = (f, a, b) => a.ff === b.ff && a.E.p.m === b.E.p.m && a.F.p.m === b.F.p.m && fixT(f, a) === fixT(f, b) && Math.abs(a.te - b.te) < .5;
  function supH(f, x, i) {
    const S = SUP[x.s] || SUP.peint, A = advS(f, x), t = tS(f, x), p = partS(f, x), b = t && GLU[t].m ? beads(f, x) : null, P_ = parts(f); return `<div class="selbox"><div class="g2">${Sx(`gl.p.${i}`, 'Ce que je colle', x.p || '', [['', 'Tout le meuble'], ...P_.map(([k, p]) => [k, `${p.n}, ${fr(p.L)} × ${fr(p.l)}`])])}${Sx(`gl.s.${i}`, 'Sur quoi', x.s, Object.entries(SUP).map(([k, q]) => [k, q[0]]))}</div>${x.p && !p ? '<div class="warn"><p>Cette pièce n’existe plus : choisissez-en une autre.</p></div>' : ''}<p class="hint">${esc(S[2])}</p>${A.t ? list(f, t, A, 's' + i) : ''}${b ? `<p class="hint">${b.n} cordon${b.n > 1 ? 's' : ''} de 5 mm, soit ${fr(b.m, 1)} m. ${x.p ? 'Pièce' : 'Meuble'} d’environ ${fr(Math.ceil(kgS(f, x)))} kg.</p>` : ''}${after_(t, A)}<div class="row">${t ? `<button class="b" data-crs="${GLU[t].c}">${ic('guidel')}Comment faire ?</button>` : ''}<button class="b dan" data-gx="${i}">Retirer</button></div></div>`;
  }
  function panel(f) {
    const J = L(f), g = f.gl || {}, N = J.filter(k => at(f, k)).length, S = g.s || [], k = sel && get(f, sel), W = check(f), Q = packs(need(f)), used = [...new Set(all(f).map(q => q.t))], mine = isA(f) ? new Set(selA) : null, V = mine?.size ? J.filter(q => q.id.split('>').some(i => mine.has(i))) : J; if (sel && !k) sel = null;
    return D('col', `Colle${N + S.length ? ` (${N + S.length} endroit${N + S.length > 1 ? 's' : ''})` : ''}`, `${Sx('gl.li', 'Où vivra le meuble', lieu(f), Object.entries(LIEU))}${W.map(w => `<div class="warn"><p>${esc(w.t)}</p></div>`).join('')}
    <h3 class="h3">Entre les pièces</h3>${J.length ? `<div class="row"><button class="b${N ? '' : ' pri'}" data-gk="all">${ic('colle')}Tout proposer</button>${mv === '3d' ? `<button class="b${on ? ' on' : ''}" data-gk="see" aria-pressed="${on}">Voir la colle</button>` : ''}${N ? '<button class="b dan" data-gk="none">Tout retirer</button>' : ''}</div>${k ? card(f, k) : '<p class="hint">Touchez une jonction pour choisir sa colle. Équerre conseille selon les matières, la fixation et le lieu.</p>'}<div class="plist">${V.slice(0, 60).map(q => { const t = at(f, q); return `<button data-gj="${esc(q.id)}" class="${q.id === sel ? 'on' : ''}"><b>${esc(nm(q))}</b><span>${t ? esc(GLU[t].n) : 'sans colle'}</span></button>` }).join('')}</div>` : '<p class="hint">Aucune pièce ne se touche pour l’instant.</p>'}
    <h3 class="h3">Contre un mur ou un autre support</h3>${S.map((x, i) => supH(f, x, i)).join('')}<button class="b" data-gk="sup">${ic('plus')}Coller sur un support</button>
    ${Q.length ? `<h3 class="h3">À prévoir</h3><div class="plist mul">${Q.map(q => `<div><b>${esc(q[0])}</b><span>× ${q[1]}</span></div>`).join('')}</div>${used.map(t => `<p class="hint"><b>${GLU[t].n}.</b> ${esc(times(t))}</p>`).join('')}` : ''}<div class="row"><button class="b" data-crs="c_choix">${ic('guidel')}Bien choisir sa colle</button></div>`);
  }
  // rappel dans la fiche de visserie d'une jonction
  const mini = (f, k) => { const t = at(f, k), A = adv(f, k); return `<div class="row"><button class="b${t ? ' on' : ''}" data-gj="${esc(k.id)}">${ic('colle')}${t ? GLU[t].n : GLUED.includes(fixT(f, k)) && A.t ? `Colle conseillée : ${GLU[A.t].n}` : 'Ajouter de la colle'}</button></div>` };
  const put = (f, id, t) => { ((f.gl ||= {}).j ||= {})[id] = t ? { t } : {} }, clean = f => { if (!f.gl) return; if (f.gl.j && !Object.keys(f.gl.j).length) delete f.gl.j; if (f.gl.s && !f.gl.s.length) delete f.gl.s; if (!Object.keys(f.gl).length) delete f.gl };
  const show = id => setTimeout(() => $(id)?.scrollIntoView({ block: 'nearest' }), 0);
  function tap(id) { id = id.replace(/^gl:/, ''); sel = sel === id ? null : id; openD.col = true; const f = F0(); V3.marks(); panelM(f, Bcache(f)); show('#glc') }
  function field(id, val) {
    const [a, k, i] = id.split('.'), f = F0(); if (a !== 'gl') return false; if (!f) return true;
    edit(() => { const g = f.gl ||= {}; if (k === 'li') { if (val === 'sec') delete g.li; else g.li = val } const x = g.s?.[+i]; if (x && k === 'p') { x.p = val; delete x.t } if (x && k === 's') { x.s = val; delete x.t } clean(f) }); return true;
  }
  function click(d) {
    const f = F0(); if (!f) return false;
    if (d.gj !== undefined) { if (mv === '3d') { on = true; fxOn = false } tap(d.gj); return true }
    if (d.gt) { edit(() => { if (d.gw === 'j') { const k = get(f, sel); if (k) put(f, sel, d.gt === adv(f, k).t ? '' : d.gt) } else { const x = f.gl?.s?.[+d.gw.slice(1)]; if (x) { if (d.gt === advS(f, x).t) delete x.t; else x.t = d.gt } } }); return true }
    if (d.gx !== undefined) { edit(() => { f.gl.s.splice(+d.gx, 1); clean(f) }); return true } if (!d.gk) return false; openD.col = true;
    if (d.gk === 'all') { const J = L(f), G = J.filter(k => GLUED.includes(fixT(f, k))), T = (G.length ? G : J.filter(k => !fixT(f, k))).filter(k => !at(f, k) && adv(f, k).t); if (T.length) edit(() => T.forEach(k => put(f, k.id))); if (mv === '3d') { on = true; fxOn = false } drawM(); toast(T.length ? `Colle prévue à ${T.length} endroit${T.length > 1 ? 's' : ''}${G.length ? ', là où la fixation en demande' : ''}.` : J.length && !G.length ? 'Vos fixations tiennent sans colle. Touchez une jonction pour en ajouter quand même.' : 'Tout ce qui se colle a déjà sa colle.', 5000) }
    if (d.gk === 'none') { sel = null; edit(() => { delete f.gl.j; clean(f) }) } if (d.gk === 'see') { on = !on; if (on) fxOn = false; else sel = null; drawM() } if (d.gk === 'no') edit(() => { delete f.gl.j[sel]; clean(f) });
    if (d.gk === 'like') { const k = get(f, sel), x = f.gl.j[sel], T = L(f).filter(q => q !== k && same(f, q, k)); edit(() => T.forEach(q => put(f, q.id, x.t))); toast(`${T.length} jonction${T.length > 1 ? 's' : ''} collée${T.length > 1 ? 's' : ''} pareil.`) }
    if (d.gk === 'sup') { const q = isA(f) && selA.length === 1 ? selA[0] : parts(f).find(([, p]) => p.cat === 'fond')?.[0] || (isA(f) ? parts(f)[0]?.[0] : ''); edit(() => ((f.gl ||= {}).s ||= []).push({ id: uid(), p: q || '', s: P.opt.mur === 'beton' ? 'beton' : 'peint' })); show(`[data-gx="${f.gl.s.length - 1}"]`) } return true;
  }
  // ----- dessin 3D : pastilles et film de colle -----
  const live = () => { const f = F0(); return on && !fxOn && f && mode === 'meubles' && !cutOn ? f : null }, off = f => isA(f) ? Bcache(f).off : [0, 0, 0];
  function pins() { const f = live(); if (!f) return []; const o = off(f); return L(f).map(k => ({ id: 'gl:' + k.id, p: Asm.add(k.c, o), c: k.id === sel ? '#c4301c' : at(f, k) ? '#c98a12' : '#8b959e' })) }
  // volumes à montrer, en mm : [coin bas, coin haut]
  function films() {
    const f = live(); if (!f) return []; const o = off(f), R = L(f).filter(k => at(f, k)).map(k => { const a = [...k.lo], b = [...k.hi]; a[k.i] = k.c[k.i] - 1.2; b[k.i] = k.c[k.i] + 1.2; return [Asm.add(a, o), Asm.add(b, o)] });
    for (const x of f.gl?.s || []) { const t = tS(f, x), p = partS(f, x); if (!t || x.p && !p) continue; const q = p ? bb(p.poly) : { x0: 0, y0: 0, x1: f.W, y1: f.H }, z0 = p ? p.z0 : 0, z1 = p ? p.z1 : f.D, D_ = [q.x1 - q.x0, q.y1 - q.y0, z1 - z0], i = p ? D_.indexOf(Math.min(...D_)) : 2, A = [q.x0, q.y0, z0], B = [q.x1, q.y1, z1], [u, w] = [0, 1, 2].filter(j => j !== i).sort((a, b) => (b === 1) - (a === 1) || D_[b] - D_[a]), n = GLU[t].m ? D_[w] < 80 ? 1 : Math.max(2, Math.ceil((D_[w] - 60) / 300) + 1) : 0;
      if (!n) { const a = [...A], b = [...B]; b[i] = A[i] + .5; a[i] = A[i] - 2; R.push([Asm.add(a, o), Asm.add(b, o)]) } for (let j = 0; j < n; j++) { const a = [...A], b = [...B], c = n === 1 ? D_[w] / 2 : 30 + (D_[w] - 60) * j / (n - 1); a[w] = A[w] + c - 4; b[w] = A[w] + c + 4; a[u] += 20; b[u] -= 20; b[i] = A[i] + .5; a[i] = A[i] - 5; R.push([Asm.add(a, o), Asm.add(b, o)]) } } return R;
  }
  // ----- notice, plans, ordre de fabrication -----
  const word = (f, k) => { const t = at(f, k); return t && GLU[t] };
  function lines(f) { const M = new Map(), o = []; for (const { k, t } of all(f)) if (k) M.set(t, [...(M.get(t) || []), nm(k)]); for (const [t, A] of M) { const C = new Map(); A.forEach(n => C.set(n, (C.get(n) || 0) + 1)); o.push(`${GLU[t].n} : ${[...C].map(([n, c]) => n + (c > 1 ? ` (× ${c})` : '')).join(' ; ')}. ${times(t)}`) } for (const x of f.gl?.s || []) { const t = tS(f, x), p = partS(f, x); if (!t || x.p && !p) continue; const b = GLU[t].m && beads(f, x); o.push(`${p ? p.n : 'Le meuble'} sur ${low(SUP[x.s][0])} : ${low(GLU[t].n)}${b ? `, ${b.n} cordon${b.n > 1 ? 's' : ''} vertica${b.n > 1 ? 'ux' : 'l'} de 5 mm` : ''}. ${SUP[x.s][2]} ${times(t)}`) } return o }
  function notice(N) {                                                           // complète les étapes calculées par la notice
    const f = N.f; if (!f.gl) return N; for (const s of N.S) { const T = [...new Set((s.O || []).map(o => o.k && at(f, o.k)).filter(Boolean))]; if (T.length) { const x = (s.O || []).some(o => o.k && at(f, o.k) && !GLUED.includes(o.t)); s.tx.push(`${x ? 'Encollez aussi le contact. ' : ''}${T.map(t => GLU[t].n + ' : ' + low(times(t))).join(' ')}`) } } const w = lines({ ...f, gl: { ...f.gl, j: {} } }); if (w.length && N.S.length) N.S.at(-1).tx.push(...w); return N;
  }
  // meuble retourné : chaque colle suit sa jonction
  const m0 = Fx.mirror; Fx.mirror = (f, fn) => { if (!f.gl?.j && !f.mo || isA(f)) return m0(f, fn); const A = Jt.links(build(f)), X = f.gl?.j, Y = f.mo; m0(f, fn); const B = Jt.links(build(f)), J = {}, M = {}; for (const k of A) { if (!X?.[k.id] && !Y?.[k.id]) continue; const q = B.find(q => q.i === k.i && Math.hypot(f.W - k.c[0] - q.c[0], k.c[1] - q.c[1], k.c[2] - q.c[2]) < 6 && q.ff === k.ff); if (!q) continue; if (X?.[k.id]) J[q.id] = X[k.id]; if (Y?.[k.id]) M[q.id] = 1 } if (X) f.gl.j = J; if (Y) f.mo = M; clean(f) };
  const c0 = checkF; checkF = (f, B, load) => c0(f, B, load).concat(check(f));
  return { pick, kind, lieu, fixT, at, all, need, hw, packs, times, check, panel, mini, tap, field, click, pins, films, lines, notice, word, get on() { return on } };
})();
// résumé pour l'ordre de fabrication : nom, minutes de serrage, heures avant usinage
const colleDe = f => { const T = [...new Set(Co.all(f).map(q => q.t))]; return T.length ? { n: T.map(t => GLU[t].n).join(' et '), s: Math.max(...T.map(t => GLU[t].s)), c: Math.max(...T.map(t => GLU[t].h)) } : null };
