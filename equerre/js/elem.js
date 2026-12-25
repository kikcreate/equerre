// Éléments d'un meuble : toucher un montant, une étagère, une porte… et ne modifier que lui
// La clé d'un élément est « chemin de la case|nom court », posée par build() ; ses réglages vont dans po (voir furniture.js).
let selE = null;                                                                 // { f: identifiant du meuble, k: clé }
IC.contact = 'M4 5h7v14H4zM13 5h7v14h-7z'; IC.element = 'M4 4h16v16H4zM4 10h16M12 10v10';
// un réglage suit sa case quand on la divise ou qu'on la fusionne
const poMove = (a, b, re) => { for (const k in a.po || {}) if (re.test(k)) { (b.po ||= {})[k] = a.po[k]; delete a.po[k] } }, poDrop = (n, re, q) => { for (const k in n.po || {}) if (re.test(k)) { if (q) delete n.po[k][q]; else delete n.po[k] } };
const DOORK = /^p[gdc]?\d*$/;
const El = (() => {
  const CELL = /^(p|pg|pd|pc\d+|e\d+|t\d+|b\d+|tr|ap|sep)$/, FACE = ['à gauche', 'à droite', 'en bas', 'en haut', 'à l’arrière', 'à l’avant'];
  const cutK = k => { const [a, kk] = k.split('|'); return { path: a ? a.split('.').map(Number) : [], kk, i: +(kk.match(/\d+$/) || [0])[0], t: kk.replace(/\d+$/, '') } };
  const hold = (f, q) => q.path.length || CELL.test(q.kk) && f.kind !== 'table' ? nodeAt(f, q.path) : f;
  const box3 = L => { const b = L.map(p => ({ ...bb(p.poly), z0: p.z0, z1: p.z1 })); return [['x0', 'x1'], ['y0', 'y1'], ['z0', 'z1']].map(([a, z]) => [Math.min(...b.map(q => q[a])), Math.max(...b.map(q => q[z]))]) };
  // tout ce qu'il faut savoir sur un élément : pièces, case, axe d'épaisseur, côtés étirables, axe de déplacement
  function info(f, k, B = Bcache(f)) {
    const L = B.parts.filter(p => p.k === k); if (!L.length) return null; const q = cutK(k), nd = hold(f, q), M = L.filter(p => !p.deco), p = M[0] || L[0], bx = box3(M.length ? M : L), t = q.t, rect = !p.biais, u = nd?.po?.[q.kk] || {}, sp = t === 'sep' && B.splits.find(s => s.path.join() === q.path.slice(0, -1).join() && s.i === q.path.at(-1));
    const th = { v: 0, h: 1, f: 2 }[p.or], C = { f, B, k, ...q, nd, L, p, bx, u, sp, th, rect, faces: [], mv: null };
    const set = { cg: { faces: [2, 3, 4, 5] }, cd: { faces: [2, 3, 4, 5] }, ds: { faces: rect ? [0, 1, 4, 5] : [4, 5], th: p.or === 'hs' ? 1 : th }, do: { faces: [4, 5] }, pt: { faces: [0, 1, 4, 5] }, pi: { mv: 2 }, fo: {}, fg: { faces: [2, 3], mv: 2 }, fd: { faces: [2, 3], mv: 2 }, sep: { faces: [4, 5], mv: sp?.v ? 0 : 1 }, e: { faces: [0, 1, 4, 5], mv: 1 }, p: { faces: [0, 1, 2, 3] }, pg: { faces: [0, 1, 2, 3] }, pd: { faces: [0, 1, 2, 3] }, pc: {}, t: { faces: [0, 1] }, b: { th: undefined }, tr: { mv: 1, th: undefined }, ap: { th: undefined }, ft: { th: undefined }, pl: { faces: [0, 1, 4, 5] }, l: { faces: [2], mv: 2 }, c: { faces: [2], mv: 0, th: 0 }, x: { faces: [0, 1, 2, 3, 4, 5], mv: -1, th: undefined } }[t] || {};
    if (f.kind === 'table' && t === 'p') Object.assign(set, { faces: [0, 1, 2, 4, 5], th: undefined }); Object.assign(C, set); if (!rect && t !== 'ds') C.faces = C.faces.filter(i => i === 2 || i > 3); C.name = t === 'ap' ? (APP[nd.a || 'four'] || APP.four)[0] : t === 'b' ? 'Caisson du tiroir' : t === 'tr' ? 'Tringle' : t === 'ft' ? 'Pieds' : p.n; return C;
  }
  const cur_ = f => selE && f && selE.f === f.id ? info(f, selE.k) : null, po = C => (C.nd.po ||= {})[C.kk] ||= {};
  const tidyPo = f => { const go = n => { if (n.po) { for (const k in n.po) { const u = n.po[k]; for (const q in u) if (u[q] === undefined || u[q] === null || q === 'aj' && u.aj.every(v => Math.abs(v) < .05)) delete u[q]; if (!Object.keys(u).length) delete n.po[k] } if (!Object.keys(n.po).length) delete n.po } n.k?.forEach(go) }; go(f); if (f.tree) go(f.tree) };
  const slot = C => C.t === 'x' ? C.f.extra[C.i] : po(C);                          // où se rangent les découpes de l'élément
  // ----- contact avec le reste du meuble -----
  const obst = (C, only) => C.B.parts.filter(p => p.k !== C.k && !p.deco && (!only || only(p))).map(p => ({ n: p.n, k: p.k, H: Ct.solidB(p) })), isX = p => /^\|x/.test(p.k), mine = C => C.L.filter(p => !p.deco).flatMap(Ct.solidB);
  const stop = n => n ? `Arrêté contre « ${n} »` : '';
  // étire un côté de v mm, sans dépasser le contact ; renvoie le nom de ce qui bloque
  function pull(C, i, v) {
    const e = [0, 0, 0, 0, 0, 0], p = C.p, mk = k => { e[i] = v * k; const q = adj(p.poly, p.z0, p.z1, e); return Ct.solidB({ poly: q[0], z0: q[1], z1: q[2] }) }; let r = { k: 1 }; if (v > 0 && solidOn) r = Ct.most(obst(C), mk); let d = v * r.k; if (r.k < 1) d = Math.floor(d * 10 + .02) / 10;
    if (C.t === 'x') { const x = C.f.extra[C.i], a = ['x', 'x', 'y', 'y', 'z', 'z'][i], s = ['w', 'w', 'h', 'h', 'd', 'd'][i], w = Math.max(3, r1(x[s] + d)); if (!(i % 2)) x[a] = r1(x[a] - (w - x[s])); x[s] = w; return r.n }
    const A = po(C).aj ||= [0, 0, 0, 0, 0, 0], sz = C.bx[i >> 1][1] - C.bx[i >> 1][0]; A[i] = r1(A[i] + Math.max(d, 10 - sz)); return r.n;
  }
  // déplace l'élément de v mm sur son axe (vecteur pour une pièce libre)
  function shift(C, v, S) {
    const f = C.f, B = C.B;
    if (C.t === 'x') { const x = f.extra[C.i], H = S?.H || Ct.load(mine(C), obst(C)), r = solidOn ? Ct.go(H, S?.d || [0, 0, 0], v, v.filter(q => q).length > 1) : { d: v, hit: [] }; if (S) { S.H = H; S.d = r.d } ['x', 'y', 'z'].forEach((a, i) => x[a] = r1(x[a] + r.d[i])); return r.hit[0] }
    const dv = [0, 0, 0]; dv[C.mv] = v; let hit = null; const lim = only => { if (!solidOn) return; const r = Ct.go(Ct.load(mine(C), obst(C, only)), [0, 0, 0], dv, false); if (Math.abs(r.d[C.mv]) < Math.abs(v) - .01) hit = r.hit[0]; v = r.d[C.mv]; dv[C.mv] = v };
    if (C.t === 'sep') { lim(isX); const s = C.sp, n = nodeAt(f, C.path.slice(0, -1)), i = s.i, tot = s.sz[i] + s.sz[i + 1], m = Math.min(60, tot / 2 - 1), a = r1(clamp(s.sz[i] + (s.v ? v : -v), m, tot - m)); if (n.k.length === 2) { n.k[0].z = a; n.k[1].z = null } else { n.k.forEach((q, j) => q.z = r1(j === i ? a : j === i + 1 ? tot - a : s.sz[j])); (n.k.find((q, j) => j !== i && j !== i + 1) || n.k[i + 1]).z = null } return hit }
    if (C.t === 'e') { lim(isX); const c = cellOf(C), E = B.parts.filter(p => cutK(p.k).t === 'e' && cutK(p.k).path.join() === C.path.join()), y = bb(C.p.poly).y0 - c.y0, h = C.bx[1][1] - C.bx[1][0], ot = E.map(p => ({ i: cutK(p.k).i, b: bb(p.poly), n: p.n })), lo = Math.max(0, ...ot.filter(q => q.i < C.i).map(q => q.b.y1 - c.y0)), up = Math.min(c.y1 - c.y0, ...ot.filter(q => q.i > C.i).map(q => q.b.y0 - c.y0)) - h, w = clamp(y + v, lo, Math.max(lo, up)); if (Math.abs(w - y - v) > .05) hit = w > y + v ? lo ? 'Étagère réglable' : 'le bas de la case' : up < c.y1 - c.y0 - h - .05 ? 'Étagère réglable' : 'le haut de la case'; po(C).y = r1(w); return hit }
    if (C.t === 'tr') { const c = cellOf(C); po(C).y = r1(Math.max(60, C.bx[1][1] - c.y0 + v)); return null }
    lim(); const A = po(C).aj ||= [0, 0, 0, 0, 0, 0], j = C.mv * 2; A[j] = r1(A[j] - v); A[j + 1] = r1(A[j + 1] + v); return hit;
  }
  const cellOf = C => C.B.cells.find(c => c.path.join() === C.path.join());
  function thick(C, v) {
    if (C.t === 'pt') { C.f.wt = clamp(v, 3, LIM.wt[1]); return } if (C.t === 'fo') { C.f.bt = clamp(v, ...LIM.bt); return } if (C.t === 'pl') { C.f.th = clamp(v, ...LIM.th); return } v = clamp(r1(v), 3, 120);
    if (C.t === 'ds' || C.t === 'do') { for (const p of C.B.parts) { const q = cutK(p.k); if (q.t === C.t) ((C.f.po ||= {})[q.kk] ||= {}).e = v } return } if (['cg', 'cd', 'sep', 'e', 'p', 'pg', 'pd', 't'].includes(C.t)) { po(C).e = v; return } const d = v - (C.bx[C.th][1] - C.bx[C.th][0]); return pull(C, C.th === 2 ? 4 : C.th === 1 ? 2 : C.p.poly[0][0] < C.f.W / 2 ? 1 : 0, d);
  }
  function dim(C, i, v) {                                                          // cote tapée : largeur, hauteur ou profondeur
    if (!(v > 0)) return; if (C.t === 'b') { if (i === 1) po(C).h = Math.max(40, r1(v)); if (i === 2) po(C).ln = Math.max(200, r1(v)); return } if (i === C.th) return thick(C, v); if (C.t === 't' && i === 1) { po(C).h = clamp(r1(v), 60, 2000); return }
    const F = C.faces.filter(j => j >> 1 === i); if (!F.length) return; const d = v - (C.bx[i][1] - C.bx[i][0]), a = F.includes(i * 2 + 1) ? i * 2 + 1 : F[0], n = pull(C, a, d), b = F.find(j => j !== a); if (!n || b === undefined || d <= 0) return n;
    const N = info(C.f, C.k, build(C.f)), left = v - (N.bx[i][1] - N.bx[i][0]); return left > .1 ? pull(N, b, left) : null;                     // bloqué d'un côté : le reste part de l'autre
  }
  function remove(C) {
    const f = C.f, n = C.nd; selE = null; if (C.t === 'sep') { const p = C.path.slice(0, -1), par = nodeAt(f, p), i = C.path.at(-1), s = C.sp.sz, t = C.sp.v ? C.bx[0][1] - C.bx[0][0] : C.bx[1][1] - C.bx[1][0], z = r1(s[i] + s[i + 1] + t); par.k[i].po && delete par.k[i].po.sep; poMove(par.k[i + 1], par.k[i], /^sep$/); par.k.splice(i + 1, 1); if (par.k.length === 1) mergeUp(f, p); else { par.k[i].z = z; if (par.k.every(q => q.z)) par.k[i].z = null } selC = []; return }
    if (C.t === 'e') { keepY(C); const r = {}; for (const k in n.po) { const q = cutK('|' + k); if (q.t !== 'e') r[k] = n.po[k]; else if (q.i !== C.i) r['e' + (q.i > C.i ? q.i - 1 : q.i)] = n.po[k] } n.po = r; n.n--; if (n.n < 1) { n.c = 'vide'; n.n = 0 } return }
    if (C.t === 't' || C.t === 'b') { const r = {}; for (const k in n.po || {}) { const q = cutK('|' + k); if (q.t !== 't' && q.t !== 'b') r[k] = n.po[k]; else if (q.i !== C.i) r[q.t + (q.i > C.i ? q.i - 1 : q.i)] = n.po[k] } n.po = r; n.n = Math.max(1, n.n || 1) - 1; if (!n.n) n.c = 'vide'; return }
    if (DOORK.test(C.kk) && f.kind !== 'table') { n.f = ''; poDrop(n, DOORK); return } if (C.t === 'tr' || C.t === 'ap') { n.c = 'vide'; poDrop(n, /^(tr|ap)$/); return } if (C.t === 'x') return void f.extra.splice(C.i, 1); if (C.t === 'pt') { f.wt = 0; return } if (C.t === 'ft') { f.base = 'sol'; return } po(C).sup = 1;
  }
  const keepY = C => { const c = cellOf(C); for (const p of C.B.parts) { const q = cutK(p.k); if (q.t === 'e' && q.path.join() === C.path.join()) ((C.nd.po ||= {})[q.kk] ||= {}).y = r1(bb(p.poly).y0 - c.y0) } };
  function mergeUp(f, p) { const par = nodeAt(f, p), o = par.k[0]; o.z = par.z; o.f = o.f || par.f; poDrop(o, /^sep$/); poMove(par, o, /^sep$/); poMove(par, o, DOORK); if (!p.length) f.tree = o; else nodeAt(f, p.slice(0, -1)).k[p.at(-1)] = o }
  const lost = f => { const o = []; const go = (n, p) => { for (const k in n.po || {}) if (n.po[k].sup) o.push([n, k]); n.k?.forEach((q, i) => go(q, [...p, i])) }; go(f, []); return o };
  // ----- choix -----
  function pick(k, quiet) { const f = F0(); selE = k ? { f: f.id, k } : null; if (k) { const C = info(f, k); if (C) selC = C.t === 'sep' ? C.path.slice(0, -1) : CELL.test(C.kk) && f.kind !== 'table' ? C.path : []; else selE = null } if (!quiet) { drawM(); const b = k && $('#elbox'); if (b) $('#mpanel').scrollTop = 0 } }
  let last = null;
  const pk = { sel: () => selE && selE.f === F0()?.id ? selE.k : null, tap(K, x, y) { if (!K.length) return selE ? pick(null) : 0; const i = K.indexOf(this.sel()), k = i >= 0 && last && Math.hypot(x - last[0], y - last[1]) < 24 && K.length > 1 ? K[(i + 1) % K.length] : K[0]; last = [x, y]; pick(k); if (K.length > 1) setHud('Touchez encore au même endroit pour atteindre l’élément derrière'); clearTimeout(pk.t); pk.t = setTimeout(() => setHud(''), 2600) } };
  // façade et intérieur : élément sous le doigt, px = taille d'un pixel en mm
  function at2(f, p, px) {
    const B = Bcache(f), V = B.parts.filter(q => q.k && q.cat !== 'fond' && !/^\|ft/.test(q.k)), D = (q, m) => { const b = bb(q.poly), t = q.or === 'v' ? 'x' : 'y', ex = q.or === 'f' ? 0 : Math.max(0, 9 * px - (b[t + '1'] - b[t + '0']) / 2); return p[0] > b.x0 - (t === 'x' ? ex : 0) && p[0] < b.x1 + (t === 'x' ? ex : 0) && p[1] > b.y0 - (t === 'y' ? ex : 0) && p[1] < Math.min(b.y1, 1e5) + (t === 'y' ? ex : 0) && (t === 'x' ? Math.abs(p[0] - (b.x0 + b.x1) / 2) : Math.abs(p[1] - (b.y0 + b.y1) / 2)) };
    if (mv === 'fac') { const F = V.filter(q => q.cat === 'facade' && D(q) !== false).sort((a, b) => b.z1 - a.z1)[0]; if (F) return F.k } const L = V.filter(q => q.cat !== 'facade' && q.cat !== 'tiroir' && q.cat !== 'appareil').map(q => [q, D(q)]).filter(q => q[1] !== false).sort((a, b) => (b[0].cat === 'libre') - (a[0].cat === 'libre') || a[1] - b[1]); return L[0]?.[0].k || null;
  }
  const svg = f => { const C = cur_(f); if (!C || !['int', 'fac'].includes(mv)) return ''; return C.L.filter(p => !p.deco || !C.L.some(q => !q.deco)).map(p => `<path d="M${p.poly.map(q => q[0] + ' ' + -q[1]).join('L')}Z" fill="#2f7fd6" fill-opacity=".22" stroke="#1f6fe0" stroke-width="${3 / msvgV.k}" pointer-events="none"/>`).join('') };
  // ----- poignées dans la vue 3D : bleues pour étirer, rouge pour déplacer -----
  // aimant : bords et milieux des autres éléments ; renvoie le déplacement accroché, ou null
  let magT = ''; function mag(C, i, E, v, p) {
    const N = Asm.SN; if (!guideOn || !(N.bo || N.mi || N.fa)) return null; const t = V3.pxmm(p) * 10 * N.z, me = E.map(e => e === 2 ? (C.bx[i][0] + C.bx[i][1]) / 2 : C.bx[i][e]); let b = null; const go = (x, e, n, k) => { const d = x - me[E.indexOf(e)]; if (E.includes(e) && Math.abs(d - v) < t && (!b || Math.abs(d - v) < Math.abs(b.d - v) - .01)) b = { d, n, k } };
    for (const q of C.B.parts) { if (q.k === C.k || q.deco || q.cat === 'tiroir') continue; const w = bb(q.poly), [x, y] = [[w.x0, w.x1], [w.y0, w.y1], [q.z0, q.z1]][i]; if (N.bo || N.fa) for (const e of [0, 1]) { go(x, e, q.n, 'aligné sur '); go(y, e, q.n, 'aligné sur ') } if (N.mi) go((x + y) / 2, 2, q.n, 'centré sur ') } if (i === 1 && N.so) go(0, 0, '', 'posé au sol');
    if (N.mi && C.t === 'sep') { const s = C.sp, a = s.sz[s.i], z = s.sz[s.i + 1]; go(me[0] + (s.v ? 1 : -1) * (z - a) / 2, 0, '', 'au milieu') } if (!b) return null; magT = ' · ' + b.k + b.n; return b.d;
  }
  let S = null; const undo = () => hist(H.u, H.r);
  function grab(f) {
    const C = cur_(f); if (!C || Lk.of(f, C.k)) return null; const c = C.bx.map(q => (q[0] + q[1]) / 2), H = C.faces.filter(i => i !== 4 || f.kind === 'table' || C.t === 'x').map(i => { const p = [...c]; p[i >> 1] = C.bx[i >> 1][i % 2]; if (C.mv !== null && C.mv >= 0 && i === 5) p[C.th === 0 ? 1 : 0] = C.bx[C.th === 0 ? 1 : 0][0] * .35 + C.bx[C.th === 0 ? 1 : 0][1] * .65; return { i, ax: i >> 1, p } }); if (C.t === 't') H.push({ i: 'h', ax: 1, p: [c[0], C.bx[1][1], C.bx[2][1]] });
    if (C.mv !== null) { const p = [c[0], c[1], C.bx[2][1]]; if (C.mv >= 0 && C.faces.includes(5)) p[C.th === 0 ? 1 : 0] = C.bx[C.th === 0 ? 1 : 0][0] * .65 + C.bx[C.th === 0 ? 1 : 0][1] * .35; H.push({ i: 'mv', ax: C.mv, p }) } if (!H.length) return null; const now = () => cur_(F0());
    return { el: 1, p: () => H.map(h => h.p), ax: j => H[j].ax, col: j => H[j].i === 'mv' ? '#c4301c' : '#1d4f91', v: () => H.map(() => 0), start() { begin(); S = { f0: clone(f), x: {} } },
      set(j, v, d) {
        for (const k in f) delete f[k]; Object.assign(f, clone(S.f0)); let C = now(), hit; const h = H[j], q5 = guideOn && Asm.SN.pa ? 5 : 1, n5 = q => Math.round(q / q5) * q5; magT = ''; if (!C) return; const at0 = C.bx.map(q => [...q]), run = () => {
        if (h.i === 'mv') hit = shift(C, C.mv < 0 ? d.map((q, i) => mag(C, i, [0, 1, 2], q, h.p) ?? n5(q)) : mag(C, C.mv, [0, 1, 2], v, h.p) ?? n5(v), S.x); else if (h.i === 'h') dim(C, 1, Math.max(60, n5(C.bx[1][1] - C.bx[1][0] + v))); else { const sz = C.bx[h.ax][1] - C.bx[h.ax][0], w = mag(C, h.ax, [h.i % 2], v, h.p), s = h.i % 2 ? v : -v; hit = pull(C, h.i, w === null ? Math.max(10, n5(sz + s)) - sz : Math.max(10 - sz, h.i % 2 ? w : -w)) } }; run(); let thru = 0;
        if (hit && Rg.mag && solidOn) {                                          // aimant : on passe si on tire nettement plus loin que le contact
          const N = now(), got = N && (h.i === 'mv' ? C.mv < 0 ? N.bx.map((q, i) => q[0] - at0[i][0]) : [N.bx[h.ax][0] - at0[h.ax][0]] : [N.bx[h.ax][h.i === 'h' ? 1 : h.i % 2] - at0[h.ax][h.i === 'h' ? 1 : h.i % 2]]), want = h.i === 'mv' && C.mv < 0 ? d : [v], far = got && Math.hypot(...got.map((q, i) => q - want[i])); if (far > Rg.mag * V3.pxmm(h.p)) { const n = hit; for (const k in f) delete f[k]; Object.assign(f, clone(S.f0)); S.x = {}; C = now(); solidOn = false; try { run() } finally { solidOn = true } if (!hit) { hit = n; thru = 1 } S.x = {} }
        }
        const N = now(); if (N) { const w = N.bx.map(q => fr(r1(q[1] - q[0]), 1)); setHud((h.i === 'mv' ? where(N) : ['Largeur', 'Hauteur', 'Profondeur'][h.ax] + ' : ' + w[h.ax] + ' mm') + (hit ? (thru ? ' · traverse ' : Rg.mag ? ' · aimanté contre ' : ' · contre ') + hit : magT)) } show3(W3(f), last3);
      }, end(ok) { setHud(''); S = null; if (ok) { tidyPo(f); after() } else undo() } };
  }
  const where = C => { const c = CELL.test(C.kk) && cellOf(C); return C.t === 'sep' ? C.sp.v ? `${fr(C.sp.sz[C.sp.i], 1)} mm à gauche, ${fr(C.sp.sz[C.sp.i + 1], 1)} mm à droite` : `${fr(C.sp.sz[C.sp.i], 1)} mm au-dessus, ${fr(C.sp.sz[C.sp.i + 1], 1)} mm en dessous` : C.t === 'e' ? `${fr(r1(C.bx[1][0] - c.y0), 1)} mm sous l’étagère` : C.t === 'tr' ? `${fr(r1(C.bx[1][1] - c.y0), 1)} mm sous la tringle` : C.mv === 2 ? `Avant à ${fr(r1(C.bx[2][1]), 1)} mm du fond` : `X ${fr(r1(C.bx[0][0]), 1)} · Y ${fr(r1(C.bx[1][0]), 1)} · Z ${fr(r1(C.bx[2][0]), 1)}` };
  // ----- panneau -----
  function panel(f, B) {
    const C = cur_(f); let h = ''; if (C) {
      const d = C.bx.map(q => r1(q[1] - q[0])), can = i => C.t === 'b' ? i > 0 : i === C.th || C.t === 't' && i === 1 || C.faces.some(j => j >> 1 === i), ro = (l, v) => `<label class="f">${l}<output class="ro">${fr(v, 1)}</output></label>`, NM = ['Largeur', 'Hauteur', 'Profondeur'].map((n, i) => i === C.th ? 'Épaisseur' : n), n = C.nd, door = DOORK.test(C.kk) && f.kind !== 'table';
      h += `<div class="selbox" id="elbox"><p class="hint">Élément choisi</p><h2 style="font-size:18px">${esc(C.name)}</h2><!--c-->`; if (!['ap', 'ft', 'tr'].includes(C.t)) h += `<div class="g3">${d.map((v, i) => can(i) ? F('e.d' + i, NM[i], v) : ro(NM[i], v)).join('')}</div>`;
      if (C.t === 'sep') h += `<div class="g2">${F('e.a', C.sp.v ? 'Case à gauche' : 'Case au-dessus', r1(C.sp.sz[C.sp.i]))}${F('e.b', C.sp.v ? 'Case à droite' : 'Case en dessous', r1(C.sp.sz[C.sp.i + 1]))}</div>`;
      if (C.t === 'e') { const c = cellOf(C); h += `<div class="g2">${F('e.y', 'Vide dessous', r1(C.bx[1][0] - c.y0))}${F('e.av', 'Retrait à l’avant', r1(B.f.D - C.bx[2][1]))}</div>` } if (C.t === 'tr') h += `<div class="g2">${F('e.y', 'Hauteur sous tringle', r1(C.bx[1][1] - cellOf(C).y0))}</div>`; if (C.mv === 2 && C.t !== 'x') h += `<div class="g2">${F('e.av', 'Retrait à l’avant', r1(f.D - C.bx[2][1]))}</div>`;
      if (C.t === 'x') h += F('e.n', 'Nom', C.p.n, { t: 1 }) + `<div class="g3">${['Position X', 'Haut. au sol', 'Position Z'].map((l, i) => F('e.p' + i, l, r1(C.bx[i][0]))).join('')}</div>`; if (C.t === 'b') h += `<div class="g2">${F('e.e', 'Épaisseur', C.p.n === 'Tiroir, côté' ? C.p.e : f.dt)}</div>`; if (C.t === 'ft') h += `<div class="g2">${F('f.bh', 'Hauteur des pieds', f.bh)}</div>`;
      if (door) h += Sx('n.f', 'Fermeture de la case', n.f || '', Object.entries(FRONTS).filter(([k]) => k)) + (n.f === 'g' || n.f === 'd' ? '<button class="b" data-x="flip" style="margin:8px 0">Inverser le sens d’ouverture</button>' : ''); if (C.t === 't' || door && C.t !== 'pc' && n.f !== 'fx') h += `<div class="g2">${Sx('e.hd', 'Poignée', C.u.hd || '', [['', 'Comme le meuble'], ['barre', 'Barre'], ['bouton', 'Bouton'], ['aucune', 'Sans']])}${door && !['ab', 'at'].includes(n.f) ? F('e.hy', 'Hauteur de poignée', C.u.hy || '', { ph: 'automatique' }) : '<span></span>'}</div>`;
      if (C.t === 'ap') h += `<div class="g2">${Sx('n.a', 'Appareil', n.a || 'four', Object.entries(APP).map(([k, a]) => [k, a[0]]))}${APO[n.a || 'four'] && !n.f ? Sx('n.o', 'Ouverture', APO[n.a || 'four'].includes(n.o) ? n.o : APO[n.a || 'four'][0], APO[n.a || 'four'].map(k => [k, SENS[k]])) : ''}</div>`;
      const own = C.t !== 'x' && Object.keys(C.u).some(q => q !== 'lk'); h += Lk.panel(f); h += `<div class="row">${C.t === 'x' ? '<button class="b" data-el="dup">Dupliquer</button>' : ''}${own ? '<button class="b" data-el="reset">Remettre comme le meuble</button>' : ''}${C.t === 'b' || C.t === 'pl' ? '' : `<button class="b dan" data-el="del">${C.t === 'sep' ? 'Retirer et réunir les cases' : 'Retirer cet élément'}</button>`}<button class="b" data-el="none">Fermer</button></div>`;
      if (!['ap', 'ft', 'tr'].includes(C.t)) h += D('elm', `Matière de cet élément : ${esc(MATS[C.p.m]?.n || '')}`, mats('em', C.p.m)); if (!['ap', 'ft', 'tr'].includes(C.t)) h = cutOn ? h.replace('<!--c-->', () => cutPanel(partC(cSel()))) : h + cutPanel(partC(cSel())); if (C.faces.length || C.mv !== null || C.t === 't') h += `<p class="hint">${mv === '3d' ? `${C.faces.length || C.t === 't' ? 'Point bleu : étirer. ' : ''}${C.mv !== null ? 'Point rouge : déplacer. ' : ''}` : 'En 3D, des points permettent aussi de le tirer à la main. '}${solidOn ? 'L’élément s’arrête au contact des autres.' : 'Contact coupé : les pièces peuvent se traverser.'}</p>`; h += '</div>';
    } else if (f.kind !== 'libre') h += `<p class="hint">Touchez un élément du meuble (montant, étagère, porte, tiroir) pour ne modifier que lui.</p>`;
    return h;
  }
  function list(f, B) {
    const M = new Map(); for (const p of B.parts) if (p.k && !M.has(p.k)) M.set(p.k, 1); const G = lost(f); return D('els', `Éléments (${M.size})`, `<div class="plist">${[...M.keys()].map(k => { const C = info(f, k, B); return `<button data-el="s:${esc(k)}" class="${selE?.k === k ? 'on' : ''}"><i style="background:${/^#/.test(C.p.m || '') ? C.p.m : C.p.metal ? '#8b9095' : matC(C.p.m)}"></i><b>${Lk.of(f, k) ? ic('verrou') : ''}${esc(C.name)}</b><span>${C.bx.map(q => fr(r1(q[1] - q[0]))).join(' × ')}</span></button>` }).join('')}</div>${G.length ? `<div class="row"><button class="b" data-el="back">Remettre ${G.length > 1 ? `les ${G.length} éléments retirés` : 'l’élément retiré'}</button></div>` : ''}`);
  }
  // pièces ajoutées qui traversent le meuble
  const crossed = new WeakMap(); function cross(f, B) { if (!f.extra?.length) return []; if (crossed.has(B)) return crossed.get(B); const o = []; f.extra.forEach((x, i) => { const C = info(f, '|x' + i, B); if (!C) return; const H = Ct.load(mine(C), obst(C)); for (const q of H.ob) if (q.c && !(isX(q) && cutK(q.k).i < i)) o.push([i, C.name, q.n]) }); crossed.set(B, o); return o }
  const warn = (f, B) => cross(f, B).slice(0, 4).map(([i, a, b]) => `<p>${esc(a)} traverse ${esc(b)}. <button class="b" data-el="out:${i}">Séparer</button></p>`).join('');
  const say = (n, re) => n && toast(stop(n) + '.', re ? 6000 : 3200, re && Rg.mag && solidOn ? ['Traverser quand même', () => free1(re)] : null);
  function field(k, val) {
    const f = F0(), C = cur_(f); if (!C) return; const v = num(val, NaN), i = +k[1]; if (!isFinite(v) && !['n', 'hd', 'hy'].includes(k)) return drawM(); let n;
    edit(() => {
      if (k === 'n') f.extra[C.i].n = val.trim() || 'Pièce'; else if (k === 'hd') po(C).hd = val || undefined; else if (k === 'hy') po(C).hy = v > 0 ? r1(v) : undefined; else if (k === 'e') po(C).e = clamp(v, 5, 40); else if (k[0] === 'd') n = dim(C, i, v); else if (k === 'a') n = shift(C, (v - C.sp.sz[C.sp.i]) * (C.sp.v ? 1 : -1)); else if (k === 'b') n = shift(C, (C.sp.sz[C.sp.i + 1] - v) * (C.sp.v ? 1 : -1));
      else if (k === 'y') n = shift(C, v - (C.bx[1][C.t === 'tr' ? 1 : 0] - cellOf(C).y0)); else if (k === 'av') { const d = f.D - v - C.bx[2][1]; n = C.t === 'e' ? pull(C, 5, d) : shift(C, d) } else if (k[0] === 'p') { const d = [0, 0, 0]; d[i] = v - C.bx[i][0]; const o = obst(C), at = { ...C.p, ref: undefined, poly: C.p.poly.map(q => [q[0] + d[0], q[1] + d[1]]), z0: C.p.z0 + d[2], z1: C.p.z1 + d[2] }; if (!solidOn || !o.some(q => Ct.common(Ct.solidB(at), q.H))) { const x = f.extra[C.i], a = 'xyz'[i]; x[a] = r1(v) } else n = shift(C, d) } tidyPo(f);
    }); say(n, () => field(k, val));
  }
  function setX(f, i, m, val) { const x = f.extra[i]; if (m === 'n' || m === 'm') return void (x[m] = val); const v = num(val, x[m]), keep = selE; selE = { f: f.id, k: '|x' + i }; const C = info(f, '|x' + i, build(f)); let n; if (C) { if ('whd'.includes(m)) n = dim(C, 'whd'.indexOf(m), v); else { const d = [0, 0, 0]; d['xyz'.indexOf(m)] = v - x[m]; n = shift(C, d) } } selE = keep; say(n) }
  function out(f, i) { const C = info(f, '|x' + i, build(f)); if (!C) return; const r = Ct.out(mine(C), obst(C), 0 - C.bx[1][0]); if (r) ['x', 'y', 'z'].forEach((a, j) => f.extra[i][a] = r1(f.extra[i][a] + r.d[j])); return r }
  function click(d) {
    const f = F0(), k = d.el, C = cur_(f); if (cutOn && (k === 'none' || k?.startsWith('s:'))) cutId = null; if (d.em) return C && edit(() => { if (C.t === 'x') f.extra[C.i].m = Teinte.furV(d.em); else po(C).m = Teinte.furV(d.em) }); if (k.startsWith('s:')) return pick(k.slice(2)); if (k.startsWith('out:')) return edit(() => out(f, +k.slice(4)) || toast('Aucune place libre autour. Déplacez cette pièce à la main.')); if (k === 'none') return pick(null); if (k === 'back') return edit(() => { lost(f).forEach(([n, q]) => delete n.po[q].sup); tidyPo(f) }); if (!C) return;
    if (k === 'del') { const n = C.name; edit(() => { remove(C); tidyPo(f) }); return toast(`« ${n} » retiré. Vous pouvez annuler.`) } if (k === 'reset') return edit(() => { if (C.t === 'ds' || C.t === 'do') for (const q in f.po) if (cutK('|' + q).t === C.t) delete f.po[q].e; { const l = C.u.lk; delete C.nd.po[C.kk]; if (l) C.nd.po[C.kk] = { lk: l } } tidyPo(f) }); if (k === 'dup') return edit(() => { const x = { ...clone(f.extra[C.i]) }; x.x = r1(x.x + x.w + 20); f.extra.push(x); out(f, f.extra.length - 1); selE = { f: f.id, k: '|x' + (f.extra.length - 1) } });
  }
  return { shift, dim, slot, thick, pick, pk, at2, svg, grab, panel, list, warn, field, click, setX, out, info, cur: cur_, mergeUp, tidyPo, cross };
})();
// contenu de la vue 3D de l'onglet Meubles
const W3 = f => ({ B: Bcache(f), edit: isA(f) || cutOn ? ED0 : null, pick: isA(f) || cutOn ? null : El.pk, grab: isA(f) || cutOn ? null : El.cur(f) ? El.grab(f) : grab3(f) });
