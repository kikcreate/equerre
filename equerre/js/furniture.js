// Moteur de meubles : un meuble paramétrique -> pièces (polygone de façade extrudé en profondeur), façades, quincaillerie, débit
const MATS = {
  blanc: { n: 'Mélaminé blanc', c: '#f4f3ef', g: 0 }, gris: { n: 'Mélaminé gris perle', c: '#c9c8c3', g: 0 }, noir: { n: 'Stratifié noir mat', c: '#2b2b2d', g: 0 },
  chene: { n: 'Chêne plaqué', c: '#c99f6b', g: 1 }, noyer: { n: 'Noyer plaqué', c: '#7a5236', g: 1 }, hetre: { n: 'Hêtre', c: '#d9ab7c', g: 1 }, bouleau: { n: 'Contreplaqué bouleau', c: '#e3cb9f', g: 1 }, pin: { n: 'Pin massif', c: '#e2b879', g: 1 },
  mdfbl: { n: 'MDF laqué bleu nuit', c: '#27405f', g: 0 }, mdfve: { n: 'MDF laqué vert sauge', c: '#8c9f86', g: 0 }, mdfte: { n: 'MDF laqué terre cuite', c: '#b9593b', g: 0 }, mdf: { n: 'MDF à peindre', c: '#bfa27c', g: 0 }
};
const FILLS = { vide: 'Vide', etageres: 'Étagères', tiroirs: 'Tiroirs', penderie: 'Penderie', app: 'Appareil encastré', libre: 'Passage, sans dessous' };
// appareil : nom, niche courante (largeur min et max, hauteur min et max, profondeur), façade visible
const APP = { __proto__: null, four: ['Four', 560, 568, 583, 600, 550, [595, 595]], micro: ['Micro-ondes', 560, 568, 360, 382, 320, [595, 390]], cafe: ['Machine à café', 560, 568, 446, 455, 550, [595, 455]], cave: ['Cave à vin', 560, 568, 446, 460, 550, [595, 455]], frigo: ['Réfrigérateur intégré', 556, 570, 1772, 1785, 550], lv: ['Lave-vaisselle intégré', 598, 606, 818, 870, 550], ll: ['Lave-linge', 605, 700, 855, 1200, 600], sl: ['Sèche-linge', 605, 700, 855, 1200, 620] };
const FRONTS = { '': 'Ouvert', g: 'Porte, charnières à gauche', d: 'Porte, charnières à droite', 2: 'Deux portes', ab: 'Abattant relevable', at: 'Abattant vers le bas', cs: 'Portes coulissantes', fx: 'Panneau fixe' };
// sens d'ouverture possibles d'un appareil encastré, le premier par défaut
const APO = { four: ['b', 'g', 'd'], micro: ['g', 'd', 'b'], cave: ['d', 'g'], ll: ['g', 'd'], sl: ['g', 'd'] }, SENS = { g: 'Charnières à gauche', d: 'Charnières à droite', b: 'Vers le bas', h: 'Vers le haut' };
// réglages d'un élément seul : po = { clé: { m matière, n nom, e épaisseur, y hauteur, h hauteur de tiroir, hd, hy et hp poignée, aj: [gauche, droite, bas, haut, arrière, avant] ajoutés, sup: 1 retiré } }
// sur le meuble pour sa structure, sur chaque case pour son contenu, ses portes et la séparation qui la suit
const mirK = { cg: 'cd', cd: 'cg', fg: 'fd', fd: 'fg', pg: 'pd', pd: 'pg', p0: 'p2', p2: 'p0', p1: 'p3', p3: 'p1', c0: 'c1', c1: 'c0' };
const mirO = po => Object.fromEntries(Object.entries(po).map(([k, v]) => [mirK[k] || k, { ...v, ...(v.aj ? { aj: [v.aj[1], v.aj[0], ...v.aj.slice(2)] } : {}), ...(v.cu ? { cu: mirCu(v.cu) } : {}) }]));
// découpes en miroir : un panneau vu de profil (a = 's') change de face, les autres s'inversent en largeur
const mirCu = cu => Object.fromEntries(Object.entries(cu).map(([j, q]) => [j, { ...q, c: q.c.map(c => q.a === 's' ? { ...c, s: -(c.s || 1) } : Asm.mirC(Asm.O0, c, 0)) }]));
// retourne tout le meuble, gauche et droite échangées
function mirF(f) {
  if (f.kind === 'libre') { const c = Asm.bbx(f.parts).c[0]; for (const p of f.parts) { const m = Asm.mat(p.r); m[0][0] *= -1; m[1][0] *= -1; m[2][0] *= -1; for (let j = 0; j < 3; j++) m[0][j] *= -1; p.p = p.p.map(q => [-q[0], q[1]]).reverse(); if (p.cuts) p.cuts = p.cuts.map(c => Asm.mirC(Asm.O0, c, 0)); p.r = Asm.euler(m); p.c = [2 * c - p.c[0], p.c[1], p.c[2]]; if (p.ex) p.ex = [-p.ex[0], p.ex[1], p.ex[2]] } return }
  const go = n => { if (n.f === 'g' || n.f === 'd') n.f = n.f === 'g' ? 'd' : 'g'; if (n.c === 'app' && APO[n.a || 'four']) { const o = APO[n.a || 'four'].includes(n.o) ? n.o : APO[n.a || 'four'][0]; n.o = { g: 'd', d: 'g' }[o] || o } if (n.k) { n.k.forEach(go); if (n.s === 'c') { const S = n.k.map(q => q.po?.sep), m = n.k.length; n.k.reverse(); n.k.forEach((q, i) => { const v = S[m - 2 - i]; if (v) (q.po ||= {}).sep = v; else if (q.po) delete q.po.sep }) } } if (n.po) n.po = mirO(n.po) };
  if (f.po) { const B = build({ ...f, po: undefined, extra: [] }).parts, N = {}; for (const [a, L] of [['ds', f.sl && f.sr ? [0, 2, 1] : [0, 1]], ...['do', 'pi', 'fo'].map(a => [a, B.filter(p => p.k?.startsWith('|' + a)).map((_, i, A) => A.length - 1 - i)])]) L.forEach((j, i) => { if (f.po[a + j]) N[a + i] = f.po[a + j] }); for (const k in f.po) if (/^(ds|do|pi|fo)\d/.test(k)) delete f.po[k]; f.po = mirO({ ...f.po, ...N }) }
  if (f.tree) go(f.tree); [f.sl, f.sr] = [f.sr, f.sl]; [f.fl, f.fr] = [f.fr, f.fl]; for (const x of f.extra || []) { x.x = r1(f.W - x.x - x.w); if (x.cu) x.cu = mirCu(x.cu) }
}
const cell = (c = 'vide', n = 0, f = '', z = null) => ({ c, n, f, z });
const cols = (k, z = null, f = '') => ({ s: 'c', k, z, f }), rows = (k, z = null, f = '') => ({ s: 'r', k, z, f });
const baseF = o => ({ id: uid(), name: 'Meuble', kind: 'caisson', W: 1200, H: 2000, D: 400, th: 19, back: 'rainure', bt: 8, base: 'plinthe', bh: 80, top: 'entre', wt: 0, ov: 20, sl: null, sr: null, fl: 0, fr: 0, fit: 'applique', gap: 3, ft: 19, dt: 15, hd: 'barre', jn: 'tour', mat: 'blanc', fm: 'chene', tree: cell(), extra: [], ...o });
const TPL = {
  biblio: ['Bibliothèque', () => baseF({ name: 'Bibliothèque', W: 1800, H: 2200, D: 320, mat: 'chene', tree: cols([rows([cell('etageres', 4), cell('vide', 0, '2', 500)]), rows([cell('etageres', 4), cell('vide', 0, '2', 500)])]) })],
  dressing: ['Dressing', () => baseF({ name: 'Dressing', W: 2400, H: 2400, D: 600, mat: 'chene', fm: 'blanc', tree: cols([rows([cell('vide', 0, '', 350), cell('penderie')]), rows([cell('etageres', 3), cell('tiroirs', 4, '', 800)], 600), rows([cell('vide', 0, '', 350), cell('penderie'), cell('penderie')])]) })],
  sousp: ['Placard sous pente', () => baseF({ name: 'Placard sous pente', W: 2700, H: 2300, D: 550, sl: { low: 900, run: 1600 }, mat: 'blanc', fm: 'chene', tree: cols([rows([cell(), cell('tiroirs', 2, '', 560)], 550), cell('etageres', 2, '2', 650), rows([cell('etageres', 1, '', 450), cell('penderie')], null, '2'), cell('etageres', 5, 'd', 450)]) })],
  coul: ['Placard coulissant', () => baseF({ name: 'Placard coulissant', W: 2000, H: 2500, D: 650, top: 'sur', tree: cols([rows([cell('vide', 0, '', 350), cell('penderie')]), cell('etageres', 5, '', 700)], null, 'cs') })],
  tv: ['Meuble TV', () => baseF({ name: 'Meuble TV', W: 1800, H: 480, D: 420, base: 'pieds', bh: 120, top: 'sur', mat: 'noyer', fm: 'noyer', hd: 'aucune', tree: cols([cell('tiroirs', 1), cell('etageres', 1), cell('vide', 0, 'ab')]) })],
  commode: ['Commode', () => baseF({ name: 'Commode', W: 1000, H: 850, D: 480, base: 'pieds', bh: 120, top: 'sur', mat: 'chene', tree: cols([cell('tiroirs', 3), cell('tiroirs', 3)]) })],
  cbas: ['Cuisine, meuble bas', () => baseF({ name: 'Meuble bas cuisine', W: 1800, H: 900, D: 600, bh: 100, top: 'sur', wt: 38, ov: 30, fm: 'mdfve', tree: cols([cell('etageres', 1, 'g', 560), cell('tiroirs', 3), cell('etageres', 1, 'd', 560)]) })],
  chaut: ['Cuisine, meuble haut', () => baseF({ name: 'Meuble haut cuisine', W: 1200, H: 720, D: 350, base: 'sol', fm: 'mdfve', tree: cols([cell('etageres', 2, 'g'), cell('etageres', 2, 'd')]) })],
  vasque: ['Meuble vasque', () => baseF({ name: 'Meuble vasque', W: 900, H: 550, D: 480, base: 'sol', top: 'sur', wt: 20, ov: 10, mat: 'chene', back: 'aucun', tree: cell('tiroirs', 2) })],
  bureau: ['Bureau avec caisson', () => baseF({ name: 'Bureau', W: 1500, H: 750, D: 650, base: 'sol', top: 'sur', wt: 27, ov: 0, mat: 'bouleau', fm: 'bouleau', back: 'aucun', tree: cols([cell('libre'), cell('tiroirs', 3, '', 420)]) })],
  banc: ['Banc coffre', () => baseF({ name: 'Banc coffre', W: 1200, H: 450, D: 400, base: 'plinthe', bh: 60, top: 'sur', mat: 'pin', fm: 'pin', tree: cols([cell('vide', 0, 'ab'), cell('vide', 0, 'ab')]) })],
  table: ['Table', () => baseF({ name: 'Table', kind: 'table', W: 1800, H: 750, D: 900, th: 30, leg: 70, ah: 90, inset: 40, mat: 'chene' })],
  vierge: ['Caisson vide', () => baseF({ name: 'Caisson', W: 800, H: 800, D: 400 })]
};

// découpe d'un polygone par y <= a·x + b
function clipBelow(p, l) {
  const o = [], v = q => l.a * q[0] + l.b - q[1];
  for (let i = 0; i < p.length; i++) {
    const A = p[i], B = p[(i + 1) % p.length], a = v(A), b = v(B);
    if (a >= -1e-6) o.push(A);
    if ((a > 1e-6 && b < -1e-6) || (a < -1e-6 && b > 1e-6)) { const t = a / (a - b); o.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]) }
  } return o;
}
const R = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circleP = (x, y, r) => Array.from({ length: 28 }, (_, i) => [x + r * Math.cos(i / 14 * Math.PI), y + r * Math.sin(i / 14 * Math.PI)]);
const bb = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) } };
function slopes(f, H = f.H) { const L = [{ a: 0, b: H }]; if (f.sl && f.kind === 'caisson') L.push({ a: (H - f.sl.low) / f.sl.run, b: f.sl.low }); if (f.sr && f.kind === 'caisson') { const a = (H - f.sr.low) / f.sr.run; L.push({ a: -a, b: f.sr.low + a * f.W }) } return L }
const offL = (L, o) => L.map(l => ({ a: l.a, b: l.b - o * Math.hypot(1, l.a) }));
const ceilY = (L, x) => Math.min(...L.map(l => l.a * x + l.b));
function maxCeil(L, x0, x1) { let m = Math.max(ceilY(L, x0), ceilY(L, x1)); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].a !== L[j].a) { const x = (L[j].b - L[i].b) / (L[i].a - L[j].a); if (x > x0 && x < x1) m = Math.max(m, ceilY(L, x)) } return m }
const clipL = (p, L) => L.reduce((q, l) => q.length ? clipBelow(q, l) : q, p);

// poignées : posées (barre, bouton), creusées dans la façade (rj, rf, rb), profilé alu (prof), sans rien qui dépasse (push), ou aucune
// f.hd pour tout le meuble, po[clé].hd pour une façade ; f.hp et po[clé].hp = { h hauteur, d profondeur, o retrait, pp côté d'une porte, pt côté d'un tiroir }
const HDS = { barre: 'Barre', bouton: 'Bouton', rj: 'Rainurée en J, dans le chant', rf: 'Rainure dans la façade', rb: 'Chant biseauté derrière', prof: 'Profilé alu sur le chant', push: 'Sans poignée, on pousse (push)', aucune: 'Sans' }, HDG = ['rj', 'rf', 'rb', 'prof'];
const hdOf = (f, u) => { const h = u?.hd || f.hd; return HDS[h] ? h : 'barre' };
// quincaillerie d'ouverture à poser avec une série de façades : L pièces déco de ces façades, pu nombre de loquets
const hdRows = (L, pu) => { const n = t => L.filter(p => p.n === t).length, a = n('Poignée'), b = n('Profilé poignée'); return [...(a ? [{ n: 'Poignée ou bouton', i: 'poi', q: a }] : []), ...(b ? [{ n: 'Profilé poignée alu', i: 'poi', q: b }] : []), ...(pu ? [{ n: 'Loquet ou dispositif à pression (push)', i: 'poi', q: pu }] : [])] }, pushN = (B, L) => { const K = new Set(L.map(p => p.k)); return B.parts.filter(p => p.n === 'Poussoir' && K.has(p.k)).length };
// cotes d'une prise de main creusée, tenues dans l'épaisseur e de la façade
function hpOf(f, u, e) { const hd = hdOf(f, u), v = { ...f.hp, ...u?.hp }, n = (k, d, a, b) => r1(clamp(v[k] > 0 ? +v[k] : d, a, Math.max(a, b))); return hd === 'rj' ? { h: n('h', 18, 8, 60), d: n('d', e - 5, 5, e - 3) } : hd === 'rf' ? { h: n('h', 20, 8, 80), d: n('d', Math.min(12, e - 6), 3, e - 4), o: n('o', 30, 5, 200) } : hd === 'rb' ? { h: n('h', Math.min(13, e - 5), 4, e - 3), o: n('o', 20, 5, 60) } : hd === 'prof' ? { h: n('h', 18, 8, 40) } : {} }
// découpes de la prise de main, dans le repère du panneau r ; G.s : bord qui s'ouvre (t haut, b bas, l gauche, r droite)
function gripCuts(r, G) {
  if (r.r.some(Boolean)) return []; const b = bb(r.p), v = G.s === 'l' || G.s === 'r', m = G.s === 't' || G.s === 'r' ? 1 : -1, sq = r.p.length === 4, top = v || sq || m < 0 ? (v ? (m > 0 ? b.x1 : b.x0) : m > 0 ? b.y1 : b.y0) : Math.min(...r.p.filter(q => q[1] > (b.y0 + b.y1) / 2).map(q => q[1])), e = G.e, hd = G.hd === 'rj' && !sq && !v ? 'rf' : G.hd, q = hd === G.hd ? G.q : { h: 20, d: Math.min(12, e - 6), o: 20 };
  const K = (i, o, h, d, nm, x = {}) => { const c = top - m * (o + h / 2); return { id: 'au' + i, au: 1, nm, k: 'rect', fl: 1, x: v ? r1(c) : 0, y: v ? 0 : r1(c), w: r1(v ? b.y1 - b.y0 : b.x1 - b.x0), h, ...(v ? { a: 90 } : {}), d, s: 1, u: 'autre', ...x } };
  if (hd === 'rj') { const l = Math.min(5, q.d - 3), g = Math.max(8, r1(q.h * .7)); return [K(0, 0, q.h, q.d, 'Prise de main, ouverture'), ...(l > 1 ? [K(1, q.h, g, q.d, 'Prise de main, creux derrière la lèvre', { dz: l })] : [])] }
  if (hd === 'rf') return [K(0, q.o, q.h, q.d, 'Prise de main, rainure')];
  if (hd === 'rb') { const a = v ? [top, b.y0] : [b.x0, top], z = v ? [top, b.y1] : [b.x1, top]; return [{ id: 'au0', au: 1, nm: 'Prise de main, chant biseauté', k: 'chant', E: [{ a, b: z, m: [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2], n: v ? [m, 0] : [0, m] }], w: q.h, f: 0, s: -1 }] } return [];
}

function sizes(node, total, t) {                                                 // dimensions libres des enfants d'une division
  const n = node.k.length, clear = total - (n - 1) * t, fx = node.k.map(k => k.z), au = fx.filter(v => !v).length; let sf = fx.reduce((a, v) => a + (v || 0), 0);
  const mn = 40; let sc = 1;
  if (!au) sc = clear / sf; else if (clear - sf < au * mn) sc = Math.max(.01, (clear - au * mn) / sf);
  const rest = au ? (clear - sf * sc) / au : 0;
  return fx.map(v => v ? v * sc : rest);
}

// étire un élément : un contour droit suit ses quatre côtés, un contour en pente garde sa forme et ne change que par le bas et en profondeur
const adj = (p, z0, z1, a) => { const b = bb(p), sq = p.length === 4 && p.every(q => (Math.abs(q[0] - b.x0) < .01 || Math.abs(q[0] - b.x1) < .01) && (Math.abs(q[1] - b.y0) < .01 || Math.abs(q[1] - b.y1) < .01)), W = b.x1 - b.x0, H = b.y1 - b.y0, l = sq ? Math.max(a[0], 5 - W) : 0, r = sq ? Math.max(a[1], 5 - W - l) : 0, d = Math.max(a[2], 5 - H), h = sq ? Math.max(a[3], 5 - H - d) : 0, k = Math.max(a[4], 3 - (z1 - z0)); return [p.map(q => [q[0] + (Math.abs(q[0] - b.x0) < .01 ? -l : Math.abs(q[0] - b.x1) < .01 ? r : 0), q[1] + (Math.abs(q[1] - b.y0) < .01 ? -d : Math.abs(q[1] - b.y1) < .01 ? h : 0)]), z0 - k, z1 + Math.max(a[5], 3 - (z1 - z0) - k)] };
function reDim(o, p, z0, z1, q) { const b = bb(p), c = bb(q[0]), A = [b.x1 - b.x0, b.y1 - b.y0, z1 - z0], B = [c.x1 - c.x0, c.y1 - c.y0, q[2] - q[1]], n = {}, seen = []; for (const k of ['L', 'l', 'e']) if (o[k] !== undefined) { const i = [0, 1, 2].filter(i => !seen.includes(i)).sort((i, j) => Math.abs(A[i] - o[k]) - Math.abs(A[j] - o[k]))[0]; seen.push(i); n[k] = r1(B[i]) } return n }
// ----- pieds réglables sous les pièces qui touchent le sol : f.vp = { h hauteur, t:'ins'|'equ'|'pat', d:'M6'|'M8'|'M10', n en plus par longueur } -----
const VPT = { ins: ['Vérin vissé dans un insert', 'Percez sous la pièce, vissez l’insert puis le pied.'], equ: ['Vérin sur équerre', 'Se visse contre la pièce, sans percer dessous.'], pat: ['Patin fixe', 'Se cloue ou se visse, sans réglage.'] }, VPD = { M6: [8.5, 13], M8: [11, 16], M10: [13, 20] };
const FEET = 12;                                                                // un pied réglable rattrape cet écart entre deux pièces du bas ; au-delà, la pièce n'est plus posée au sol
function feet(f, parts, h) {
  const v = f.vp; if (!v || !(h > 0)) return null; const G = parts.filter(p => !p.deco && !/^\|pi/.test(p.k || '')).map(p => { const b = bb(p.poly); return { p, a: [b.x0, p.z0], b: [b.x1, p.z1], y: b.y0, h: b.y1 - b.y0 } }).filter(q => q.y >= 2.9 && q.y < h + FEET), D = q => [q.b[0] - q.a[0], q.b[1] - q.a[1]], big = q => Math.min(...D(q)) > 120, B = G.filter(big), o = [], ok = q => !B.some(w => w !== q && [0, 1].every(k => Math.min(q.b[k], w.b[k]) - Math.max(q.a[k], w.a[k]) > -2)), T = VPT[v.t] ? v.t : 'ins', d = VPD[v.d] ? v.d : 'M8';
  const put = (q, x, z) => { if (o.some(e => Math.hypot(e.x - x, e.z - z) < 45)) return; const w = Math.min(...D(q)), sl = parts.find(p => p === q.p); o.push({ p: sl, x: r1(x), y: r1(q.y), z: r1(z), h: r1(q.y), t: T, d, o: VPD[d][0], pr: VPD[d][1], w }) }, at = (a, b, e, l = 800) => { const L = b - a; if (L < 130) return [(a + b) / 2]; const n = Math.max(2, Math.ceil((L - 2 * e) / l) + 1); return Array.from({ length: n }, (_, i) => a + e + (L - 2 * e) * i / (n - 1)) };
  for (const q of G) { const [w, z] = D(q), m = Math.min(w, z); if (big(q)) for (const x of at(q.a[0], q.b[0], 45)) for (const y of at(q.a[1], q.b[1], 45)) put(q, x, y); else if (!ok(q) || m < 9) continue; else if (Math.max(w, z) < 130) put(q, (q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2); else if (w >= z) for (const x of at(q.a[0], q.b[0], 45)) put(q, x, (q.a[1] + q.b[1]) / 2); else for (const y of at(q.a[1], q.b[1], 45)) put(q, (q.a[0] + q.b[0]) / 2, y) }
  for (const e of o) for (const [w, a, b] of T === 'pat' ? [[24, 0, e.h]] : [[30, 0, Math.min(7, e.h * .4)], [8, Math.min(7, e.h * .4), e.h]]) parts.push({ n: 'Pied réglable', deco: 1, metal: 1, rd: 1, poly: R(e.x - w / 2, e.x + w / 2, a, b), z0: e.z - w / 2, z1: e.z + w / 2, cat: 'pied', k: '|ft' }); return o;
}
function build(f) {
  if (f.kind === 'libre') return Asm.buildA(f);
  const parts = [], cells = [], splits = [], hw = { ch: 0, coul: {}, taq: 0, poi: 0, tringle: [], pieds: 0, verin: 0, rail: 0 }, warn = [];
  const ov = (h, k) => h?.po?.[k] || {}, T_ = (h, k, d = f.th) => clamp(+ov(h, k).e || d, 3, 120), key = (path, k) => path.join('.') + '|' + k;
  const P = (n, or, poly, z0, z1, o = {}, u) => {
    if (u) { if (u.sup) return null; if (u.m) o = { ...o, m: u.m }; if (u.n) n = u.n; if (u.aj) { const q = adj(poly, z0, z1, u.aj); if (o.L !== undefined) o = { ...o, ...reDim(o, poly, z0, z1, q) }; [poly, z0, z1] = q } }
    poly = poly.filter((q, i) => { const b = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - b[0], q[1] - b[1]) > .05 }); if (poly.length < 3) return null;
    const b = bb(poly), w = b.x1 - b.x0, h = b.y1 - b.y0, d = z1 - z0; if (w < .5 || h < .5 || d < .5) return null;
    const [L, l, e] = or === 'v' ? [h, d, w] : or === 'h' ? [w, d, h] : or === 'hs' ? [o.len, d, f.th] : [h, w, d];
    const biais = or === 'hs' || poly.length !== 4 || poly.some((q, i) => { const r = poly[(i + 1) % 4]; return Math.abs(q[0] - r[0]) > .1 && Math.abs(q[1] - r[1]) > .1 });
    const p = { n, or, poly, z0, z1, L: r1(L), l: r1(l), e: r1(e), m: f.mat, ch: '', cat: 'corps', biais, ...o }; if (u?.cu) p.cu = u.cu; parts.push(p); return p;
  };
  // découpes faites sur un élément : cu = { numéro de la pièce dans l'élément : { c: découpes, z: taille du panneau quand on les a faites } }
  const fin = () => {
    let off; const N = {}; for (const p of parts) { if (p.deco || !p.k) continue; const j = N[p.k] = (N[p.k] ?? -1) + 1, q = p.cu?.[j], G = p.au; delete p.cu; delete p.au; if (!q?.c?.length && !G) continue; const r = Asm.fromB(p, p.k + '#' + j), z = Asm.dims(r), A = G ? gripCuts(r, G) : []; if (!A.length && !q?.c?.length) continue; r.par = 1; r.cuts = [...A, ...(q?.c?.length ? Asm.fitCuts(q.c, q.z || z, z) : [])]; p.ref = r; p.dc = r.cuts.map(c => Asm.cutText(r, c)); p.dk = JSON.stringify(r.cuts.map(({ id, ...c }) => c)); if (p.or === 'f') { const O = Asm.outline(r, 0, 1, 2); p.o2 = O; if (O.h) p.hl = O.h } off = [0, 0, 0] }
    const vp = feet(f, parts, f.base === 'pieds' ? Math.max(+f.bh, 0) : +f.vp?.h || 0); return { f, ...(vp ? { vp } : {}), parts, cells, splits, hw, warn, ...(off ? { off } : {}) };
  };
  if (f.kind === 'table') {
    const t = f.th, g = f.leg, i = f.inset || 0;
    P('Plateau', 'h', R(0, f.W, f.H - t, f.H), 0, f.D, { ch: '4 côtés', cat: 'plateau', k: '|pl' }, ov(f, 'pl')); let np = 0, nt = 0;
    for (const x of [i, f.W - i - g]) for (const z of [i, f.D - i - g]) P('Pied', 'v', R(x, x + g, +f.vp?.h || 0, f.H - t), z, z + g, { cat: 'pied', k: '|p' + np }, ov(f, 'p' + np++));
    if (f.ah) { const a = 22; for (const z of [i + 8, f.D - i - 8 - a]) P('Traverse longue', 'f', R(i + g, f.W - i - g, f.H - t - f.ah, f.H - t), z, z + a, { L: f.W - 2 * (i + g), l: f.ah, cat: 'corps', k: '|l' + nt }, ov(f, 'l' + nt++)); nt = 0; for (const x of [i + 8, f.W - i - 8 - a]) P('Traverse courte', 'h', R(x, x + a, f.H - t - f.ah, f.H - t), i + g, f.D - i - g, { L: f.D - 2 * (i + g), l: f.ah, e: a, k: '|c' + nt }, ov(f, 'c' + nt++)) }
    extras(); return fin();
  }
  const t = f.th, tl = T_(f, 'cg'), tr = T_(f, 'cd'), tt = T_(f, ['ds0', 'ds1', 'ds2'].find(k => ov(f, k).e) || 'ds0'), tb = T_(f, ['do0', 'do1', 'do2', 'do3', 'do4', 'do5'].find(k => ov(f, k).e) || 'do0'), sT = n => n.k.slice(0, -1).map(k => T_(k, 'sep')), sM = n => n.k.length > 1 ? sT(n).reduce((a, v) => a + v, 0) / (n.k.length - 1) : t;
  const slope = !!(f.sl || f.sr), over = slope || f.top === 'sur', wt = slope ? 0 : +f.wt || 0, Lo = offL(slopes(f), wt), Li = offL(Lo, tt);
  const X0 = +f.fl || 0, X1 = f.W - (+f.fr || 0), vh = f.vp && f.base !== 'pieds' ? +f.vp.h || 0 : 0, yb = f.base === 'sol' ? vh : Math.max(+f.bh, vh), y0 = f.base === 'pieds' ? yb : vh;
  const hasOv = n => (n.f && n.f !== 'cs') || (!n.s && n.c === 'app' && !!APP[n.a || 'four']?.[6]) || (!n.s && n.c === 'tiroirs') || (n.k || []).some(hasOv);
  const ap = f.fit === 'applique' && hasOv(f.tree), cd = f.D - (ap ? f.ft + 2 : 0);
  // côtés
  const side = (x, k) => P('Côté', 'v', clipL(R(x, x + T_(f, k), y0, 1e5), over ? Li : Lo), 0, cd, { ch: '1 L', k: '|' + k }, ov(f, k));
  side(X0, 'cg'); side(X1 - tr, 'cd');
  // dessus : une pièce par pan
  const seq = [f.sl && 1, 0, f.sr && (f.sl ? 2 : 1)].filter(v => v !== null && v !== undefined && v !== false).map(Number), xi = (L, i, j) => (L[j].b - L[i].b) / (L[i].a - L[j].a);
  if (seq.length === 3 && xi(Lo, 1, 2) <= Lo[1].a ? false : seq.length === 3 && xi(Lo, 1, 0) >= xi(Lo, 0, 2)) seq.splice(1, 1);
  const xa = over ? X0 : X0 + tl, xb = over ? X1 : X1 - tr;
  seq.forEach((k, i) => {
    const o0 = i ? xi(Lo, seq[i - 1], k) : xa, o1 = i < seq.length - 1 ? xi(Lo, k, seq[i + 1]) : xb, n0 = i ? xi(Li, seq[i - 1], k) : xa, n1 = i < seq.length - 1 ? xi(Li, k, seq[i + 1]) : xb;
    if (o1 - o0 < 1) return; const y = (L, x) => L[k].a * x + L[k].b, inc = Lo[k].a !== 0;
    P(inc ? 'Dessus incliné' : 'Dessus', inc ? 'hs' : 'h', [[n0, y(Li, n0)], [n1, y(Li, n1)], [o1, y(Lo, o1)], [o0, y(Lo, o0)]], 0, cd, { ch: '1 L', len: Math.max(Math.hypot(o1 - o0, y(Lo, o1) - y(Lo, o0)), Math.hypot(n1 - n0, y(Li, n1) - y(Li, n0))), k: '|ds' + k }, ov(f, 'ds' + k));
  });
  if (wt) P('Plan de travail', 'h', R(0, f.W, f.H - wt, f.H), 0, f.D + (+f.ov || 0), { ch: '1 L', cat: 'plateau', m: f.wm || f.mat, k: '|pt' }, ov(f, 'pt'));
  // dessous, socle, pieds
  const bz = f.back === 'applique' ? +f.bt : 0, bi = f.back === 'rainure' ? 10 + +f.bt : bz;
  const rc = f.tree.s === 'c' ? f.tree.k : [], ws = rc.length ? sizes(f.tree, X1 - X0 - tl - tr, sM(f.tree)) : [], lib = n => n?.c === 'libre' && !n.s; let run = null, px = X0 + tl, nu = 0;
  const under = (a, b) => { P('Dessous', 'h', clipL(R(a, b, yb, yb + tb), Li), 0, cd, { ch: '1 L', k: '|do' + nu }, ov(f, 'do' + nu)); if (f.base === 'plinthe') P('Plinthe', 'f', R(a, b, vh, yb), cd - 40 - t, cd - 40, { L: r1(b - a), l: r1(yb - vh), k: '|pi' + nu }, ov(f, 'pi' + nu)); nu++ };
  if (!rc.some(lib)) under(X0 + tl, X1 - tr); else rc.forEach((n, i) => { if (!lib(n)) run ??= px; const e = px + ws[i]; if (run !== null && (lib(rc[i + 1]) || i === rc.length - 1) && !lib(n)) { under(run, e); run = null } px = e + T_(n, 'sep') });
  if (f.base === 'pieds' && !f.vp) { const n = Math.max(2, Math.ceil((X1 - X0) / 900) + 1); hw.pieds = n * 2; for (let i = 0; i < n; i++) for (const z of [40, cd - 80]) parts.push({ n: 'Pied', deco: 1, metal: 1, poly: R(X0 + 40 + i * (X1 - X0 - 120) / (n - 1), X0 + 80 + i * (X1 - X0 - 120) / (n - 1), 0, yb), z0: z, z1: z + 40, cat: 'pied', k: '|ft' }) }
  if (f.back === 'applique') P('Fond', 'f', clipL(R(X0, X1, y0, 1e5), Lo), 0, bz, { cat: 'fond', m: f.mat, k: '|fo0' }, ov(f, 'fo0'));
  if (f.fl) P('Fileur gauche', 'f', clipL(R(0, X0, y0, 1e5), Lo), cd - t, cd, { ch: '1 L', k: '|fg' }, ov(f, 'fg'));
  if (f.fr) P('Fileur droit', 'f', clipL(R(X1, f.W, y0, 1e5), Lo), cd - t, cd, { ch: '1 L', k: '|fd' }, ov(f, 'fd'));

  const g2 = f.gap / 2, inset = f.fit === 'encastre';
  // prise de main d'une façade : bord d'ouverture, cotes, et ce qu'elle retire à la façade
  const grip = (u, s, tr) => { const hd = hdOf(f, u), e = u.e || f.ft, v = { ...f.hp, ...u.hp }, p = tr ? v.pt : v.pp; if (tr ? p === 'b' : p === 'h' || p === 'b') s = p === 'h' ? 't' : 'b'; const q = hpOf(f, u, e), G = { hd, s, e, q, o: hd === 'rb' ? q.o : hd === 'prof' ? 3 : 0 }; if (/^r[jfb]$/.test(hd)) { G.au = { hd, s, e, q }; if (e < 18) warn.push(`Prise de main creusée dans une façade de ${fr(e)} mm : il reste peu de bois, prenez au moins 18 mm.`) } return G };
  const trim = (r, G, k = 1) => { const o = G.o * k; return !o ? r : { ...r, ...(G.s === 'l' ? { x0: r.x0 + o } : G.s === 'r' ? { x1: r.x1 - o } : G.s === 'b' ? { y0: r.y0 + o } : { y1: Math.min(r.y1, maxCeil(r.L, r.x0, r.x1)) - o }) } };
  // profilé alu ou poussoir, selon la poignée choisie ; b : façade finie
  const noKnob = (G, b, z, mv, k, tr) => {
    const { s, q } = G, vt = s === 'l' || s === 'r', B_ = (n, x0, x1, y0, y1, z0, z1, o) => parts.push({ n, deco: 1, metal: 1, poly: R(x0, x1, y0, y1), z0, z1, cat: 'facade', k, ...o });
    if (G.hd === 'prof') { const l = r1(vt ? b.y1 - b.y0 : b.x1 - b.x0), a = (n, u, v, z0, z1) => { const e = s === 'l' ? [b.x0 - v, b.x0 - u] : s === 'r' ? [b.x1 + u, b.x1 + v] : s === 'b' ? [b.y0 - v, b.y0 - u] : [b.y1 + u, b.y1 + v]; vt ? B_(n, e[0], e[1], b.y0, b.y1, z0, z1, { mv }) : B_(n, b.x0, b.x1, e[0], e[1], z0, z1, { mv }) }; (hw.pfl ||= []).push(l); a('Profilé poignée', 0, 2, z[0] + 2, z[1] + q.h); a('Profilé poignée, retour', -12, 0, z[1] + q.h - 2, z[1] + q.h) }
    if (G.hd === 'push') { (hw.push ||= { p: 0, t: 0 })[tr ? 't' : 'p']++; const zf = z[0] - 2.5; if (tr) { const x = (b.x0 + b.x1) / 2; B_('Poussoir de tiroir', x - 20, x + 20, tr.y - 12, tr.y - 3, zf - 45, zf) } else { const x = s === 'r' ? b.x1 - 60 : s === 'l' ? b.x0 + 60 : (b.x0 + b.x1) / 2, y = s === 'b' ? b.y0 + 30 : Math.min(b.y1, ceilY(slopes(f), x)) - 34; B_('Poussoir', x - 20, x + 20, y - 6, y + 6, zf - 45, zf) } }
  };
  const handle = (x, y, vert, z, mv, k, u = {}) => {
    const hd = hdOf(f, u); if (hd !== 'barre' && hd !== 'bouton') return; hw.poi++; const l = hd === 'bouton' ? 24 : 140, w = hd === 'bouton' ? 24 : 10;
    parts.push({ n: 'Poignée', deco: 1, metal: 1, poly: vert ? R(x - w / 2, x + w / 2, y - l / 2, y + l / 2) : R(x - l / 2, x + l / 2, y - w / 2, y + w / 2), z0: z + (hd === 'bouton' ? 0 : 12), z1: z + 26, cat: 'facade', mv, k });
  };
  // façade d'une case : rectangle recouvrant (applique) ou en retrait (encastré)
  const fRect = (r, e, ins) => ins ? { x0: r.x0 + f.gap, x1: r.x1 - f.gap, y0: r.y0 + f.gap, y1: r.y1 - f.gap, L: offL(Li, f.gap) } : { x0: r.x0 - (e.l ? e.l - g2 : e.L / 2 - g2), x1: r.x1 + (e.r ? e.r - g2 : e.R / 2 - g2), y0: r.y0 - (e.b ? e.b - g2 : e.B / 2 - g2), y1: r.y1 + (e.t ? 1e4 : e.T / 2 - g2), L: offL(Lo, g2) };
  const fz = (ins, zf, e = f.ft) => ins ? [zf - e, zf] : [cd + 2, cd + 2 + e];
  const panel = (n, r, z, mv, k, u, G) => { if (G) r = trim(r, G, G.k); const p = clipL(R(r.x0, r.x1, r.y0, Math.min(r.y1, 1e5)), r.L); const q = p.length > 2 && P(n, 'f', p, z[0], z[1], { m: f.fm, ch: '4 côtés', cat: 'facade', mv, k, ...(G?.au ? { au: G.au } : {}) }, u); return q && bb(q.poly) };
  const door = (r, zz, s, nd, kk, path) => {
    const u = ov(nd, kk), k = key(path, kk), z = zz(u.e), G = grip(u, s === 'g' ? 'r' : 'l'); if (kk !== 'p' && (G.s === 'l' || G.s === 'r')) G.k = .5;
    const mv = { t: 'p', x: s === 'g' ? r.x0 : r.x1, z: z[1], d: s === 'g' ? -1 : 1 }, b = panel('Porte', r, z, mv, k, u, G); if (!b) return; if (u.aj) mv.x = s === 'g' ? b.x0 : b.x1; const h = b.y1 - b.y0, w = b.x1 - b.x0;
    hw.ch += h < 900 ? 2 : h < 1600 ? 3 : h < 2000 ? 4 : 5; if (w > 620) warn.push(`Porte de ${fr(w)} mm de large : au-delà de 600 mm, préférez deux portes.`); if (h > 2400) warn.push(`Porte de ${fr(h)} mm de haut : prévoir un raidisseur.`);
    const hx = s === 'g' ? b.x1 - 40 : b.x0 + 40, top = ceilY(r.L, hx), hi = yb + h / 2 > 1100 && b.y0 > 1000; const ym = Math.max(b.y0 + 111, Math.min(top, b.y1) - 110); handle(hx, u.hy ? clamp(b.y0 + u.hy, b.y0 + 75, Math.max(b.y0 + 76, Math.min(top, b.y1) - 75)) : hi ? b.y0 + 110 : clamp(1050, b.y0 + 110, ym), true, z[1], mv, k, u); noKnob(G, b, z, mv, k);
  };
  const drawers = (r, e, n, ins, zf, hidden, nd, path) => {
    const q = fRect(r, e, ins), top = Math.min(q.y1, maxCeil(q.L, q.x0, q.x1)), HS = Array.from({ length: n }, (_, i) => ov(nd, 't' + i).h).some(v => v > 0) ? sizes({ k: Array.from({ length: n }, (_, i) => ({ z: ov(nd, 't' + i).h })) }, top - q.y0, f.gap) : Array(n).fill((top - q.y0 - (n - 1) * f.gap) / n);
    Object.assign(cells.at(-1), { hs: HS, fy: q.y0, fx: [q.x0, q.x1] }); if (HS.some(H => H < 60)) warn.push('Tiroirs de moins de 60 mm de haut.'); let yt = q.y0;
    for (let i = 0; i < n; i++) {
      const u = ov(nd, 't' + i), v = ov(nd, 'b' + i), k = key(path, 't' + i), z = fz(ins, zf, u.e), H = HS[i], y = HS.every(v => v === H) ? q.y0 + i * (H + f.gap) : yt; yt += H + f.gap; const lx = Math.min(700, Math.floor((zf - (ins ? u.e || f.ft : 0) - bi - 10) / 50) * 50), ln = v.ln > 0 ? Math.min(v.ln, lx) : lx, mv = { t: 't', d: Math.max(0, ln * .7) }, G = grip(u, 't', 1), b = panel('Façade de tiroir', { x0: q.x0, x1: q.x1, y0: y, y1: y + H, L: q.L }, z, mv, k, u, G); if (!b) continue;
      if (b.x0 > r.x0 + 3 && !u.aj || clipL(R(b.x0, b.x1, y, y + H), q.L).length !== 4 || b.y1 < y + H - (G.s === 't' ? G.o : 0) - 1 && !u.aj) warn.push('Un tiroir touche la pente : son caisson est réduit à la hauteur utile.');
      const bx0 = r.x0 + 13, bx1 = r.x1 - 13, by = Math.max(y, r.y0) + 15, hx = Math.min(H - 45, 250, Math.min(ceilY(Li, bx0), ceilY(Li, bx1)) - by - 20, y + H + 5 - by, r.y1 - by), hh = v.h > 0 ? Math.min(v.h, hx) : hx, d = clamp(+v.e || f.dt, 5, 40), zb = z[0], za = zb - ln;
      if (ln < 200 || hh < 40 || bx1 - bx0 < 100) { warn.push('Un tiroir n’a pas la place pour un caisson.'); continue }
      const o = { cat: 'tiroir', mv, m: v.m || 'bouleau', ch: '1 L', k: key(path, 'b' + i) };
      P('Tiroir, côté', 'v', R(bx0, bx0 + d, by, by + hh), za, zb, { ...o, L: ln, l: r1(hh) }); P('Tiroir, côté', 'v', R(bx1 - d, bx1, by, by + hh), za, zb, { ...o, L: ln, l: r1(hh) });
      for (const s of [za, zb - d]) P('Tiroir, avant et arrière', 'f', R(bx0 + d, bx1 - d, by + 12, by + hh), s, s + d, { ...o, L: r1(bx1 - bx0 - 2 * d), l: r1(hh - 12) });
      P('Tiroir, fond', 'h', R(bx0 + d - 6, bx1 - d + 6, by + 4, by + 12), za, zb, { ...o, ch: '' });
      hw.coul[ln] = (hw.coul[ln] || 0) + 1; const cw = (b.x1 - b.x0); if (!hidden) handle((b.x0 + b.x1) / 2, Math.min(b.y1, ceilY(q.L, (b.x0 + b.x1) / 2)) - Math.min(45, H / 2), false, z[1], mv, k, u); if (!hidden) noKnob(G, b, z, mv, k, { y: by }); if (cw > 1000) warn.push(`Tiroir de ${fr(cw)} mm de large : prévoir des coulisses renforcées.`);
    }
  };
  (function lay(n, r, e, zf, cov, path) {
    r = { ...r, y1: Math.min(r.y1, maxCeil(Li, r.x0, r.x1)) };
    const poly = clipL(R(r.x0, r.x1, r.y0, r.y1), Li); cells.push({ node: n, path, ...r, poly, leaf: !n.s, cov });
    const w = r.x1 - r.x0; let c2 = cov;
    if (n.f && !cov) {
      const cs = n.f === 'cs', ins = inset || cs, q = fRect(r, e, ins), zz = x => fz(ins, zf, x), m = (q.x0 + q.x1) / 2, uA = ov(n, 'p'), kA = key(path, 'p'), fe = Math.max(...['p', 'pg', 'pd'].map(k => +ov(n, k).e || 0)) || f.ft; c2 = true;
      if (n.f === 'g' || n.f === 'd') door(q, zz, n.f, n, 'p', path);
      else if (n.f === '2') { door({ ...q, x1: m - g2 }, zz, 'g', n, 'pg', path); door({ ...q, x0: m + g2 }, zz, 'd', n, 'pd', path) }
      else if (n.f === 'fx') panel('Panneau fixe', q, zz(uA.e), undefined, kA, uA);
      else if (n.f === 'ab') { const z = zz(uA.e), mv = { t: 'a', z: z[1] }, G = grip(uA, 'b'), b = panel('Abattant', q, z, mv, kA, uA, G); if (b) { mv.y = b.y1; hw.ch += 2; hw.verin += 2; handle((b.x0 + b.x1) / 2, b.y0 + 40, false, z[1], mv, kA, uA); noKnob(G, b, z, mv, kA) } }
      else if (n.f === 'at') { const z = zz(uA.e), mv = { t: 'b', z: z[1] }, G = grip(uA, 't'), b = panel('Abattant', q, z, mv, kA, uA, G); if (b) { mv.y = b.y0; hw.ch += 2; hw.verin += 2; handle((b.x0 + b.x1) / 2, b.y1 - 40, false, z[1], mv, kA, uA); noKnob(G, b, z, mv, kA) } }
      else if (cs) { const k = Math.max(2, Math.ceil(w / 1100)), pw = (q.x1 - q.x0 + (k - 1) * 30) / k; for (let i = 0; i < k; i++) { const zc = i % 2 ? [zf - 2 * f.ft - 12, zf - f.ft - 12] : [zf - f.ft, zf], kc = 'pc' + i, x = q.x0 + i * (pw - 30); panel('Porte coulissante', { ...q, x0: x, x1: x + pw }, zc, { t: 's', d: (i ? -1 : 1) * (pw - 30) }, key(path, kc), ov(n, kc)) } hw.rail += w }
      if (ins) zf -= cs ? 2 * f.ft + 20 : fe + 2;
    }
    if (n.s) {
      const v = n.s === 'c', tot = v ? w : r.y1 - r.y0, TS = sT(n), sz = sizes(n, tot, sM(n)), m = sz.length; let p = v ? r.x0 : r.y1;
      n.k.forEach((k, i) => {
        const q = v ? { ...r, x0: p, x1: p + sz[i], y1: e.t ? 1e5 : r.y1, y0: n === f.tree && lib(k) ? y0 : r.y0 } : { ...r, y1: p, y0: p - sz[i] };
        if (!v && i === 0) q.y1 = r.y1;
        const a = i ? TS[i - 1] : 0, b = i < m - 1 ? TS[i] : 0, t = TS[i];
        lay(k, q, v ? { ...e, l: i ? 0 : e.l, r: b ? 0 : e.r, L: a || e.L, R: b || e.R } : { ...e, t: i ? 0 : e.t, b: b ? 0 : e.b, T: a || e.T, B: b || e.B }, zf, c2, path.concat(i));
        p += (v ? 1 : -1) * sz[i];
        if (i < m - 1) {
          if (v) P('Séparation', 'v', clipL(R(p, p + t, n === f.tree && (lib(k) || lib(n.k[i + 1])) ? y0 : r.y0, r.y1 + 1e3 > 1e5 ? 1e5 : (e.t ? 1e5 : r.y1)), Li), bi, zf, { ch: '1 L', k: key(path.concat(i), 'sep') }, ov(k, 'sep')); else P('Traverse horizontale', 'h', clipL(R(r.x0, r.x1, p - t, p), Li), bi, zf, { ch: '1 L', k: key(path.concat(i), 'sep') }, ov(k, 'sep'));
          splits.push({ node: n, i, v, pos: v ? p + t / 2 : p - t / 2, a: v ? r.y0 : r.x0, b: v ? r.y1 : r.x1, sz, path }); p += (v ? 1 : -1) * t;
        }
      }); return;
    }
    if (n.c === 'tiroirs') { drawers(r, e, Math.max(1, n.n || 1), inset || c2, zf - (c2 && !inset ? 5 : 0), c2, n, path); return }      // derrière une porte, les façades de tiroir sont en retrait
    if (n.c === 'etageres') {
      const h = (r.y1 - r.y0 - n.n * t) / (n.n + 1), U = Array.from({ length: n.n }, (_, i) => ov(n, 'e' + i)), E = U.map(u => clamp(+u.e || t, 3, 120)), Y = U.map((u, i) => u.y >= 0 ? r.y0 + u.y : r.y0 + (i + 1) * h + i * t);
      if (U.some(u => u.y >= 0 || u.e)) { let a = r.y0; Y.forEach((y, i) => { Y[i] = Math.max(y, a); a = Y[i] + E[i] }); a = r.y1; for (let i = n.n - 1; i >= 0; i--) { Y[i] = Math.min(Y[i], a - E[i]); a = Y[i] } }      // les étagères gardent leur ordre et restent dans la case
      for (let i = 0; i < n.n; i++) { const t = E[i], y = Y[i], q = clipL(R(r.x0 + 1, r.x1 - 1, y, y + t), Li); if (q.length < 3 || bb(q).x1 - bb(q).x0 < 60) continue; P('Étagère réglable', 'h', q, bi, zf - (c2 ? 20 : 5), { ch: '1 L', cat: 'etagere', k: key(path, 'e' + i) }, U[i]); hw.taq += 4 }
      if (n.n && w > 900) warn.push(`Étagère de ${fr(w)} mm de portée en ${t} mm : risque de flèche, ajoutez une séparation.`);
    }
    if (n.c === 'app') {
      const A = APP[n.a || 'four'] || APP.four, h = r.y1 - r.y0, m = (r.x0 + r.x1) / 2, dp = Math.min(A[5], zf - bi - 5), bw = Math.min(w - 4, A[1] - (A[6] ? 4 : 6)), bh = Math.min(h - 3, A[3] - 8), so = APO[n.a || 'four'], o = so && (so.includes(n.o) ? n.o : so[0]), D = (nm, x0, x1, y0, y1, z0, z1, m, mv) => x1 - x0 > 5 && y1 - y0 > 5 && parts.push({ n: nm, deco: 1, poly: R(x0, x1, y0, y1), z0, z1, m, cat: 'appareil', k: key(path, 'ap'), ...(mv ? { mv } : {}) });
      if (w < A[1] - .5 || w > A[2] + .5) warn.push(`${A[0]} : la niche fait ${fr(w)} mm de large, il faut en général ${A[1]} à ${A[2]} mm.`); if (h < A[3] - .5 || h > A[4] + .5) warn.push(`${A[0]} : la niche fait ${fr(h)} mm de haut, il faut en général ${A[3]} à ${A[4]} mm.`); if (zf - bi < A[5]) warn.push(`${A[0]} : il reste ${fr(zf - bi)} mm de profondeur, il en faut environ ${A[5]}.`);
      const z0 = Math.max(bi + 2, zf - dp), rd = /^[ls]l$/.test(n.a), c0 = rd ? '#f6f6f3' : '#b9bec1'; D(A[0], m - bw / 2, m + bw / 2, r.y0 + 1, r.y0 + 1 + bh, z0, zf - 2, c0);
      if (A[6] && !c2) { const fw = Math.min(A[6][0], w + 2 * t - 4), fh = Math.min(A[6][1], h + t - 3), y = r.y0 + (h - fh) / 2, z = zf + 2, bd = n.a === 'cave' ? 0 : fh * (n.a === 'four' || !n.a ? .17 : .22), mv = !o ? null : o === 'b' ? { t: 'b', y, z: z + 18 } : { t: 'p', x: m + (o === 'g' ? -fw / 2 : fw / 2), z: z + 18, d: o === 'g' ? -1 : 1 }, hx = m + (o === 'g' ? 1 : -1) * (fw / 2 - 30); D(A[0] + ', façade', m - fw / 2, m + fw / 2, y, y + fh - bd, z, z + 18, '#1b1e21', mv); if (bd) D(A[0] + ', bandeau', m - fw / 2, m + fw / 2, y + fh - bd + 2, y + fh, z, z + 18, '#c3c8cb'); if (o === n.o && (o === 'g' || o === 'd')) D(A[0] + ', poignée', hx - 7, hx + 7, y + (fh - bd) * .2, y + (fh - bd) * .8, z + 18, z + 40, '#dde2e5', mv); else D(A[0] + ', poignée', m - fw * .4, m + fw * .4, y + fh - bd - 45, y + fh - bd - 32, z + 18, z + 40, '#dde2e5', mv) }
      if (rd && !c2) { const cr = Math.min(bw, bh) * .29, C = circleP(m, r.y0 + bh * .47, cr); parts.push({ n: 'Hublot', deco: 1, poly: C, z0: zf - 2, z1: zf + 12, m: '#3a3f44', cat: 'appareil', k: key(path, 'ap'), mv: { t: 'p', x: m + (o === 'd' ? cr : -cr), z: zf + 12, d: o === 'd' ? 1 : -1 } }); D('Commandes', m + bw * .05, m + bw * .42, r.y0 + bh - 100, r.y0 + bh - 35, zf - 2, zf + 3, '#1b1e21') }
    }
    if (n.c === 'penderie') { let y = Math.min(ceilY(Li, r.x0), ceilY(Li, r.x1), r.y1) - 60; const u = ov(n, 'tr'); if (u.y > 0) y = clamp(r.y0 + u.y, r.y0 + 60, y); if (y - r.y0 < 850) warn.push(`Penderie de ${fr(y - r.y0)} mm sous tringle : compter au moins 950 mm pour des chemises.`); if (f.D < 500) warn.push('Penderie : il faut environ 550 mm de profondeur pour les cintres.'); if (y > r.y0 + 200) { hw.tringle.push(r1(w)); parts.push({ n: 'Tringle', deco: 1, metal: 1, poly: R(r.x0, r.x1, y - 25, y), z0: cd / 2 - 12, z1: cd / 2 + 13, cat: 'etagere', k: key(path, 'tr') }) } }
  })(f.tree, { x0: X0 + tl, x1: X1 - tr, y0: yb + tb, y1: 1e5 }, { l: tl, r: tr, t: tt, b: tb, L: tl, R: tr, T: tt, B: tb }, cd, false, []);
  if (f.back === 'rainure') {                                                    // fond coupé derrière les séparations quand il dépasse 2 m
    const a = X0 + tl - Math.min(8, tl - 2), b = X1 - tr + Math.min(8, tr - 2), cut = [a]; let last = null;
    for (const s of splits) if (s.v && !s.path.length) { if (s.pos - cut.at(-1) > 2000 && last) { cut.push(last) } last = s.pos }
    if (b - cut.at(-1) > 2000 && last && last > cut.at(-1)) cut.push(last); cut.push(b);
    for (let i = 0; i < cut.length - 1; i++) P('Fond (en rainure)', 'f', clipL(R(cut[i], cut[i + 1], yb + tb - Math.min(8, tb - 2), 1e5), offL(Li, -Math.min(8, tt - 2))), 10, bi, { cat: 'fond', k: '|fo' + i }, ov(f, 'fo' + i));
  }
  function extras() { for (const [i, x] of (f.extra || []).entries()) P(x.n || 'Pièce', x.h <= x.w && x.h <= x.d ? 'h' : x.w <= x.d ? 'v' : 'f', R(x.x, x.x + x.w, x.y, x.y + x.h), x.z, x.z + x.d, { m: x.m || f.mat, cat: 'libre', k: '|x' + i }, x.cu && { cu: x.cu }) }
  extras(); f.warn = undefined; warn.splice(0, warn.length, ...new Set(warn)); return fin();
}

// ---------- vues 2D ----------
const flip = p => p.map(q => [q[0], -q[1]]);
const shade = (h, k) => { const v = parseInt(h.slice(1), 16), f = c => clamp(Math.round(k < 1 ? c * k : c + (255 - c) * (k - 1)), 0, 255); return '#' + [v >> 16, v >> 8 & 255, v & 255].map(c => f(c).toString(16).padStart(2, '0')).join('') };
const matC = m => /^#[0-9a-f]{6}$/i.test(m) ? m : (MATS[m] || MATS.blanc).c;
function dwgFront(B, S, o = {}) {
  const { f } = B, d = new Dwg(S), fill = p => o.nofill ? '#ffffff' : p.metal ? '#9a9da0' : matC(p.m);
  const ps = B.parts.filter(p => o.fronts || (p.cat !== 'facade' && p.cat !== 'tiroir')).sort((a, b) => a.z1 - b.z1);
  const auD = p => { for (const c of p.ref?.cuts || []) if (c.au && !c.dz && c.k === 'rect') { const L = clipL2(Asm.cutPoly(p.ref, c).map(q => [q[0] + p.ref.c[0], q[1] + p.ref.c[1]]), bb(p.poly)); d.poly(flip(L), { f: shade(fill(p), .8), w: .13 }) } }, clipL2 = (L, b) => L.map(q => [clamp(q[0], b.x0, b.x1), clamp(q[1], b.y0, b.y1)]);     // prises de main creusées
  for (const p of ps) d.poly(flip(p.o2 || p.poly), { h: p.hl?.map(flip), f: p.cat === 'fond' ? shade(fill(p), .93) : fill(p), w: p.cat === 'fond' ? .13 : .25 }), auD(p);
  if (!o.fronts) for (const c of B.cells) if (c.leaf && c.node.c === 'tiroirs') { const n = c.node.n || 1, h = (c.y1 - c.y0) / n, V = c.hs && !c.hs.every(v => v === c.hs[0]), Y = i => V ? clamp(c.fy + c.hs.slice(0, i).reduce((a, v) => a + v + f.gap, 0), c.y0, c.y1) : c.y0 + i * h; for (let i = 0; i < n; i++) d.poly(flip(clipL(R(c.x0 + 8, c.x1 - 8, Y(i) + 8, Y(i + 1) - 8), slopes(f))), { w: .18, dash: [1.5, 1] }) }
  if (o.fronts) for (const p of B.parts) if (p.mv && (p.mv.t === 'p' || p.mv.t === 'a' || p.mv.t === 'b') && !p.deco) { const b = bb(p.poly), my = (b.y0 + b.y1) / 2, mx = (b.x0 + b.x1) / 2, q = p.mv.t === 'a' ? [[b.x0, -b.y0], [mx, -b.y1], [b.x1, -b.y0]] : p.mv.t === 'b' ? [[b.x0, -b.y1], [mx, -b.y0], [b.x1, -b.y1]] : p.mv.d < 0 ? [[b.x1, -b.y0], [b.x0, -my], [b.x1, -b.y1]] : [[b.x0, -b.y0], [b.x1, -my], [b.x0, -b.y1]]; if (!p.biais) d.poly(q, { w: .13, dash: [2, 1.2], open: 1, c: '#555555' }) }
  if (o.dims) {
    const W = Hx(f)[0], x = (W - f.W) / 2; cvOf(d, f, 'fac'); d.dim(-x, 0, f.W + x, 0, 14, fr(W), 'W'); d.dim(-x, -(f.sl ? f.sl.low : f.H), -x, 0, 14, fr(f.sl ? f.sl.low : f.H), f.sl ? 'sl.low' : 'H'); d.dim(f.W + x, 0, f.W + x, -(f.sr ? f.sr.low : f.H), 14, fr(f.sr ? f.sr.low : f.H), f.sr ? 'sr.low' : 'H');
    if (f.sl) d.dim(0, -f.H, f.sl.run, -f.H, -7, fr(f.sl.run), 'sl.run'); if (f.sr) d.dim(f.W - f.sr.run, -f.H, f.W, -f.H, -7, fr(f.sr.run), 'sr.run'); if (f.sl && f.sr) d.dim(0, 0, 0, -f.H, -22, fr(f.H), 'H');
    if (f.kind === 'caisson') {
      const root = B.cells[0]; if (root?.node.s === 'c') B.cells.filter(c => c.path.length === 1).forEach(c => d.dim(c.x0, 0, c.x1, 0, 7, fr(c.x1 - c.x0, 1), 'z:' + c.path[0]));
      if (!o.fronts) for (const c of B.cells) if (c.leaf) { const w = c.x1 - c.x0, y = c.y1 - c.y0, my = Math.min(maxCeil(slopes(f), c.x0, c.x1), c.y1), cy = c.y0 + Math.min(y / 2, (Math.min(ceilY(slopes(f), c.x0), ceilY(slopes(f), c.x1), my) - c.y0) / 2 || y / 2); if (w > 14 * S && y > 5 * S) { const s = `${fr(w)} × ${fr(y)}`, tw = textW(s, 2.3 * S) + 2 * S; let ty = cy; if (c.node.c === 'etageres' && c.node.n) { const h = (y - c.node.n * f.th) / (c.node.n + 1); ty = c.y0 + h / 2 } d.rect((c.x0 + c.x1) / 2 - tw / 2, -ty - 2 * S, tw, 3.4 * S, { f: '#ffffff', w: 0, fo: .8 }); d.text((c.x0 + c.x1) / 2, -ty + .6 * S, s, 2.3, { ed: 'c:' + c.path.join('.') }) } }
    }
  }
  if (o.dims && typeof Cf !== 'undefined') Cf.draw2(d, B, S, o.fronts ? 'fac' : 'int', o);
  return d;
}
const cvOf = (d, f, v) => { if (typeof Cb !== 'undefined') d.cv = Cb.cv(f.cv, v) };      // cotes masquées ou déplacées ; absent du moteur de Stock
function dwgSide(B, S, o = {}) {                                                  // coupe verticale, façade à gauche
  if (B.f.kind === 'libre') return dwgAsm(B, S, o, 1);
  const { f } = B, d = new Dwg(S), c = B.cells.filter(c => c.leaf).sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0))[0], xs = c ? (c.x0 * .55 + c.x1 * .45) : f.W / 2, D = f.D + (f.wt ? +f.ov || 0 : 0);
  const cut = p => { const y = []; p.poly.forEach((a, i) => { const b = p.poly[(i + 1) % p.poly.length]; if ((a[0] <= xs) !== (b[0] <= xs)) y.push(a[1] + (b[1] - a[1]) * (xs - a[0]) / (b[0] - a[0])) }); return y.length > 1 ? [Math.min(...y), Math.max(...y)] : null };
  const far = B.parts.filter(p => !p.deco && p.or === 'v' && p.cat === 'corps'); if (far.length) { const p = far.sort((a, b) => bb(b.poly).y1 - bb(a.poly).y1)[0], b = bb(p.poly); d.rect(D - p.z1, -b.y1, p.z1 - p.z0, b.y1 - b.y0, { f: '#ffffff', w: .18 }) }
  if (f.kind === 'table') B.parts.forEach(p => { const b = bb(p.poly); d.rect(D - p.z1, -b.y1, p.z1 - p.z0, b.y1 - b.y0, { f: matC(p.m), w: .25 }) });
  else for (const p of B.parts) { const y = cut(p); if (y) d.rect(D - p.z1, -y[1], p.z1 - p.z0, y[1] - y[0], { f: p.metal ? '#9a9da0' : shade(matC(p.m), .86), w: .35 }) }
  if (o.dims) { cvOf(d, f, 'cote'); d.dim(0, 0, D, 0, 8, fr(D), 'D'); d.dim(D, 0, D, -f.H, 8, fr(f.H), 'H'); if (f.kind === 'caisson' && f.base !== 'sol') d.dim(0, -f.bh, 0, 0, 7, fr(f.bh), 'bh') }
  if (o.dims && typeof Cf !== 'undefined') Cf.draw2(d, B, S, 'cote', o);
  return d;
}
function dwgTop(B, S, o = {}) {                                                   // coupe horizontale, façade en bas
  if (B.f.kind === 'libre') return dwgAsm(B, S, o, 2);
  const { f } = B, d = new Dwg(S), c = B.cells.filter(c => c.leaf)[0], ys = f.kind === 'table' ? 1 : c ? c.y0 + Math.min(120, (c.y1 - c.y0) / 3) : f.H / 2;
  if (f.kind === 'table') d.rect(0, 0, f.W, f.D, { f: matC(f.mat), w: .35 });
  for (const p of B.parts) { const q = p.poly, x = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if ((a[1] <= ys) !== (b[1] <= ys)) x.push(a[0] + (b[0] - a[0]) * (ys - a[1]) / (b[1] - a[1])) }); if (x.length > 1) { const a = Math.min(...x), b = Math.max(...x); d.rect(a, p.z0, b - a, p.z1 - p.z0, { f: p.metal ? '#9a9da0' : shade(matC(p.m), .86), w: f.kind === 'table' ? .18 : .35, dash: f.kind === 'table' ? [1.5, 1] : undefined }) } }
  if (o.dims) { cvOf(d, f, 'haut'); d.dim(0, f.D, f.W, f.D, 8, fr(f.W), 'W'); d.dim(f.W, f.D, f.W, 0, 8, fr(f.D), 'D') }
  if (o.dims && typeof Cf !== 'undefined') Cf.draw2(d, B, S, 'haut', o);
  return d;
}

function dwgAsm(B, S, o, v) {                                                     // assemblage vu de côté (1) ou de dessus (2)
  const { f, off } = B, d = new Dwg(S), key = v === 1 ? 0 : 1, L = f.parts.map(p => ({ p, z: Asm.bbx([p]).b[key] })).sort((a, b) => a.z - b.z);
  for (const { p } of L) { const O = Asm.outline(p, v === 1 ? 2 : 0, v === 1 ? 1 : 2, key, off), Z = l => l.map(q => v === 1 ? [f.D - q[0], -q[1]] : q); d.poly(Z(O), { h: O.h?.map(Z), f: matC(p.m), w: .25 }) }
  if (o.dims) { cvOf(d, f, v === 1 ? 'cote' : 'haut'); const [W, , D] = Hx(f), x = (W - f.W) / 2, z = (D - f.D) / 2; if (v === 1) { d.dim(-z, 0, f.D + z, 0, 12, fr(D), 'D'); d.dim(f.D + z, 0, f.D + z, -f.H, 12, fr(f.H), 'H') } else { d.dim(-x, f.D + z, f.W + x, f.D + z, 12, fr(W), 'W'); d.dim(f.W + x, f.D + z, f.W + x, -z, 12, fr(D), 'D') } } if (o.dims && typeof Cf !== 'undefined') Cf.draw2(d, B, S, v === 1 ? 'cote' : 'haut', o); return d;
}

// ---------- débit ----------
function cutList(Bs) {                                                            // regroupe les pièces identiques
  const m = new Map(); Bs.forEach(({ B, q, name }) => B.parts.forEach(p => { if (p.deco) return; const mt = p.cat === 'fond' ? p.m : p.m, k = [name, p.n, p.L, p.l, p.e, mt, p.biais ? JSON.stringify(p.poly.map(v => [Math.round(v[0] - p.poly[0][0]), Math.round(v[1] - p.poly[0][1])])) : '', p.dk || ''].join('|'); const e = m.get(k); (m.src ||= []).push([p, k]); e ? e.q += q : m.set(k, { cyl: p.cyl, meuble: name, n: p.n, L: p.L, l: p.l, e: p.e, m: mt, ch: p.ch, q, biais: p.biais, cat: p.cat, ...(p.dc ? { dc: p.dc } : {}) }) }));
  const a = [...m.values()]; a.forEach((p, i) => p.rep = i + 1); (m.src || []).forEach(([p, k]) => p.rep = m.get(k).rep); return a;
}
const solid = p => p.cyl || p.e > 40 || p.cat === 'pied';                         // bois massif, tiges : hors panneaux
function solids(list) { const g = {}; for (const p of list) if (solid(p)) { const k = `${MATS[p.m].n}, ${p.cyl ? 'Ø ' + fr(p.e, 1) : fr(p.l, 1) + ' × ' + fr(p.e, 1)} mm`; g[k] = (g[k] || 0) + p.L * p.q } return Object.entries(g).map(([k, v]) => [k, Math.ceil(v / 10) / 100, 'm']) }
function nest(list, o) {                                                          // calepinage guillotine par matière et épaisseur
  const G = new Map(); for (const p of list) { if (solid(p)) continue; const k = p.m + '|' + p.e; G.has(k) || G.set(k, []); for (let i = 0; i < p.q; i++) G.get(k).push(p) }
  const out = []; for (let [k, ps] of G) {
    const [m, e] = k.split('|'), grain = MATS[m]?.g, W = o.pl - 2 * o.af, H = o.pw - 2 * o.af, K = o.ks, tries = [];
    for (const srt of [(a, b) => b.l * b.L - a.l * a.L, (a, b) => b.L - a.L || b.l - a.l, (a, b) => b.l - a.l || b.L - a.L]) for (const rule of [0, 1, 2]) { const sheets = [], big = []; ps = [...ps].sort(srt);
    for (const p of ps) {
      const ors = grain ? [[p.L, p.l, 0]] : [[p.L, p.l, 0], [p.l, p.L, 1]]; if (!ors.some(([a, b]) => a <= W && b <= H)) { big.push(p); continue }
      let best = null; const tryS = s => s.free.forEach((r, i) => ors.forEach(([a, b, ro]) => { if (a <= r.w + .01 && b <= r.h + .01) { const sc = Math.min(r.w - a, r.h - b); if (!best || sc < best.sc) best = { s, i, a, b, ro, sc } } }));
      sheets.forEach(tryS); if (!best) { const s = { free: [{ x: 0, y: 0, w: W, h: H }], it: [] }; sheets.push(s); tryS(s) }
      const { s, i, a, b, ro } = best, r = s.free.splice(i, 1)[0]; s.it.push({ p, x: r.x + o.af, y: r.y + o.af, w: a, h: b, ro });
      const rw = r.w - a - K, rh = r.h - b - K; if (rule === 1 || (!rule && rw * r.h > rh * r.w)) { rw > 20 && s.free.push({ x: r.x + a + K, y: r.y, w: rw, h: r.h }); rh > 20 && s.free.push({ x: r.x, y: r.y + b + K, w: a, h: rh }) } else { rh > 20 && s.free.push({ x: r.x, y: r.y + b + K, w: r.w, h: rh }); rw > 20 && s.free.push({ x: r.x + a + K, y: r.y, w: rw, h: b }) }
    } const u = sheets.at(-1); tries.push({ sheets, big, sc: sheets.length + (u ? u.it.reduce((a, i) => a + i.w * i.h, 0) / (W * H) : 0) }) }
    const { sheets, big } = tries.sort((a, b) => a.sc - b.sc)[0];
    out.push({ m, e: +e, sheets, big, area: ps.reduce((a, p) => a + p.L * p.l, 0) / 1e6, n: ps.length });
  } return out.sort((a, b) => b.area - a.area);
}
function dwgSheet(s, g, o, S) { const d = new Dwg(S); d.rect(0, 0, o.pl, o.pw, { f: '#ffffff', w: .35 }); for (const i of s.it) { d.rect(i.x, i.y, i.w, i.h, { f: shade(matC(g.m), 1.35), w: .2 }); const v = i.h > i.w, t = `${i.p.rep}`, a = Math.min(i.w, i.h), z = Math.min(3, a / S * .55); if (z > 1) d.text(i.x + i.w / 2, i.y + i.h / 2 + (v ? 0 : z * S * .35), (Math.max(i.w, i.h) > 26 * S ? `${t}  ·  ${fr(i.p.L)}×${fr(i.p.l)}` : t), z, { r: v && Math.max(i.w, i.h) > 26 * S ? -90 : 0 }) } return d }
// ---------- fixation au mur ----------
// f.mur = { t mur, s pose, kg contenu, n points, e hauteur du bas du meuble }
// mur : nom, charge par point (kg) retenue avec prudence, cheville et vis, perçage, écart minimal entre deux points, puis solution plus forte s'il y en a une
const MURT = {
  beton: ['Béton', 60, 'Cheville nylon 8 × 40 mm avec vis 5 × 60 mm', 'Foret béton de 8 mm, en percussion', 100],
  pleine: ['Brique pleine ou pierre', 40, 'Cheville nylon 8 × 40 mm avec vis 5 × 60 mm', 'Foret béton de 8 mm, en percussion', 120],
  creuse: ['Brique creuse', 15, 'Cheville bi-matière 10 × 50 mm avec vis 6 × 70 mm', 'Foret béton de 10 mm, sans percussion', 150, [40, 'Scellement chimique : tamis, tige filetée M8, résine', 'Foret du diamètre du tamis, sans percussion']],
  parpaing: ['Parpaing creux', 20, 'Cheville bi-matière 10 × 50 mm avec vis 6 × 70 mm', 'Foret béton de 10 mm, sans percussion', 150, [40, 'Scellement chimique : tamis, tige filetée M8, résine', 'Foret du diamètre du tamis, sans percussion']],
  cellulaire: ['Béton cellulaire', 12, 'Cheville pour béton cellulaire, longueur 60 mm au moins', 'Foret du diamètre indiqué, sans percussion', 200, [35, 'Scellement chimique pour béton cellulaire, tige filetée M8', 'Foret du diamètre indiqué, sans percussion']],
  carreau: ['Carreau de plâtre', 12, 'Cheville bi-matière 8 × 40 mm avec vis 5 × 60 mm', 'Foret de 8 mm, sans percussion', 200],
  placo: ['Plaque de plâtre, entre les montants', 12, 'Cheville métallique à expansion M5, posée à la pince', 'Foret du diamètre indiqué sur la boîte', 300],
  placom: ['Plaque de plâtre, dans les montants', 25, 'Vis de 5 × 60 mm dans chaque montant', 'Avant-trou de 3 mm dans le montant', 600],
  bois: ['Bois ou ossature bois', 40, 'Vis à bois 5 × 60 mm', 'Avant-trou de 3 mm', 100]
};
const MURS = { bas: ['Posé au sol, retenu en haut', 'Des équerres empêchent le meuble de basculer. Le sol porte le poids.'], rail: ['Suspendu, rail et boîtiers réglables', 'Un rail vissé au mur, deux boîtiers dans le haut du meuble. Le réglage se fait après la pose.'], tass: ['Suspendu, tasseau biseauté', 'Deux tasseaux coupés à 45° : l’un au mur, l’autre derrière le meuble. Prévoyez un vide de leur épaisseur derrière le meuble.'], tige: ['Suspendu, supports invisibles à tige', 'Une platine se visse au mur, sa tige entre dans l’épaisseur de la tablette. Rien ne se voit. Pour une tablette d’au moins 25 mm d’épaisseur et 300 mm de profondeur au plus.'], serr: ['Suspendu, plaquettes à trou de serrure', 'Des plaquettes noyées au dos du meuble s’accrochent sur des vis laissées en saillie. Invisible, pour un petit meuble léger.'], equ: ['Suspendu, consoles visibles', 'Des équerres ou consoles sous le meuble, pour une étagère simple.'], moi: ['Équerres et fixations placées à la main', 'Vous touchez les pièces à tenir. Équerre dessine chaque fixation, compte les vis et donne les trous à percer.'] };
const rhoM = m => { const n = MATS[m]?.n || ''; return /MDF|stratif|m[ée]lamin/i.test(n) ? 720 : /verre|miroir/i.test(n) ? 2500 : /laiton|acier|m[ée]tal|inox|cuivre/i.test(n) ? 7850 : /alu/i.test(n) ? 2700 : /marbre|pierre|granit|quartz|b[ée]ton|c[ée]ram|terrazzo/i.test(n) ? 2600 : /^pin|sapin|[ée]pic/i.test(n) ? 500 : 690 };
const poidsB = B => B.parts.reduce((s, p) => p.deco ? s : s + (p.cyl ? Math.PI / 4 * p.e * p.e * p.L : p.L * p.l * p.e) / 1e9 * rhoM(p.m) * (p.metal && p.cyl ? .3 : 1), 0);
const murKg = f => Math.max(5, Math.round(Math.max(f.W * f.H * f.D / 1e9 * 200, f.W / 1000 * 20) / 5) * 5);
// fixations placées à la main : f.mur.px = [{ id, t type, k pièce, s côté de la pièce, u place le long de la pièce (depuis son milieu), v hauteur (vis), z taille, l longueur (tasseau), w mur : a derrière, g à gauche, d à droite }], f.mur.h = 1 si le meuble est suspendu
const MURP = { equ: ['Équerre', 40, [20, 30, 40, 50, 60, 80, 100]], con: ['Console', 200, [100, 150, 200, 250, 300, 400]], pla: ['Patte plate', 60, [40, 60, 80, 100]], tas: ['Tasseau', 30, [20, 30, 40, 50]], vis: ['Vis à travers', 0, []] };
// place d'une fixation dans le meuble : ax axe de la pièce, o axe du mur, l axe libre, C point de repère, W trous du mur, bx volumes, wd [nombre de vis à bois, longueur], gap vide jusqu'au mur ; null si la pièce n'est plus là ou ne convient pas
function murIt(B, it) {
  let p = null; for (const [q, id] of Jt.pids(B)) if (id === it.k) p = q; if (!p || !MURP[it.t]) return null; const b0 = bb(p.poly), a = [b0.x0, b0.y0, p.z0], b = [b0.x1, b0.y1, p.z1], d = a.map((v, i) => b[i] - v), o = it.w === 'g' || it.w === 'd' ? 0 : 2, so = it.w === 'd' ? -1 : 1, wl = it.w === 'd' ? B.f.W : 0, R = so > 0 ? a[o] : b[o], gap = Math.max(0, (R - wl) * so), ax = d.indexOf(Math.min(...d)), s = it.s > 0 ? 1 : -1, z = it.z || MURP[it.t][1], g = { p, a, b, d, o, so, ax, s, z, gap, wall: wl, bx: [], W: [], st: null }, box = f => { const q = [0, 1, 2].map(i => [f[i][0], f[i][1]].sort((x, y) => x - y)); g.bx.push([q.map(v => v[0]), q.map(v => v[1])]) }, wood = [12, 16, 20, 25, 30].filter(v => v <= d[ax] - 3).pop() || 12;
  if (it.t === 'vis') { if (ax !== o) return null; const l = o === 2 ? 0 : 2; g.l = l; g.C = [0, 0, 0]; g.C[l] = (a[l] + b[l]) / 2 + clamp(it.u || 0, 12 - d[l] / 2, d[l] / 2 - 12); g.C[1] = (a[1] + b[1]) / 2 + clamp(it.v || 0, 12 - d[1] / 2, d[1] / 2 - 12); g.C[o] = so > 0 ? b[o] : a[o]; g.W = [[...g.C]]; const f = g.C.map(v => [v - 5, v + 5]); f[o] = [g.C[o], g.C[o] + so * 1.5]; box(f); g.wd = [0, 0]; return g }
  if (it.t === 'pla') { const l = o === 2 ? 0 : 2, w = 16, Y = s > 0 ? b[1] : a[1]; g.l = l; g.C = [0, Y, 0]; g.C[o] = R; g.C[l] = (a[l] + b[l]) / 2 + clamp(it.u || 0, Math.min(0, w / 2 - d[l] / 2), Math.max(0, d[l] / 2 - w / 2)); const f = [0, 0, 0]; f[l] = [g.C[l] - w / 2, g.C[l] + w / 2]; const dn = Math.min(z / 2, d[1] - 1); f[1] = [Y - s * dn, Y + s * z / 2]; f[o] = [R - so * 2, R]; box(f); const q = [...g.C]; q[1] = Y + s * z * .32; g.W = [q]; g.wd = [dn > 25 ? 2 : 1, ax === o ? wood : 30]; return g }
  if (ax === o) return null; const l = 3 - ax - o, F = s > 0 ? b[ax] : a[ax]; g.l = l; g.F = F; const len = it.t === 'tas' ? clamp(it.l || d[l] - 40, 40, d[l]) : it.t === 'con' ? 25 : clamp(z * .45, 14, 30), m = Math.max(0, (d[l] - len) / 2); g.len = len; g.C = [0, 0, 0]; g.C[ax] = F; g.C[o] = R; g.C[l] = (a[l] + b[l]) / 2 + clamp(it.u || 0, -m, m); const L = [g.C[l] - len / 2, g.C[l] + len / 2], bx = (n, e) => { const f = [0, 0, 0]; f[ax] = [F + s * n[0], F + s * n[1]]; f[o] = [R + so * e[0], R + so * e[1]]; f[l] = L; box(f) }, at = (n, u) => { const q = [...g.C]; q[ax] = F + s * n; if (u !== undefined) q[l] = u; return q };
  if (it.t === 'tas') { bx([0, z], [0, z]); const n = Math.max(2, Math.ceil((len - 80) / 400) + 1); g.W = Array.from({ length: n }, (_, i) => at(z / 2, L[0] + Math.min(40, len / 4) + (len - 2 * Math.min(40, len / 4)) * i / (n - 1))); g.wd = [n, Math.floor((z + d[ax] - 4) / 5) * 5]; return g }
  g.zz = Math.min(z, d[o] - 2); bx([0, 2], [0, g.zz]); const h = it.t === 'con' ? Math.round(z * .75) : z; g.h = h; bx([0, h], [0, 2]); if (it.t === 'con') { const A = at(h * .92), E = at(2); E[o] = R + so * g.zz * .9; g.st = [A, E] } g.W = it.t === 'con' ? [at(h * .3), at(h * .85)] : z < 30 ? [at(z * .6)] : [at(z * .4), at(z * .8)]; g.wd = [it.t === 'con' ? 3 : z < 30 ? 1 : 2, wood]; return g;
}
const murL = B => (B.f.mur?.px || []).map(it => ({ it, g: murIt(B, it) })).filter(q => q.g);
function murMoi(B, M) {                                                          // mêmes réponses que murCalc, pour les fixations placées à la main
  const f = B.f, m = f.mur, L = murL(B), hang = !!m.h, own = poidsB(B.U || B), kg = m.kg ?? murKg(f), G = own + kg, Y = L.flatMap(q => q.g.W.map(w => w[1])), arm = Math.max(60, Y.length ? Math.max(...Y) - Math.min(...Y) : 0, ...L.filter(q => q.it.t === 'con' && q.g.ax === 1).map(q => q.g.h * .7)), T = hang ? G * f.D / 2 / arm : 30, V = hang ? G : 0, F = Math.hypot(T, V), n = L.reduce((a, q) => a + (q.it.t === 'tas' ? q.g.W.length : 1), 0); let need = Math.max(1, Math.ceil(F / M[1] - 1e-6)), alt = false; if (need > n && n && M[5] && Math.ceil(F / M[5][0] - 1e-6) <= n) { alt = true; M = [M[0], M[5][0], M[5][1], M[5][2], M[4]]; need = Math.max(1, Math.ceil(F / M[1] - 1e-6)) }
  const P = L.flatMap(({ it, g }) => g.W.map(w => ({ w: it.w === 'g' || it.w === 'd' ? it.w : 'a', x: r1(g.o === 2 ? w[0] : w[2]), y: r1(w[1]) }))); return { M, hang, own, kg, G, T, V, per: F / Math.max(1, n), cap: M[1], n, auto: need, need, max: 99, alt, ok: n > 0 && need <= n, moi: 1, L, pts: P.filter(q => q.w === 'a').map(q => [q.x, q.y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), side: P.filter(q => q.w !== 'a') };
}
function murCalc(B) {
  const f = B.f, m = f.mur; if (!m) return null; if (m.s === 'moi') return murMoi(B, MURT[m.t] || MURT.beton); let M = MURT[m.t] || MURT.beton; const hang = m.s !== 'bas' && !!MURS[m.s], own = poidsB(B.U || B), kg = m.kg ?? murKg(f), G = own + kg, arm = m.s === 'equ' ? Math.max(80, f.D * .7) : m.s === 'tige' ? 60 : Math.max(60, f.H - 60), T = hang ? G * f.D / 2 / arm : 30, V = hang ? G : 0, F = Math.hypot(T, V);
  const mg = Math.min(80, f.W / 6), span = f.W - 2 * mg, max = m.t === 'placom' ? Math.max(1, Math.floor(f.W / 600)) : Math.floor(span / M[4]) + 1, min = m.s === 'tige' ? Math.max(2, Math.ceil(span / 450) + 1) : m.s === 'equ' || !hang ? Math.max(2, Math.ceil(span / 900) + 1) : Math.max(2, Math.ceil(span / 600) + 1); let need = Math.ceil(F / M[1] - 1e-6), alt = false;
  if (need > max && M[5]) { alt = true; M = [M[0], M[5][0], M[5][1], M[5][2], M[4]]; need = Math.ceil(F / M[1] - 1e-6) }
  const auto = Math.min(Math.max(need, m.t === 'placom' ? Math.min(max, 2) : min), Math.max(max, 1)), n = m.n >= 1 ? m.n : auto, y = m.s === 'equ' ? Math.max(20, f.H / 2) : m.s === 'tige' ? r1(f.H / 2) : f.H - (m.s === 'tass' ? 70 : m.s === 'rail' ? 45 : 30), X = m.t === 'placom' && n <= max ? Array.from({ length: n }, (_, i) => f.W / 2 + (i - (n - 1) / 2) * 600) : n === 1 ? [f.W / 2] : Array.from({ length: n }, (_, i) => mg + span * i / (n - 1));
  return { M, hang, own, kg, G, T, V, per: F / n, cap: M[1], n, auto, need, max, alt, ok: need <= n && (n < 2 || span / (n - 1) >= M[4] - 1 || m.t === 'placom' && n <= max), pts: X.map(x => [r1(x), r1(y)]) };
}
function murHw(B) {
  const c = murCalc(B); if (!c) return []; const f = B.f, s = f.mur.s, o = []; if (c.moi) {
    const N = (t, k, u = 'pce') => { const e = o.find(q => q[0] === t); if (e) e[1] += k; else if (k) o.push([t, k, u]) }; for (const { it, g } of c.L) N(it.t === 'equ' ? `Équerres de fixation au mur, ${fr(g.z)} mm` : it.t === 'con' ? `Consoles d’étagère, ${fr(g.z)} mm` : it.t === 'pla' ? `Pattes de fixation plates, ${fr(g.z)} mm` : it.t === 'tas' ? `Tasseau ${fr(g.z)} × ${fr(g.z)} mm, longueur ${fr(g.len, 1)} mm` : '', it.t === 'vis' ? 0 : 1);
    for (const { it, g } of c.L) { const x = (it.t === 'vis' ? g.d[g.ax] : it.t === 'tas' ? g.z : 0) + g.gap; N(c.M[2] + (x > 12 ? `, vis plus longue de ${fr(Math.ceil(x / 10) * 10)} mm` : ''), g.W.length) } for (const { it, g } of c.L) N(`Vis à bois ${it.t === 'tas' ? '4,5' : '4'} × ${g.wd[1]} mm`, g.wd[0]); return o } if (s === 'rail') o.push([`Rail de suspension, ${fr(f.W - 20)} mm`, 1, 'pce'], ['Boîtiers de suspension réglables, gauche et droit', 1, 'paire']); else if (s === 'tass') o.push([`Tasseaux biseautés à 45°, ${fr(f.W - 40)} mm`, 2, 'pce']); else o.push([s === 'tige' ? 'Supports invisibles à tige, avec platine' : s === 'serr' ? 'Plaquettes d’accroche à trou de serrure' : s === 'equ' ? 'Consoles ou équerres d’étagère' : 'Équerres de fixation au mur', c.n, 'pce']);
  o.push([c.M[2], s === 'equ' || s === 'tige' ? c.n * 2 : c.n, 'pce']); return o;
}
function hardware(Bs) {
  const AX = [], AP_ = (n, k, u) => { const e = AX.find(q => q[0] === n); if (e) e[1] += k; else AX.push([n, k, u]) };
  const s = { ch: 0, taq: 0, poi: 0, pieds: 0, verin: 0, coul: {}, tr: [], rail: [] };
  for (const { B: { hw: h }, q } of Bs) { s.ch += h.ch * q; s.taq += h.taq * q; s.poi += h.poi * q; s.pieds += h.pieds * q; s.verin += h.verin * q; for (const k in h.coul) s.coul[k] = (s.coul[k] || 0) + h.coul[k] * q; for (let i = 0; i < q; i++) { s.tr.push(...h.tringle); h.rail && s.rail.push(h.rail) } }
  const o = []; s.ch && o.push(['Charnières invisibles', s.ch, 'pce']); Object.keys(s.coul).forEach(k => o.push([`Coulisses à sortie totale, ${k} mm`, s.coul[k], 'paire'])); s.taq && o.push(['Taquets d’étagère', s.taq, 'pce']); s.poi && o.push(['Poignées ou boutons', s.poi, 'pce']); { let p = 0, t = 0; const F = {}; for (const { B: { hw: h }, q } of Bs) { p += (h.push?.p || 0) * q; t += (h.push?.t || 0) * q; for (const l of h.pfl || []) F[l] = (F[l] || 0) + q } if (p) o.push(['Loquets à pression pour porte (push)', p, 'pce']); if (t) o.push(['Dispositifs d’ouverture par pression pour tiroir (push)', t, 'pce']); for (const l in F) o.push([`Profilé poignée alu, ${fr(+l, 1)} mm`, F[l], 'pce']) } s.verin && o.push(['Compas ou vérins d’abattant', s.verin, 'pce']); s.pieds && o.push(['Pieds', s.pieds, 'pce']);
  let led = 0; const V = {}, MU = {}; for (const { B, q } of Bs) { for (const p of B.parts) for (const c of p.ref?.cuts?.length ? Asm.all(p.ref) : []) if (c.u === 'led') led += (c.fl ? Asm.bake(p.ref, c) : c).w * q; for (const [k, n, u] of murHw(B)) (MU[k] ||= [k, 0, u])[1] += n * q; for (const e of B.vp || []) { const k = e.t === 'pat' ? `Patins de ${fr(e.h)} mm` : e.t === 'equ' ? `Vérins ${e.d} avec équerre à visser, réglés à ${fr(e.h)} mm` : `Pieds réglables ${e.d}, réglés à ${fr(e.h)} mm`; V[k] = (V[k] || 0) + q; if (e.t === 'ins') V[`Inserts à visser ${e.d}`] = (V[`Inserts à visser ${e.d}`] || 0) + q } } for (const k in V) o.push([k, V[k], 'pce']); o.push(...Object.values(MU)); if (led) o.push(['Profilé et ruban LED pour rainure', Math.ceil(led / 100) / 10, 'm']);
  for (const { B: { f }, q } of Bs) for (const [n, k, u] of f?.ap?.hw || []) AP_(n, k * q, u);          // fixation sur les meubles du dessous, préparée par appuis.js
  const g = {}; s.tr.forEach(v => g[v] = (g[v] || 0) + 1); for (const k in g) o.push([`Tringle de penderie, ${fr(k)} mm`, g[k], 'pce']); s.rail.forEach(v => o.push([`Rails haut et bas, ${fr(v)} mm`, 1, 'jeu'])); const J = Jt.hw(Bs); for (const e of [...AX]) { const j = J.find(q => q[0] === e[0]); if (j) { j[1] += e[1]; AX.splice(AX.indexOf(e), 1) } } return o.concat(J, AX, solids(cutList(Bs)));
}
