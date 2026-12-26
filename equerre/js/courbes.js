// Outils de découpe en plus : angles à arrondir, bords courbes, courbes libres, rainures, symétries
CUTS.angle = ['Angle', 'M4 20V11a7 7 0 017-7h9M4 4h.01']; delete CUTS.oblong; CUTS.arc = ['Bord courbe', 'M4 6v14h16V6c-4 7-12 7-16 0z']; CUTS.courbe = ['Courbe', 'M3 16c4-12 8 4 11-4 2-5 4-6 7-7']; CUTS.chant = ['Arêtes', 'M4 20V10a5 5 0 015-5h11M4 20h16V5M9 20v-9h11']; CUTS.rain = ['Rainure', 'M4 5h16v14H4zM4 10.5h16M4 13.5h16'];
for (const k in CUTS) IC['ct_' + k] = CUTS[k][1]; IC.sym = 'M12 3v18M9 7l-5 5 5 5zM15 7l5 5-5 5z'; IC.seule = 'M5 5h14v14H5z';
// tailles de rainures courantes : à quoi elles servent, nom, largeur, profondeur. Une rainure est vide au départ ; ce qu'on y met se choisit ensuite. Le profilé LED change d'une marque à l'autre : la cote se corrige à côté.
const RAINS = [['', 'Au choix', 8, 8], ['led', 'Ruban LED seul', 10, 3], ['led', 'Profilé LED encastré', 17, 7], ['led', 'Profilé LED profond', 17, 15], ['cable', 'Un câble', 10, 10], ['cable', 'Plusieurs câbles', 25, 12]];
Object.assign(cutO, { f: 1, r: 30, sy: 0, gi: 0, gw: 8, gd: 8, v: 1, vf: 0, cr: 3, cf: 1, ch: 1 });
{ const o = {}; for (const k of ['sel', 'rect', 'rond', 'angle', 'chant', 'arc', 'courbe', 'forme', 'rain', 'scie']) { o[k] = CUTS[k]; delete CUTS[k] } Object.assign(CUTS, o) }
const CX = (() => {
  const hyp = Math.hypot, R3 = v => Math.round(v * 1000) / 1000, rr = v => !guideOn ? r1(v) : v < 20 ? Math.round(v) : Math.round(v / 5) * 5, sub = (a, b) => [a[0] - b[0], a[1] - b[1]], T = (p, c, g = []) => ({ c, g: g.map(q => q?.g).filter(Boolean), t: Asm.cutText(p, c) });
  const sy = () => cutO.sy ? { sy: cutO.sy } : {}, isF = c => c.k === 'angle' && c.w === c.h || c.k === 'coin', isH = c => c.k === 'chant';
  // ----- angles : un point par coin, à tirer ou à toucher -----
  // demi-angle, bissectrice et sommet d'un angle déjà travaillé ou encore vif
  function geoC(p, c) { const b = bb(p.p), g = c.k === 'coin' ? c.g : [[-c.q[0], 0], [0, -c.q[1]]], V = c.k === 'coin' ? [c.x, c.y] : [c.q[0] > 0 ? b.x1 : b.x0, c.q[1] > 0 ? b.y1 : b.y0], m = [g[0][0] + g[1][0], g[0][1] + g[1][1]], l = hyp(...m) || 1; return { V, m: m.map(v => v / l), h: Math.acos(clamp(g[0][0] * g[1][0] + g[0][1] * g[1][1], -1, 1)) / 2 } }
  const kC = (f, h) => f === 1 ? 1 / Math.sin(h) - 1 : f === 2 ? 1 : Math.cos(h);     // distance du sommet au milieu de la coupe, pour un retrait de 1
  const midC = (p, c) => { const G = geoC(p, c), d = c.w * kC(c.f, G.h); return [G.V[0] + G.m[0] * d, G.V[1] + G.m[1] * d] };
  const maxC = q => q.m * (cutO.f === 1 ? Math.tan(q.th / 2) : 1);
  function mkC(p, q, r) { const b = bb(p.p), E = .06, X = Math.abs(q.x - b.x1) < E ? 1 : Math.abs(q.x - b.x0) < E ? -1 : 0, Y = Math.abs(q.y - b.y1) < E ? 1 : Math.abs(q.y - b.y0) < E ? -1 : 0, dr = q.g.every(g => Math.min(Math.abs(g[0]), Math.abs(g[1])) < .001), w = r1(clamp(r, 1, maxC(q))), o = { id: uid(), d: cutO.d || 0, s: 1, f: cutO.f, w, ...sy() }; if (q.in) Object.assign(o, { in: 1, d: q.d || 0, s: q.s || 1 }); return !q.in && X && Y && dr ? { ...o, k: 'angle', q: [X, Y], h: w } : { ...o, k: 'coin', x: R3(q.x), y: R3(q.y), g: q.g.map(g => g.map(R3)) } }
  const pullC = (p, c, x) => { const G = geoC(p, c), d = sub(x, G.V); return Math.max(1, rr((d[0] * G.m[0] + d[1] * G.m[1]) / kC(c.f, G.h))) };
  // ----- arêtes des champs -----
  // faces d'une pièce, nommées comme on les voit dans le meuble : [face A, face B]
  function faceN(p) { const m = Asm.mat(p.r), n = [m[0][2], m[1][2], m[2][2]], i = [0, 1, 2].sort((a, b) => Math.abs(n[b]) - Math.abs(n[a]))[0], L = [['À droite', 'À gauche'], ['Dessus', 'Dessous'], ['Devant', 'Derrière']][i]; return Math.abs(n[i]) < .8 ? ['Face A', 'Face B'] : n[i] > 0 ? L : [L[1], L[0]] }
  const upS = p => ['Dessus', 'Devant', 'À droite', 'Face A'].includes(faceN(p)[0]) ? 1 : -1, faO = p => cutO.ch === 3 ? { s: 1, bf: 1 } : { s: cutO.ch === 1 ? upS(p) : -upS(p) }, rec = r => ({ a: r.a.map(R3), b: r.b.map(R3), m: r.m.map(R3), n: r.n.map(R3) });
  const maxH = (p, c) => { const [w, h] = Asm.dims(p); return Math.max(.5, r1(Math.min(c.bf ? p.t / 2 : p.t, Math.min(w, h) / 2 - 1))) };
  const putH = (p, L, id) => edit(() => { cPick(p.id); cutId = id && L.some(c => c.id === id) ? { pid: p.id, id } : null; cPut(p, L) });
  function tapH(p, r) {                                                            // touche un bord : ses arêtes sont travaillées, ou redeviennent vives
    const L = clone(p.cuts || []), own = L.find(c => isH(c) && Asm.chR(p, c).some(q => Asm.runD(r.m, q) < .5 && q.n[0] * r.n[0] + q.n[1] * r.n[1] > .7));
    if (own) { if (own.to) { own.E = Asm.chR(p, own).map(rec); delete own.to } own.E = own.E.filter(e => !Asm.sameR(r, e)); if (!Asm.chR({ ...p, cuts: L }, own).length) own.E = []; const M = L.filter(c => c !== own || own.E.length); putH(p, M, own.id); return toast('Ce bord redevient vif.', 2500) }
    const k = faO(p), f = cutO.cf, w = Math.min(cutO.cr, maxH(p, k)); let c = L.find(c => isH(c) && !c.to && !c.sy && c.f === f && c.w === w && c.s === k.s && !!c.bf === !!k.bf); if (c) c.E.push(rec(r)); else L.push(c = { id: uid(), k: 'chant', f, w, ...k, E: [rec(r)] }); putH(p, L, c.id);
  }
  const allH = p => { const L = clone(p.cuts || []).filter(c => !isH(c)), k = faO(p), c = { id: uid(), k: 'chant', f: cutO.cf, w: Math.min(cutO.cr, maxH(p, k)), ...k, to: 1 }; putH(p, [...L, c], c.id) };
  const runsH = p => Asm.allRuns(p).filter(r => r.l > 6), nearH = (p, x) => runsH(p).map(r => [Asm.runD(x, r), r]).sort((a, b) => a[0] - b[0])[0]?.[1];
  // ----- bords courbes -----
  function geoA(p, c) { const b = bb(p.p), v = c.e % 2, F = v ? b.y1 - b.y0 : b.x1 - b.x0, H = v ? b.x1 - b.x0 : b.y1 - b.y0, m = v ? (b.y0 + b.y1) / 2 : (b.x0 + b.x1) / 2, o = m + (+c.o || 0), l = (c.w > 0 ? c.w : F) / 2; return { F, H, m, o, l, pt: (t, d) => c.e === 0 ? [o + t, b.y0 + d] : c.e === 2 ? [o + t, b.y1 - d] : c.e === 1 ? [b.x1 - d, o + t] : [b.x0 + d, o + t], inv: q => c.e === 0 ? [q[0] - o, q[1] - b.y0] : c.e === 2 ? [q[0] - o, b.y1 - q[1]] : c.e === 1 ? [q[1] - o, b.x1 - q[0]] : [q[1] - o, q[0] - b.x0] } }
  const mkA = (p, e, d) => { const c = { id: uid(), k: 'arc', e, w: 0, b: 1, v: cutO.v, d: cutO.d || 0, s: 1, ...sy() }, G = geoA(p, c); if (d < 0 && c.v === 1) c.v = -1; c.b = clamp(rr(Math.abs(d)), 1, G.H - 5); return c };
  const topA = (p, c) => { const G = geoA(p, c); return c.v === -1 ? -G.l : c.v === 2 ? (c.mi ? -G.l : G.l) : 0 };
  // points proposés par l'outil actif sur la pièce choisie : { q, c: découpe déjà faite, mk(x): découpe tirée jusqu'en x, tap(): découpe d'un toucher }
  function dots(p) {
    if (!p || p.cyl) return []; const o = [];
    if (cutOn === 'angle') { for (const c of p.cuts || []) if (isF(c) && cutId?.id !== c.id) o.push({ q: midC(p, c), c }); for (const q of Asm.corners(p)) { const c0 = mkC(p, q, 1); o.push({ q: [q.x, q.y], mk: x => mkC(p, q, pullC(p, c0, x)), tap: () => mkC(p, q, Math.min(cutO.r, maxC(q) * .98)) }) } }
    if (cutOn === 'rain') return cutId ? [] : Su.dots(p); if (cutOn === 'chant') { const O = (p.cuts || []).filter(isH).flatMap(c => Asm.chR(p, c)); for (const r of runsH(p)) o.push({ q: r.m, r, c: O.some(q => Asm.runD(r.m, q) < .5) ? 1 : 0 }) }
    if (cutOn === 'arc') for (const e of [0, 1, 2, 3]) { const c = (p.cuts || []).find(c => c.k === 'arc' && c.e === e), G = geoA(p, { e }), id = c?.id; if (id && cutId?.id === id) continue; o.push(c ? { q: geoA(p, c).pt(topA(p, c), c.b), c } : { q: G.pt(0, 0), mk: x => mkA(p, e, G.inv(x)[1]), tap: () => mkA(p, e, Math.min(G.F / 8, G.H / 3)) }) }
    return o;
  }
  const near = (p, x) => dots(p).filter(q => !q.c).sort((a, b) => hyp(...sub(a.q, x)) - hyp(...sub(b.q, x)))[0];
  // ----- courbes par points -----
  function setN(p, c, N) {                                                         // N : points dans le repère du profil
    const b = bb(p.p), x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; if (c.op) { for (const i of [0, N.length - 1]) N[i] = Asm.rim(b, N[i])[2]; Object.assign(c, { x: 0, y: 0, z: [R3(b.x1 - b.x0), R3(b.y1 - b.y0)], nd: N.map(q => [R3(q[0] - x), R3(q[1] - y)]) }); c.p = Asm.cutPoly(p, c).map(q => q.map(R3)); return c }
    for (const k of ['sh', 'a', 'mi']) delete c[k]; c.x = c.y = 0; c.nd = N.map(q => q.map(R3)); c.p = Asm.smooth(N, 1, c.vf).map(q => q.map(R3)); return cenC(c);
  }
  const mirN = (p, c, q) => { const b = bb(p.p); return c.ms === 2 ? [q[0], b.y0 + b.y1 - q[1]] : [b.x0 + b.x1 - q[0], q[1]] };
  function putN(p, c, i, q) { const N = Asm.nodes(p, c), n = N.length; if (c.ms) { const j = n - 1 - i; if (j === i) { const m = mirN(p, c, q); q = [(q[0] + m[0]) / 2, (q[1] + m[1]) / 2] } else N[j] = mirN(p, c, q) } N[i] = q; return setN(p, c, N) }
  const simp = (L, e, m) => { let q = rdpC(L, e); while (q.length > m) q = rdpC(L, e *= 1.35); return q };
  function mkO(p, L, thr) {                                                        // trait dessiné d'un bord à l'autre
    const b = bb(p.p), W = b.x1 - b.x0, H = b.y1 - b.y0, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; let N = simp(L, Math.max(3, thr * .55), 9), ms = 0; const inn = q => Asm.rim(b, q)[0];
    if (cutO.sy === 1 || cutO.sy === 2) { const i = cutO.sy - 1, m = i ? cy : cx, k = q => Math.abs(q[i] - m), tol = Math.max(3 * thr, (i ? H : W) * .06); if (k(N[0]) < k(N.at(-1))) N.reverse(); if (k(N.at(-1)) < tol && inn(N.at(-1)) > thr) { N[N.length - 1] = i ? [N.at(-1)[0], m] : [m, N.at(-1)[1]]; N = [...N, ...N.slice(0, -1).reverse().map(q => i ? [q[0], 2 * m - q[1]] : [2 * m - q[0], q[1]])]; ms = cutO.sy } }
    const e = Math.max(thr * 2.2, 6); if (inn(N[0]) > e) N.unshift(Asm.rim(b, N[0])[2]); if (inn(N.at(-1)) > e) N.push(Asm.rim(b, N.at(-1))[2]); if (N.length === 2) N.splice(1, 0, [(N[0][0] + N[1][0]) / 2, (N[0][1] + N[1][1]) / 2]);
    const c = { id: uid(), k: 'forme', op: 1, wd: 1, d: cutO.d || 0, s: 1, ...(ms ? { ms } : sy()), ...(cutO.vf ? { vf: 1 } : {}) }; setN(p, c, N); const o = { ...c, wd: -1 }; if (Math.abs(area(Asm.cutPoly(p, o))) < Math.abs(area(Asm.cutPoly(p, c)))) { const M = Asm.nodes(p, c); c.wd = -1; setN(p, c, M) } return Math.abs(area(c.p)) < 30 ? null : c;
  }
  // ----- rainures -----
  const dir = c => { const a = (c.a || 0) * Math.PI / 180; return [Math.cos(a), Math.sin(a)] }, ends = (p, c) => { c = c.fl ? Asm.bake(p, c) : c; const u = dir(c), l = c.w / 2; return [[c.x - u[0] * l, c.y - u[1] * l], [c.x + u[0] * l, c.y + u[1] * l]] };
  const mkR = (p, s, o) => { return { id: uid(), k: 'rect', u: 'autre', x: 0, y: 0, w: 0, h: cutO.gw, d: r1(clamp(cutO.gd, .5, Math.max(1, p.t - 3))), s, ...sy(), ...o } };
  function line(p, c, A, B, G = []) {                                              // rainure de A à B, redressée si elle est presque droite
    const b = bb(p.p), dx = B[0] - A[0], dy = B[1] - A[1]; let a = Math.atan2(dy, dx) * 180 / Math.PI; if (guideOn && Math.abs(dy) < Math.abs(dx) * .14 || !dy) { B = [B[0], A[1]]; a = 0 } else if (guideOn && Math.abs(dx) < Math.abs(dy) * .14 || !dx) { B = [A[0], B[1]]; a = 90 } else { if (a > 90) a -= 180; if (a <= -90) a += 180; a = r1(a) }
    const l = hyp(...sub(B, A)); if (l < 5) return null; Object.assign(c, { x: R3((A[0] + B[0]) / 2), y: R3((A[1] + B[1]) / 2), w: r1(l), a }); if (!a) delete c.a; delete c.fl; const i = a === 90 ? 1 : 0, lo = Math.min(A[i], B[i]), hi = Math.max(A[i], B[i]); if (a === 0 || a === 90) if (lo <= (i ? b.y0 : b.x0) + .5 && hi >= (i ? b.y1 : b.x1) - .5) c.fl = 1; return c;
  }
  const wide = p => { const [w, h] = Asm.dims(p); return w >= h };
  // ----- branchements -----
  // poignées d'une découpe choisie ; null : pas de poignée à cette place
  function handles(p, c) {
    if (isH(c)) return [null]; if (Fo.is(c)) return Fo.handles(c);
    if (isF(c)) return [null, midC(p, c)]; if (c.k === 'arc') { const G = geoA(p, c), t = topA(p, c); return [null, G.pt(t, c.b), G.pt(t > 0 ? -G.l : G.l, 0)] } if (c.op) return [null, ...Asm.nodes(p, c)]; if (c.nd) { const q = bb(Asm.cutPoly(p, c)); return [[(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2], ...Asm.nodes(p, c)] }
    if (c.k === 'rect' && (c.u || c.a)) { const E = ends(p, c); return [[(E[0][0] + E[1][0]) / 2, (E[0][1] + E[1][1]) / 2], ...E] }
  }
  const sd = (c, s) => c.in ? c : { ...c, s }, topW = (p, c) => { const V = geoC(p, c).V, o = Asm.corners({ ...p, cuts: p.cuts.filter(q => q.id !== c.id) }).find(q => hyp(q.x - V[0], q.y - V[1]) < 1 && !!q.in === !!c.in); return o ? r1(o.m * (c.f === 1 ? Math.tan(o.th / 2) : 1) - .05) : 1e4 };
  // après un changement de découpe, les angles arrondis et les arêtes suivent les bords déplacés ; ceux qui n'existent plus sont retirés
  function follow(p, L) {
    const old = p.cuts || [], b8 = c => bb(Asm.cutPoly(p, c)), C = L.filter(c => ['rect', 'forme', 'rond'].includes(c.k) && !c.op).map(c => [old.find(q => q.id === c.id), c]).filter(([o, c]) => o && JSON.stringify(o) !== JSON.stringify(c)).map(q => q.map(b8));
    const M = q => { for (const [O, N] of C) if (q[0] > O.x0 - .1 && q[0] < O.x1 + .1 && q[1] > O.y0 - .1 && q[1] < O.y1 + .1) { const g = (v, a, b, c, d) => Math.abs(v - a) < .1 ? R3(c) : Math.abs(v - b) < .1 ? R3(d) : v; return [g(q[0], O.x0, O.x1, N.x0, N.x1), g(q[1], O.y0, O.y1, N.y0, N.y1)] } return q };
    if (C.length) L = L.map(c => { if (c.k === 'coin') { const [x, y] = M([c.x, c.y]); return { ...c, x, y } } if (c.E) return { ...c, E: c.E.map(e => { const a = M(e.a), b = M(e.b), s = hyp(e.m[0] - (e.a[0] + e.b[0]) / 2, e.m[1] - (e.a[1] + e.b[1]) / 2) < .5; return { ...e, a, b, m: s ? [R3((a[0] + b[0]) / 2), R3((a[1] + b[1]) / 2)] : M(e.m) } }) }; return c });
    for (const c of L.filter(c => c.in)) { const z = { ...p, cuts: L.filter(q => q !== c) }, o = Asm.corners(z).find(q => q.in && hyp(q.x - c.x, q.y - c.y) < .3); L = o ? L.map(q => q === c ? { ...c, w: Math.max(.5, Math.min(c.w, topW({ ...p, cuts: L }, c))) } : q) : z.cuts } return L;
  }
  // tirer une poignée ou dessiner ; undefined : l'outil d'origine s'en charge
  function draw(h, a, b, thr, D, S) {
    const p = h.q.p, B = bb(p.p);
    if (cutOn === 'chant' || cutOn === 'coll' && D.i === undefined) return null; if (D.i !== undefined && isH(D.c0)) return null; if (D.dot?.su) D.dot = null;
    if (D.dot) { const c = D.dot.c ? clone(D.dot.c) : null; if (c) { if (c.k === 'arc') return arcD(p, c, 1, b); const w = Math.min(pullC(p, c, b), topW(p, c)); c.w = w; if (c.k === 'angle') c.h = w; D.dc = 1; return T(p, c) } D.c1 ||= uid(); return T(p, sd({ ...D.dot.mk(b), id: D.c1 }, h.s)) }
    if (D.i !== undefined) {
      const c = clone(D.c0); if (D.i && Fo.is(c)) return Fo.drag(p, c, D.i, b, S); if (D.i === 0) return isF(c) || c.k === 'arc' || c.op ? null : c.nd && undefined;
      if (isF(c)) { c.w = r1(Math.min(pullC(p, c, b), topW(p, c))); if (c.k === 'angle') c.h = c.w; return T(p, c) }
      if (c.k === 'arc') return arcD(p, c, D.i, b);
      if (c.nd) { const X = S(b[0], 0), Y = S(b[1], 1); return T(p, putN(p, c, D.i - 1, [X.v, Y.v]), [X, Y]) }
      if (c.k === 'rect' && (c.u || c.a)) { const E = ends(p, c), o = E[D.i === 1 ? 1 : 0], X = S(b[0], 0), Y = S(b[1], 1); let q = [X.v, Y.v]; if (guideOn && Math.abs(q[1] - o[1]) < Math.abs(q[0] - o[0]) * .14) q[1] = o[1]; else if (guideOn && Math.abs(q[0] - o[0]) < Math.abs(q[1] - o[1]) * .14) q[0] = o[0]; const n = D.i === 1 ? line(p, c, q, o) : line(p, c, o, q); return n && T(p, n, [X, Y]) }
      return;
    }
    if (cutOn === 'fig') return Fo.make(p, h, a, b, S); if (cutOn === 'angle' || cutOn === 'arc') { D.dot = near(p, a); return D.dot ? draw(h, a, b, thr, D, S) : null }
    if (cutOn === 'courbe') { const L = D.tr ||= [a]; if (hyp(...sub(b, L.at(-1))) > 2) L.push(b); if (L.length < 4) return null; const c = mkO(p, L, thr); return c && T(p, { ...c, s: h.s }) }
    if (cutOn === 'forme') { const L = D.tr ||= [a]; if (hyp(...sub(b, L.at(-1))) > 3) L.push(b); if (L.length < 5) return null; let q = simp(L, Math.max(1.5, thr * (cutO.vf ? .3 : .4)), 24); if (q.length > 3 && hyp(...sub(q[0], q.at(-1))) < thr * 2) q = q.slice(0, -1); if (q.length < 3 || Math.abs(area(q)) < 30) return null; return T(p, setN(p, { ...newC('forme', h.s, sy()), ...(cutO.vf ? { vf: 1 } : {}) }, q)) }
    if (cutOn === 'rain') { const A = [S(a[0], 0), S(a[1], 1)], X = S(b[0], 0), Y = S(b[1], 1), c = line(p, mkR(p, h.s), A.map(q => q.v), [X.v, Y.v]); return c && T(p, c, [...A, X, Y]) }
  }
  function arcD(p, c, i, b) { const G = geoA(p, c), q = G.inv(b); if (i === 1) { if (q[1] < 0 && c.v === 1 || q[1] > 0 && c.v === -1 && Math.abs(q[0]) < G.l * .5) c.v = -c.v; c.b = clamp(rr(Math.abs(q[1])), 1, G.H - 5) } else { const w = clamp(rr(Math.abs(q[0]) * 2), 10, G.F); c.w = w > G.F - 8 ? 0 : w } return T(p, c) }
  // toucher la pièce choisie avec un outil ; vrai si c'est fait
  function tap(h, p) {
    if (cutOn === 'courbe') { toast('Tracez la courbe d’un bord à l’autre de la pièce. Vous pourrez ensuite déplacer ses points.', 5000); return true }
    if (h.dot?.su) { Su.put(h.dot.su); return true } if (cutOn === 'coll') { Su.tap(h); return true } if (cutOn === 'fig') { Fo.tap(h, p); return true } if (cutOn === 'chant') { const r = h.dot?.r || nearH(p, h.xy); if (r) tapH(p, r); return true }
    if (cutOn === 'angle' || cutOn === 'arc') { const q = h.dot || near(p, h.xy); if (q?.c) { cutId = { pid: p.id, id: q.c.id }; cRef() } else if (q) addCut(p, sd(q.tap(), h.s)); else toast('Il n’y a plus d’angle vif sur cette pièce.'); return true }
    if (cutOn === 'rain') { const v = !wide(p), x = snapC(p, h.xy[0], 0, 12).v, y = snapC(p, h.xy[1], 1, 12).v; addCut(p, mkR(p, h.s, { x, y, w: Asm.dims(p)[v ? 1 : 0], fl: 1, ...(v ? { a: 90 } : {}) })); return true }
  }
  // toucher une poignée : choisit un point de courbe
  function knob(i) { const c = theCut(); if (c?.nd && i > 0) { cutId.n = i - 1; cRef() } }
  const SYN = ['Sans symétrie', 'Symétrie gauche-droite', 'Symétrie haut-bas', 'Symétrie des deux côtés'];
  // ----- ce qu'on met dans une rainure : rien, un ruban LED, un câble, autre chose -----
  const isR = c => !!c && c.k === 'rect' && !!c.u && !c.pf, inR = c => c.u === 'led' ? 'led' : c.u === 'cable' ? 'cable' : c.no ? 'x' : 'autre', INR = [['led', 'Un ruban LED', 'led'], ['cable', 'Un câble', 'fil'], ['x', 'Autre chose', 'crayon'], ['autre', 'Rien', '']];
  const askR = c => (innerWidth < 700 ? '' : '<span class="msg">Dans cette rainure :</span>') + (innerWidth < 700 ? [['led', 'Ruban'], ['cable', 'Câble'], ['x', 'Autre'], ['autre', 'Rien']] : INR).map(([k, n, i]) => `<button class="b${inR(c) === k ? ' on' : ''}" data-cx="in_${k}" aria-pressed="${inR(c) === k}">${i ? ic(i) : ''}${n}</button>`).join('') + '<button class="b" data-cx="in_next">Autre rainure</button>' + Su.chips(innerWidth < 700) + Su.mini();
  // petit écran : la question prend la place des outils, sinon elle serait hors de vue
  const ask = () => { const c = theCut(); return innerWidth < 700 && (cutOn === 'rain' || cutOn === 'sel') && isR(c) ? askR(c) : '' };
  function putR(v) {
    const p = cutPart(), c = theCut(); if (!p || !isR(c)) return; if (v !== 'autre' && !(c.d > 0)) return toast('Cette rainure traverse le panneau. Donnez-lui une profondeur d’abord.', 5000); edit(() => { const { no, lt, li, ...k } = c, q = { ...k, u: v === 'led' || v === 'cable' ? v : 'autre', ...(v === 'x' ? { no: no || 'autre chose' } : {}), ...(v === 'led' && lt ? { lt, li } : {}) }; cPut(p, p.cuts.map(e => e === c ? q : e)); Fil.groove(p.id, c.id, v === 'cable') });
    openD.cuts = true; if (v === 'led') { if (mv === '3d' && !Lu.on) Lu.toggle(true); toast('Ruban posé. Sa couleur et la taille de la rainure se règlent dans « Découpes ».', 5000) } else if (v === 'cable') { openD.cabs = true; toast(c.h < 7 || c.d < 5 ? `Câble posé. Un câble LED fait environ 5 mm : une rainure de 10 × 10 serait plus à l’aise.` : 'Câble posé. Branchez ses deux bouts dans « Câbles ».', 6000) } if (v !== 'led' && Lu.on && !Lu.has(F0())) Lu.toggle(false); cRef();
  }
  function bar() {                                                                // réglages de l'outil actif
    if (!cutOn) return ''; if (cutOn === 'coll') return Su.bar(); { const c = theCut(); if (isR(c) && (cutOn === 'rain' || cutOn === 'sel')) return askR(c) } const I = (k, l, v, z = 5, ph = '') => `<label class="ck rgx">${l}<input class="in" id="cut${k}" inputmode="decimal" value="${String(v || '').replace('.', ',')}" placeholder="${ph}" size="${z}"></label>`, B = (x, t, on, i) => `<button class="b${on ? ' on' : ''}" data-cx="${x}">${i ? ic(i) : ''}${t}</button>`; let h = '';
    if (cutOn === 'angle') h += [[1, 'Arrondi'], [0, 'Coupé droit'], [2, 'Creusé']].map(([f, n]) => B('f' + f, n, cutO.f === f)).join('') + I('r', cutO.f ? 'Rayon' : 'Retrait', cutO.r) + B('all', 'Tous');
    if (cutOn === 'chant') { const p = partC(cSel()), N = p ? faceN(p) : ['Dessus', 'Dessous'], u = !p || upS(p) > 0; return [[1, 'Arrondi'], [0, 'Chanfrein']].map(([f, n]) => B('hf' + f, n, cutO.cf === f)).join('') + I('c', cutO.cf ? 'Rayon' : 'Retrait', cutO.cr) + [[1, u ? N[0] : N[1]], [2, u ? N[1] : N[0]], [3, 'Les deux']].map(([k, n]) => B('hh' + k, n, cutO.ch === k)).join('') + B('hall', 'Tout le tour') }
    if (cutOn === 'arc') h += [[1, 'Creusé'], [-1, 'Bombé'], [2, 'Vague']].map(([f, n]) => B('v' + f, n, cutO.v === f)).join('');
    if (cutOn === 'fig') h += Fo.bar(6); if (cutOn === 'rect' || cutOn === 'oblong') h += B('obl', 'Bouts ronds', cutOn === 'oblong');
    if (cutOn === 'courbe' || cutOn === 'forme') h += B('vf', cutO.vf ? 'Angles vifs' : 'Trait lissé', !cutO.vf);
    if (cutOn === 'sel') return h + Su.mini(); if (cutOn === 'rain') h += `<label class="ck rgx"><select class="in" id="cutg" aria-label="Taille de la rainure">${RAINS.map((g, i) => `<option value="${i}"${i === cutO.gi ? ' selected' : ''}>${i ? `${g[2]} × ${g[3]}, ${g[1].toLowerCase().replace('led', 'LED')}` : 'Taille au choix'}</option>`).join('')}</select></label>` + I('w', 'Largeur', cutO.gw) + I('p', 'Profondeur', cutO.gd);
    else if (cutOn !== 'scie' && cutOn !== 'angle' && cutOn !== 'arc') h += I('d', 'Profondeur', cutO.d, 9, 'traversante'); if (cutOn !== 'scie') h += B('sy', SYN[cutO.sy], cutO.sy, 'sym'); if (cutOn === 'rain') h += Su.chips(innerWidth < 700); return h;
  }
  function input(e) { if (Lg.input(e)) return true; if (e.target.id === 'cutsh') { if (e.target.value) Fo.click({ fo: e.target.value }); return true } const i = e.target.id, n = num(e.target.value, NaN); if (!/^cut[rwpdgc]$/.test(i || '')) return false; if (i === 'cutd') cutO.d = n > 0 ? n : 0; else if (i === 'cutg') { const g = RAINS[cutO.gi = +e.target.value]; [cutO.gw, cutO.gd] = [g[2], g[3]]; barA(F0()) } else if (i === 'cutc') { if (n > 0) { cutO.cr = r1(n); setH() } } else if (n > 0) cutO[{ cutr: 'r', cutw: 'gw', cutp: 'gd' }[i]] = n; return true }
  // l'outil règle aussi les arêtes choisies
  function setH() { const c = theCut(), p = cutPart(); if (!c || !isH(c)) return; const L = p.cuts.map(q => { if (q !== c) return q; const { bf, ...k } = q, n = { ...k, ...faO(p), f: cutO.cf }; n.w = Math.min(cutO.cr, maxH(p, n)); return n }); putH(p, L, c.id) }
  function click(x) {
    if (x.startsWith('in_')) { if (x === 'in_next') { cutId = null; if (cutOn !== 'rain') return setCut('rain'); setHud('Tracez la rainure suivante sur la pièce'); return cRef() } return putR(x.slice(3)) } if (x === 'champ') { openD.cuts = true; return setCut('chant') } if (x === 'hall') { const p = partC(cSel()); return p ? allH(p) : toast('Touchez d’abord la pièce.') } if (/^h[fh]\d/.test(x)) { cutO[x[1] === 'f' ? 'cf' : 'ch'] = +x[2]; setH(); return barA(F0()) }
    const f = F0(), id = cSel(), p = id && partC(id), c = theCut(); if (x === 'obl') { cutId = null; return setCut(cutOn === 'oblong' ? 'rect' : 'oblong') } if (x === 'sy') cutO.sy = (cutO.sy + 1) % 4; else if (x === 'vf') cutO.vf = cutO.vf ? 0 : 1; else if (/^f\d/.test(x)) cutO.f = +x[1]; else if (x[0] === 'v') cutO.v = +x.slice(1);
    else if (x === 'all') { if (!p) return toast('Touchez d’abord la pièce.'); const L = Asm.corners(p).map(q => mkC(p, q, Math.min(cutO.r, maxC(q) / 2 - .02))).map(({ sy, ...c }) => c); if (!L.length) return toast('Il n’y a plus d’angle vif sur cette pièce.'); edit(() => { cPick(id); cutId = null; cPut(p, [...(p.cuts || []), ...L]) }); return toast(`${L.length} angle${L.length > 1 ? 's' : ''} fait${L.length > 1 ? 's' : ''}.`) }
    else if (x === 'coin') { openD.cuts = true; if (cutO.f === undefined) cutO.f = 1; return setCut('angle') }
    else if (x === 'solo') { soloOn = !soloOn; return cRef(1) }
    else if (x === 'side') return chgCut(k => { k.wd = -(k.wd || 1); k.p = Asm.cutPoly(p, k).map(q => q.map(R3)) });
    else if (x === 'cvf') return chgCut(k => { k.vf = k.vf ? 0 : 1; Object.assign(k, setN(p, k, Asm.nodes(p, k))) });
    else if (x === 'pts') return chgCut(k => { const L = Asm.cutPoly(p, k), t = bb(L); k.vf = 1; Object.assign(k, setN(p, k, simp([...L, L[0]], Math.max(.5, hyp(t.x1 - t.x0, t.y1 - t.y0) / 200), 24).slice(0, -1))) });
    else if (x === 'padd') return chgCut(k => { const N = Asm.nodes(p, k), n = N.length, L = k.op ? n - 1 : n, m = k.ms ? Math.ceil((n - 1) / 2) : L, at = i => N[(i + 1) % n]; let b = 0; for (let i = 1; i < m; i++) if (hyp(...sub(N[i], at(i))) > hyp(...sub(N[b], at(b))) + .5) b = i; const q = k.vf ? [(N[b][0] + at(b)[0]) / 2, (N[b][1] + at(b)[1]) / 2] : Asm.smooth(N, !k.op)[b * 8 + 4]; if (k.ms && b !== n - 2 - b) N.splice(n - 1 - b, 0, mirN(p, k, q)); N.splice(b + 1, 0, q); Object.assign(k, setN(p, k, N)) });
    else if (x === 'pdel') { const i = cutId?.n; return chgCut(k => { const N = Asm.nodes(p, k), n = N.length; if (n <= 3) return toast('Il faut garder au moins trois points.'); let D = [i]; if (k.ms) D = [...new Set([i, n - 1 - i])]; if (k.op && D.some(j => j === 0 || j === n - 1)) return toast('Les deux bouts de la courbe restent sur le bord.'); if (n - D.length < 3) return; Object.assign(k, setN(p, k, N.filter((_, j) => !D.includes(j)))) }) }
    else if (x === 'hto') { const c = theCut(); return putH(p, p.cuts.map(q => q === c ? (({ E, ...k }) => ({ ...k, to: 1 }))(q) : q), c.id) }
    else if (x === 'full') return chgCut(k => { if (k.fl) { Object.assign(k, Asm.bake(p, k)); delete k.fl } else { k.a = Math.abs(k.a || 0) > 45 ? 90 : 0; if (!k.a) delete k.a; k.fl = 1 } });
    barA(f); if (mv === '3d') V3.marks(); else cRef(1);
  }
  // champs d'une découpe choisie ; undefined : champs d'origine
  function fields(p, c, n, Q) {
    const dp = Q('d', 'Profondeur', c.d > 0 ? c.d : '', { ph: 'traversante' }) + (c.d > 0 ? Sx('a.c.s', 'Creusé dans', c.s < 0 ? -1 : 1, [[1, 'Face A'], [-1, 'Face B']]) : ''), SY = c.ms ? '' : Sx('a.c.sy', 'Symétrie', c.sy || 0, SYN.map((n, i) => [i, n])), B = (x, t) => `<button class="b" data-cx="${x}">${t}</button>`;
    if (isH(c)) { const N = faceN(p), k = c.bf ? 3 : c.s < 0 ? 2 : 1; return { g: Q('w', c.f ? 'Rayon' : 'Retrait', c.w) + Sx('a.c.f', 'Forme', c.f || 0, [[1, 'Arrondi'], [0, 'Chanfrein']]) + Sx('a.c.fa', 'Arêtes', k, [[1, N[0]], [2, N[1]], [3, 'Les deux']]) + '<span></span>', b: c.to ? '' : B('hto', 'Tout le tour'), h: 'Avec l’outil « Arêtes », touchez un bord pour l’ajouter ou le retirer.' } }
    if (c.in) return { g: Q('w', c.f ? 'Rayon' : 'Retrait', c.w) + Sx('a.c.f', 'Forme', c.f || 0, [[1, 'Arrondi'], [0, 'Coupé droit'], [2, 'Bombé']]) + SY + '<span></span>', b: '' };
    if (isF(c)) return { g: Q('w', c.f ? 'Rayon' : 'Retrait', c.w) + Sx('a.c.f', 'Forme', c.f || 0, [[1, 'Arrondi'], [0, 'Coupé droit'], [2, 'Creusé']]) + (c.k === 'angle' && !c.f ? Q('hh', 'Retrait en hauteur', c.h) + '<span></span>' : '') + dp + SY, b: '' };
    if (c.k === 'arc') { const G = geoA(p, c); return { g: Q('b', 'Flèche', c.b) + Sx('a.c.v', 'Forme', c.v, [[1, 'Creusé'], [-1, 'Bombé'], [2, 'Vague']]) + Q('aw', 'Longueur', c.w || '', { ph: 'tout le bord' }) + (c.w ? Q('o', 'Décalage du milieu', c.o || 0) : '<span></span>') + dp + SY, b: c.v === 2 ? B('mi', 'Inverser le sens') : '' } }
    if (c.nd) return { g: (c.op ? '' : Q('w', 'Largeur', r1(n.q.x1 - n.q.x0)) + Q('h', 'Hauteur', r1(n.q.y1 - n.q.y0)) + Q('l', 'Au bord gauche', n.l) + Q('u', 'Au bas', n.u)) + (cutId?.n >= 0 && c.nd[cutId.n] ? (q => Q('nx', `Point ${cutId.n + 1}, depuis la gauche`, r1(q[0] - n.b.x0)) + Q('ny', `Point ${cutId.n + 1}, depuis le bas`, r1(q[1] - n.b.y0)))(Asm.nodes(p, c)[cutId.n]) : '') + dp + SY, b: (c.op ? B('side', 'Enlever l’autre côté') : '') + B('cvf', c.vf ? 'Lisser' : 'Angles vifs') + B('padd', 'Ajouter un point') + (cutId?.n >= 0 ? B('pdel', 'Retirer ce point') : ''), h: 'Tirez les points bleus pour changer la courbe. Touchez un point pour taper sa position.' };
    if (c.k === 'rect' && (c.u || c.a)) { const a = Math.abs(c.a || 0), fl = c.fl; return { g: (c.u && !c.pf ? Sx('a.c.us', 'Dans la rainure', inR(c), INR.map(q => q.slice(0, 2))) + (c.no ? F('a.c.no', 'Quoi ?', c.no, { t: 1 }) : c.u === 'led' || c.u === 'cable' ? Sx('a.c.rz', 'Taille courante', Math.max(0, RAINS.findIndex(g => g[2] === c.h && g[3] === c.d)), RAINS.map((g, i) => [i, i ? `${g[1]}, ${g[2]} × ${g[3]}` : 'Au choix']).filter(([i]) => !i || RAINS[i][0] === c.u)) : '<span></span>') : '') + (c.u === 'led' && !c.pf ? Sx('a.c.lt', 'Lumière', c.lt || 'c', Object.entries(Led.TE).map(([k, v]) => [k, v[0]])) + Sx('a.c.li', 'Intensité', c.li || 2, Object.entries(Led.IT).map(([k, v]) => [k, v[0]])) : '') + Q('d', 'Profondeur', c.d > 0 ? c.d : '', { ph: 'traversante' }) + Q('h', 'Largeur', c.h) + (fl ? '<span></span>' : Q('w', 'Longueur', c.w)) + (fl && a === 90 ? '' : Q('u', 'Au bas', n.u) + Q('t', 'Au haut', n.t)) + (fl && a !== 90 ? '' : Q('l', 'Au bord gauche', n.l) + Q('r', 'Au bord droit', n.r)) + Q('a', 'Inclinaison (°)', c.a || 0) + (c.d > 0 ? Sx('a.c.s', 'Creusé dans', c.s < 0 ? -1 : 1, [[1, 'Face A'], [-1, 'Face B']]) : '') + SY, b: B('full', fl ? 'Longueur au choix' : 'D’un bord à l’autre'), h: c.u === 'led' ? 'Vérifiez la largeur et la profondeur sur la fiche de votre profilé.' : c.u === 'cable' ? 'Branchez ses bouts dans la partie « Câbles ».' : c.pf ? 'Rainure du profilé LED posé sur cette pièce.' : c.no ? '' : 'Rainure vide. Vous pouvez y mettre un ruban LED, un câble ou autre chose.' } }
    return { g: (Fo.is(c) ? Q('a', 'Angle (°)', c.a || 0) : '') + SY, add: 1 };
  }
  // valeur tapée ; vrai si le champ est traité
  function field(k, v, c, n, p) {
    if (Fo.field(k, v, c)) return true;
    if (isH(c)) { if (k === 'w' && v > 0) c.w = Math.min(r1(v), maxH(p, c)); else if (k === 'f') c.f = v; else if (k === 'fa') { delete c.bf; c.s = v === 2 ? -1 : 1; if (v === 3) c.bf = 1; c.w = Math.min(c.w, maxH(p, c)) } return true } if (c.in && k === 'w') { c.w = clamp(r1(v), 1, topW(p, c)); return true }
    if (k === 'sy') { if (v) c.sy = v; else delete c.sy } else if (k === 'li') c.li = v; else if (k === 'rz') { const g = RAINS[v]; if (v && g) { c.h = g[2]; c.d = Math.min(g[3], r1(p.t - 3)) } } else if (k === 'w' && isF(c)) { c.w = Math.max(1, r1(v)); if (c.k === 'angle') c.h = c.w } else if (k === 'hh') c.h = Math.max(1, r1(v)); else if (k === 'b') c.b = clamp(r1(v), 1, geoA(p, c).H - 2); else if (k === 'v') c.v = v; else if (k === 'aw') c.w = v > 0 && v < geoA(p, c).F - .5 ? r1(v) : 0; else if (k === 'o') c.o = r1(v);
    else if (k === 'a') { c.a = r1(((v + 90) % 180 + 180) % 180 - 90); if (c.a === -90) c.a = 90; if (c.fl && c.a && c.a !== 90) { Object.assign(c, { ...Asm.bake(p, { ...c, a: 0 }), a: c.a }); delete c.fl } if (!c.a) delete c.a }
    else if ((k === 'nx' || k === 'ny') && c.nd) { const i = cutId.n, q = [...Asm.nodes(p, c)[i]]; q[k === 'ny' ? 1 : 0] = (k === 'ny' ? n.b.y0 : n.b.x0) + v; Object.assign(c, putN(p, c, i, q)) }
    else if ((k === 'w' || k === 'h') && c.nd && !c.op) { const i = k === 'h' ? 1 : 0, m = v / (i ? n.q.y1 - n.q.y0 : n.q.x1 - n.q.x0), o = (i ? n.q.y0 + n.q.y1 : n.q.x0 + n.q.x1) / 2; if (v > 0) Object.assign(c, setN(p, c, Asm.nodes(p, c).map(q => q.map((t, j) => j === i ? (t - o) * m + o : t)))) }
    else return false; return true;
  }
  // champs qui ne sont pas des nombres ; vrai si c'est traité
  function text(k, val) { if (k === 'us') putR(val); else if (k === 'lt') chgCut(c => { c.lt = val }); else if (k === 'no') chgCut(c => { c.no = String(val).replace(/[<>&"]/g, '').trim().slice(0, 40) || 'autre chose' }); else return false; return true }
  return { ask, text, follow, faceN, isH, dots, handles, draw, tap, knob, bar, input, click, fields, field, setN, geoA, isF, ends };
})();
let soloOn = false;
// ---------- pièces sous le doigt ----------
// Toucher un endroit où plusieurs pièces se superposent les propose toutes : la pièce cachée se choisit sans déplacer celle du dessus.
const Pile = (() => {
  let L = [], n = 0, t0 = 0; const el = () => $('#pile'), soon = ms => { clearTimeout(t0); if ($('#mview').clientHeight < 430) t0 = setTimeout(() => { L = []; draw() }, ms) };   // petit écran : la liste s'efface pour laisser la pièce visible
  function show(ids, made) { L = ids; n = made ? H.u.length : 0; draw(); soon(3500) }
  function draw() { const e = el(), f = F0(); if (!e) return; const cur_ = cutOn || isA(f) ? cSel() : selE?.k, N = id => cutOn || isA(f) ? partC(id)?.n : El.info(f, id)?.n, S = L.map(id => [id, N(id)]).filter(q => q[1]); e.hidden = S.length < 2; if (S.length < 2) return void (e.innerHTML = ''); e.innerHTML = `<span class="msg">Sous le doigt</span>` + S.map(([id, t]) => `<button class="b${id === cur_ || !cutOn && (isA(f) ? selA.includes(id) : El.has(f, id)) ? ' on' : ''}" data-pile="${esc(id)}">${esc(t)}</button>`).join('') + `<button class="ib" data-pile="" aria-label="Fermer">×</button>` }
  function click(id) { if (!id) { L = []; return draw() } const f = F0(), k = L; if (n && H.u.length === n) hist(H.u, H.r); n = 0; if (cutOn || !isA(f)) { if (cutOn) { cPick(id); cutId = null; drawM(); setHud(`« ${partC(id)?.n} » est choisie, même si une autre pièce la couvre`) } else El.pick(id) } else { selA = multiA ? selA.includes(id) ? selA.filter(i => i !== id) : [...selA, id] : [id]; drawM() } L = k; draw(); soon(1500) }
  return { show, draw, click, clear() { if (L.length) { L = []; draw() } } };
})();
