// Géométrie du relevé. Toutes les cotes sont en mm, null = pas encore mesuré.
// Les murs se suivent de gauche à droite quand on regarde depuis l'intérieur ; w.a = angle intérieur entre ce mur et le suivant.
const FORMES = {
  rect: ['Rectangle', [90, 90, 90, 90], [4000, 3000, 4000, 3000]],
  L: ['En L', [90, 90, 270, 90, 90, 90], [5000, 2500, 2500, 1500, 2500, 4000]],
  U: ['En U', [90, 90, 90, 270, 270, 90, 90, 90], [5000, 4000, 1500, 1800, 2000, 1800, 1500, 4000]],
  niche: ['Niche ou placard', [90, 90, 90, 90], [1500, 650, 1500, 650]]
};
// k : op = ouverture, vol = volume posé contre le mur, pt = point repéré par son axe
const ELS = {
  porte: ['Porte', 'op', 830, 2040, 0], fenetre: ['Fenêtre', 'op', 1200, 1150, 950], baie: ['Baie vitrée', 'op', 2100, 2150, 0], porte2: ['Porte double', 'op', 1460, 2040, 0], coul: ['Porte à galandage', 'op', 830, 2040, 0], passage: ['Passage libre', 'op', 900, 2100, 0],
  prise: ['Prise', 'pt', 80, 80, 300], inter: ['Interrupteur', 'pt', 80, 80, 1100], eau: ['Arrivée d’eau', 'pt', 60, 60, 500], evac: ['Évacuation', 'pt', 60, 60, 300], gaz: ['Gaz', 'pt', 60, 60, 500], vmc: ['Aération', 'pt', 150, 150, 2300], lum: ['Applique', 'pt', 100, 100, 1900],
  radiateur: ['Radiateur', 'vol', 800, 600, 150, 110], coffrage: ['Coffrage ou poteau', 'vol', 200, 2500, 0, 200], tuyau: ['Tuyau', 'vol', 50, 2500, 0, 50], tableau: ['Tableau électrique', 'vol', 300, 600, 1300, 120], plinthe: ['Plinthe', 'vol', 4000, 100, 0, 15], autre: ['Autre', 'vol', 500, 500, 0, 200]
};
const Mes = (() => {
  const D = Math.PI / 180, pos = v => v > 0;
  const larg = w => { const v = w.m.filter(pos); return v.length ? Math.min(...v) : null };   // la plus petite des trois largeurs
  const ecartLarg = w => { const v = w.m.filter(pos); return v.length > 1 ? Math.max(...v) - Math.min(...v) : 0 };
  const acos = (a, b, c) => { const k = (a * a + b * b - c * c) / (2 * a * b); return Math.abs(k) < 1 ? Math.acos(k) / D : null };   // angle opposé à c
  function angles(p) {
    const n = p.w.length, a = p.w.map(w => w.a); let bad = false, diag = false;
    if (n === 4 && p.diag && p.w.every(w => larg(w))) {                            // quatre côtés et une diagonale : la forme est entièrement fixée
      const [l0, l1, l2, l3] = p.w.map(larg), d = p.diag, A = acos(l0, l1, d), B1 = acos(l1, d, l0), B2 = acos(l2, d, l3), C = acos(l2, l3, d);
      if ([A, B1, B2, C].some(v => v === null)) bad = true; else { a[0] = A; a[1] = B1 + B2; a[2] = C; diag = true }
    }
    a[n - 1] = (n - 2) * 180 - a.slice(0, n - 1).reduce((s, v) => s + v, 0); return { a, bad, diag };
  }
  function resout(p) {
    const n = p.w.length, { a, bad, diag } = angles(p), u = []; let h = 0; for (let i = 0; i < n; i++) { u.push([Math.cos(h * D), Math.sin(h * D)]); h += 180 - a[i] }
    const m = p.w.map(larg), L0 = p.w.map((w, i) => m[i] || w.g || 2000), c = L0.map((l, i) => m[i] ? l : l * 1e5);
    // correction la plus petite possible qui referme le tour, prise d'abord sur les murs non mesurés
    let g = [0, 0], M = [0, 0, 0]; u.forEach((q, i) => { g[0] += q[0] * L0[i]; g[1] += q[1] * L0[i]; M[0] += c[i] * q[0] * q[0]; M[1] += c[i] * q[0] * q[1]; M[2] += c[i] * q[1] * q[1] });
    const det = M[0] * M[2] - M[1] * M[1], plat = Math.abs(det) < 1e-9 * M[0] * M[2] || !det, x = plat ? [0, 0] : [(M[2] * g[0] - M[1] * g[1]) / det, (M[0] * g[1] - M[1] * g[0]) / det];
    const L = L0.map((l, i) => l - c[i] * (u[i][0] * x[0] + u[i][1] * x[1])), e = [0, 0]; L.forEach((l, i) => { if (m[i]) { e[0] += (l - m[i]) * u[i][0]; e[1] += (l - m[i]) * u[i][1] } });
    const inc = m.map((v, i) => v ? -1 : i).filter(i => i >= 0), rang = q => q.length ? q.some(i => q.some(j => Math.abs(u[i][0] * u[j][1] - u[i][1] * u[j][0]) > .02)) ? 2 : 1 : 0;
    const st = m.map((v, i) => v ? 'ok' : rang(inc.filter(j => j !== i)) < rang(inc) && L[i] > 20 ? 'calc' : 'non');   // calc : déduit des autres murs
    const pts = [[0, 0]]; for (let i = 0; i < n - 1; i++) pts.push([pts[i][0] + L[i] * u[i][0], pts[i][1] + L[i] * u[i][1]]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); let croise = false;
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (!i && j === n - 1) continue; const A = pts[i], B = pts[i + 1], C = pts[j], E = pts[(j + 1) % n]; if (cr(A, B, C) * cr(A, B, E) < 0 && cr(C, E, A) * cr(C, E, B) < 0) croise = true }
    return { pts, L, a, st, diagKo: bad, diag, ecart: Math.hypot(...e), faux: plat || croise || L.some(l => l < 1) || a[n - 1] < 5 || a[n - 1] > 355, d2: n === 4 ? Math.hypot(pts[1][0] - pts[3][0], pts[1][1] - pts[3][1]) : 0, d1: n === 4 ? Math.hypot(pts[0][0] - pts[2][0], pts[0][1] - pts[2][1]) : 0 };
  }
  // ---------- éléments d'un mur ----------
  const def = (e, k) => { const t = ELS[e.t]; return e[k] ?? { w: t[2], h: t[3], y: t[4], d: t[5] || 0 }[k] };
  const x0 = (e, L) => { const w = def(e, 'w'), pt = ELS[e.t][1] === 'pt', b = e.x == null ? clamp(L / 2 - w / 2, 0, 1e6) : pt ? (e.ref === 'd' ? L - e.x : e.x) - w / 2 : e.ref === 'd' ? L - e.x - w : e.x; return b };   // bord gauche
  const champs = e => { const k = ELS[e.t][1]; return k === 'pt' ? ['x', 'y'] : k === 'op' ? ['x', 'w', 'h', ...(e.t === 'fenetre' ? ['y'] : [])] : ['x', 'w', 'h', 'y', 'd'] };
  const mur0 = (g, a = 90) => ({ id: uid(), m: [null, null, null], hg: null, hd: null, a, g, bas: null, run: null, pente: false, el: [], note: '' });
  const piece0 = (n, f) => { const F = FORMES[f], p = { id: uid(), n, f, h: null, diag: null, w: F[1].map((a, i) => mur0(F[2][i], a)), note: '', ph: [] }; if (f === 'niche') p.w[2].ouvert = true; return p };
  // ---------- ce qu'il reste à mesurer : [clé, libellé, facultatif] ----------
  function reste(p) {
    const r = resout(p), o = []; if (!p.h) o.push(['h', 'Hauteur sous plafond']);
    p.w.forEach((w, i) => { if (r.st[i] === 'non') o.push([`w:${w.id}:m0`, `Largeur du mur ${i + 1}`]) });
    p.w.forEach((w, i) => { if (w.pente) for (const [k, n] of [['bas', 'Hauteur du mur bas'], ['run', 'Profondeur de la pente']]) if (!w[k]) o.push([`w:${w.id}:${k}`, `${n}, mur ${i + 1}`]); for (const e of w.el) for (const c of champs(e)) if (e[c] == null) o.push([`e:${w.id}:${e.id}:${c}`, `${nomEl(e)}, ${CH[c].toLowerCase()}`]) });
    p.w.forEach((w, i) => { if (r.st[i] === 'calc' && !w.ouvert) o.push([`w:${w.id}:m0`, `Vérifier le mur ${i + 1}`, 1]) });
    if (p.w.length === 4 && !p.diag && p.f !== 'niche') o.push(['diag', 'Diagonale, pour l’équerrage', 1]); return o;
  }
  const CH = { x: 'Position', w: 'Largeur', h: 'Hauteur', y: 'Hauteur au sol', d: 'Profondeur' }, nomEl = e => e.n || ELS[e.t][0];
  // ---------- modifications de la forme ----------
  function decroche(p, i, rentre) { const w = p.w[i], a = w.a, l = larg(w) || w.g || 2000, s = mur0(Math.min(300, l / 3), rentre ? 270 : 90), q = mur0(l / 2, a); w.a = rentre ? 90 : 270; w.g = l / 2; w.m = [null, null, null]; p.w.splice(i + 1, 0, s, q); p.diag = null; p.f = 'autre' }
  function saillie(p, i, rentre) {                                                 // avancée (conduit, pilier) ou renfoncement : le mur repart dans le même alignement
    const w = p.w[i], a = w.a, l = larg(w) || w.g || 2000, [x, y] = rentre ? [90, 270] : [270, 90]; w.a = x; w.g = l / 3; w.m = [null, null, null]; p.w.splice(i + 1, 0, mur0(Math.min(300, l / 4), y), mur0(l / 3, y), mur0(Math.min(300, l / 4), x), mur0(l / 3, a)); p.diag = null; p.f = 'autre';
  }
  function pan(p, i) { const w = p.w[i], a = w.a, n = mur0(400, 0); n.a = 180 - (180 - a) / 2; w.a = n.a; p.w.splice(i + 1, 0, n); p.diag = null; p.f = 'autre' }
  function retire(p, i) {
    if (p.w.length < 4) return false; const n = p.w.length, w = p.w[i], v = p.w[(i + n - 1) % n]; v.a = v.a + w.a - 180; p.w.splice(i, 1); p.diag = null; p.f = 'autre';
    if (Math.abs(v.a - 180) < .01 && p.w.length > 3) { const j = (p.w.indexOf(v) + 1) % p.w.length, s = p.w[j]; const a = larg(v), b = larg(s); v.a = s.a; v.g = (v.g || 0) + (s.g || 0); s.el.forEach(e => { if (e.ref !== 'd') e.x = null }); v.el.forEach(e => { if (e.ref === 'd') e.x = null }); v.el.push(...s.el); v.m = [a && b ? a + b : null, null, null]; p.ph.forEach(f => { if (f.w === s.id) f.w = v.id }); p.w.splice(j, 1) }
    p.ph.forEach(f => { if (f.w === w.id) f.w = null }); return true;
  }
  return { larg, ecartLarg, resout, def, x0, champs, mur0, piece0, reste, CH, nomEl, decroche, saillie, pan, retire };
})();
