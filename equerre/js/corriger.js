// Corriger une alerte : corrections proposées, essayées sur une copie, montrées avant d'être appliquées
// Une correction n'est proposée que si, une fois essayée, l'alerte disparaît sans qu'une autre apparaisse ou s'aggrave.
// option : { n titre, d détail, c coût (la moins chère est conseillée), ax axe du changement, ids pièces ou objets changés, go() applique au projet courant }
IC.corr = 'M4 20l9-9M14.500 3.500a5 5 0 00-4.500 7l3.500 3.500a5 5 0 006.500-6l-3 3-3-1-1-3 3-3a5 5 0 00-1.500-.5z';
const Corr = (() => {
  const c2 = v => Math.round(v * 100) / 100, mm = v => fr(Math.round(v * 10) / 10, 1) + ' mm', q_ = n => `« ${n} »`, GEO = ['chev', 'croise', 'traverse', 'plafond', 'pente'];
  const TY = [...GEO, 'cogne', 'sag', 'haut'], can = c => TY.includes(c?.ty) && !(c.ty === 'sag' && !c.f);
  const flat = L => L.flatMap(c => c.all ? c.all.map(q => ({ ...c, ...q, all: 0, ty: 'croise' })) : [c]), look = () => flat(Al.all());
  const sig = c => [c.ty || '', c.f?.id, c.it?.id, c.it2?.id, c.op?.id, (c.ids || []).join(), c.k, c.ty ? '' : c.t.replace(/[\d\s,.]+/g, '#')].join('|');
  // ---------- essai sur une copie ----------
  const now = () => ({ furn: P.furn, room: P.room });
  function within(S, fn) { const P0 = P, u = H.u; P = { ...P0, furn: S.furn, room: S.room }; try { return fn() } finally { P = P0; H.u = u } }
  function attempt(S, go, fid) {                                                 // projet après correction, sans toucher au vrai
    const N = { furn: S.furn.map(f => f.id === fid ? clone(f) : f), room: clone(S.room) }; return within(N, () => { if (fid) H.u = [JSON.stringify([S.furn, S.room, {}])]; go(); if (fid) Jm.sync(); restack(P); return { furn: P.furn, room: P.room } });
  }
  function news(A0, S, c) {                                                      // ce que la correction ferait apparaître ou aggraverait ; null : l'alerte est toujours là
    const M = new Map(); for (const a of A0) M.set(sig(a), Math.max(M.get(sig(a)) ?? 0, a.g || 0)); const s = sig(c); const N = within(S, look); return N.some(a => sig(a) === s) ? null : N.filter(a => { const k = sig(a); return a.l && !(M.has(k) && (a.g || 0) <= M.get(k) + .6) });
  }
  const fidOf = o => o.f || null;
  function solve(S, c, max = 6) {                                                // corrections valables, la conseillée d'abord
    const A0 = within(S, look), L = within(S, () => raw(c)).sort((a, b) => a.c - b.c), o = []; for (const q of L) { if (o.length >= max) break; try { const N = attempt(S, q.go, fidOf(q)); const w = news(A0, N, c); if (w && (!w.length || c.ty === 'haut' && w.every(a => a.l < 2))) o.push({ ...q, S: N, w: w.map(a => a.t) }) } catch (e) { console.warn('correction écartée', e) } } return o;
  }
  const raw = c => c.ty === 'chev' ? [...pairR(c.it, c.it2), ...pairR(c.it2, c.it)] : c.ty === 'croise' ? pairF(c) : c.ty === 'traverse' ? wall(c) : c.ty === 'plafond' || c.ty === 'pente' ? ceil(c) : c.ty === 'cogne' ? door(c) : c.ty === 'sag' ? sag(c) : c.ty === 'haut' ? [{ n: `Mettre à ${mm(c.v)}`, d: `Hauteur ${mm(c.f.H)} → ${mm(c.v)}`, c: 1, f: c.f.id, ids: [], go: () => resizeF(P.furn.find(f => f.id === c.f.id), 'H', c.v) }] : [];

  // ---------- éléments du plan ----------
  const DN = ['Largeur', 'Profondeur', 'Hauteur'], itOf = id => P.room.it.find(q => q.id === id), furOf = it => it.f && P.furn.find(f => f.id === it.f), free = it => it.o && OBJ[it.o]?.cat === 'repere' || it.o === 'credence';
  // réglable : volume libre, ou meuble à fabriquer présent une seule fois
  const cutable = it => it.f ? !!furOf(it) && furOf(it).kind !== 'libre' && !furOf(it).dj && P.room.it.filter(q => q.f === it.f).length === 1 : free(it) && !it.ls;
  const loc = (it, p) => rotP(p[0] - it.x, p[1] - it.y, -(it.r || 0), [0, 0]), span = (L, f) => { const v = L.map(f); return [Math.min(...v), Math.max(...v)] };
  const riders = b => P.room.it.filter(q => q.on && q !== b && under(q, P) === b).map(q => ({ q, l: loc(b, [q.x, q.y]), r: (q.r || 0) - (b.r || 0) }));
  function shiftIt(id, d) { const it = itOf(id), R = riders(it); it.x = c2(it.x + d[0]); it.y = c2(it.y + d[1]); if (d[2]) { it.e = c2((it.e || 0) + d[2]); delete it.on } Plan.carry(it, R) }
  // raccourcit du côté s de l'axe ax, l'autre bout ne bouge pas
  function trimIt(id, ax, s, v) {
    const it = itOf(id), s0 = itSize(it, P), f = furOf(it); if (ax === 2) { if (f) resizeF(f, 'H', v); else it.h = v; if (s < 0) { it.e = c2((it.e || 0) + s0[2] - itSize(it, P)[2]); delete it.on } return }
    if (f) resizeF(f, ax ? 'D' : 'W', ax ? v - (s0[1] - f.D) : v); else it[ax ? 'd' : 'w'] = v; const k = -s * (s0[ax] - itSize(it, P)[ax]) / 2, m = rotP(ax ? 0 : k, ax ? k : 0, it.r || 0, [0, 0]); it.x = c2(it.x + m[0]); it.y = c2(it.y + m[1]);
  }
  const trimO = (it, ax, s, v, x = {}) => { const z = itSize(it, P), w = Math.floor(v * 10 + .001) / 10, cut = z[ax] - w; return cut < .05 || z[ax] <= 40 || w < 40 || cut > z[ax] / 2 || !cutable(it) || isLk(it, P) || it.f && s < 0 && ax === 2 ? [] : [{ n: `Réduire ${q_(z[3])} de ${mm(cut)}`, d: `${DN[ax]} ${mm(z[ax])} → ${mm(w)}`, c: cut + (it.f ? 40 : 0) + z[0] * z[1] * z[2] / 1e9, ax: ax === 2 ? 2 : axW(it, ax), ids: [it.id], f: it.f || 0, go: () => trimIt(it.id, ax, s, w), ...x }] };
  const axW = (it, ax) => { const u = rotP(ax ? 0 : 1, ax ? 1 : 0, it.r || 0, [0, 0]); return Math.abs(u[0]) > Math.abs(u[1]) ? 0 : 1 };
  const DIR = d => d[2] ? d[2] > 0 ? 'vers le haut' : 'vers le bas' : Math.abs(d[0]) > Math.abs(d[1]) ? d[0] > 0 ? 'vers la droite' : 'vers la gauche' : d[1] > 0 ? 'vers le bas du plan' : 'vers le haut du plan';
  const moveO = (it, d, k = 25) => isLk(it, P) ? [] : [{ n: `Décaler ${q_(itSize(it, P)[3])} de ${mm(Math.hypot(...d))}`, d: DIR(d) + (d[2] ? `, à ${mm((it.e || 0) + d[2])} du sol` : ''), c: Math.hypot(...d) + k, ax: d[2] ? 2 : Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 1, ids: [it.id], go: () => shiftIt(it.id, d) }];
  function pairR(a, b) {                                                          // A laisse la place à B
    a = itOf(a.id); b = itOf(b.id); if (!a || !b || isLk(a, P)) return []; const s = itSize(a, P), t = itSize(b, P), ea = a.e || 0, eb = b.e || 0, C = corners(b, P).map(p => loc(a, p)), o = [], up = v => Math.ceil(v * 10 - .001) / 10;
    for (const ax of [0, 1]) { const [p, q] = span(C, v => v[ax]), h = s[ax] / 2; o.push(...trimO(a, ax, 1, p + h), ...trimO(a, ax, -1, h - q)) }
    o.push(...trimO(a, 2, 1, eb - ea), ...trimO(a, 2, -1, ea + s[2] - eb - t[2]));
    const U = []; for (const it of [a, b]) for (const w of [0, 90]) { const u = rotP(1, 0, (it.r || 0) + w, [0, 0]); if (!U.some(v => Math.abs(v[0] * u[0] + v[1] * u[1]) > .9999)) U.push(u) }
    for (const u of U) { const f = p => p[0] * u[0] + p[1] * u[1], A = span(corners(a, P), f), B = span(corners(b, P), f); for (const m of [up(B[1] - A[0]), -up(A[1] - B[0])]) if (Math.abs(m) <= 1000) o.push(...moveO(a, [c2(u[0] * m), c2(u[1] * m), 0])) }
    if (!a.on) for (const m of [up(eb + t[2] - ea), -up(ea + s[2] - eb)]) if (Math.abs(m) <= 150 && ea + m >= 0) o.push(...moveO(a, [0, 0, m], 30)); return o;
  }
  function wall(c) {                                                             // ramène dans la pièce, ou raccourcit
    const it = itOf(c.it.id), o = []; if (!it || isLk(it, P)) return o; const K = corners(it, P), z = itSize(it, P), V = []; for (const w of walls(P.room)) { const D = K.map(p => (p[0] - w.a[0]) * w.n[0] + (p[1] - w.a[1]) * w.n[1]), m = -Math.min(...D); if (m < .5 || Math.max(...D) < 0) continue; const T = span(K, p => (p[0] - w.a[0]) * w.u[0] + (p[1] - w.a[1]) * w.u[1]); if (T[1] < 0 || T[0] > w.l) continue; const g = Math.ceil(m * 10 - .001) / 10; V.push([w.n[0] * g, w.n[1] * g]);
      const n = rotP(w.n[0], w.n[1], -(it.r || 0), [0, 0]); for (const ax of [0, 1]) if (Math.abs(n[ax]) > .9999) o.push(...trimO(it, ax, -Math.sign(n[ax]), z[ax] - m)) }
    V.forEach(v => o.push(...moveO(it, [c2(v[0]), c2(v[1]), 0], 5))); for (let i = 0; i < V.length; i++) for (let j = 0; j < i; j++) o.push(...moveO(it, [c2(V[i][0] + V[j][0]), c2(V[i][1] + V[j][1]), 0], 6)); return o;
  }
  function ceil(c) { const it = itOf(c.it.id); if (!it) return []; const g = Math.ceil(c.g * 10 - .001) / 10, z = itSize(it, P); return [...trimO(it, 2, 1, z[2] - g), ...((it.e || 0) >= g && !it.on ? moveO(it, [0, 0, -g], 0) : [])] }
  function door(c) {                                                             // porte de la pièce : l'ouvrir autrement
    const q = P.room.op.find(q => q.id === c.op.id); if (!q || P.room.lk || q.lk || Ty.lkq(P.room, q)) return []; const O = id => P.room.op.find(q => q.id === id), o = []; if (q.t !== 'porte2') o.push({ n: 'Changer les charnières de côté', d: 'La porte s’ouvre de l’autre côté.', c: 1, ids: [], go: () => { const p = O(q.id); if (p.inv) delete p.inv; else p.inv = 1 } }); o.push({ n: 'Ouvrir la porte vers l’extérieur', d: 'Vérifiez qu’il y a la place derrière.', c: 2, ids: [], go: () => { O(q.id).ext = 1 } }); return o;
  }

  // ---------- pièces d'un meuble ----------
  const AX = ['vers la droite', 'vers le haut', 'vers l’avant'], AN = ['vers la gauche', 'vers le bas', 'vers l’arrière'], furn = id => P.furn.find(f => f.id === id);
  function pairF(c) {
    const f = furn(c.f.id), [p, q] = (c.ids || []).map(id => f?.parts?.find(p => p.id === id)), o = []; if (!p || !q) return o; const vol = p => Math.abs(area(p.p)) * p.t;
    for (const [A, B] of [[p, q], [q, p]]) {
      if (A.lk || A.mk || A.deco) continue; const id = A.id, F = f.id, P_ = () => furn(F).parts.find(p => p.id === id), D = Asm.dims(A), m = Asm.mat(A.r), W = Ct.solid(B).flatMap(s => s.V), twin = A.jm ? ' Les pièces jumelles changent aussi.' : '';
      if (!A.cyl && Asm.orient(A)) { const L = W.map(v => { const d = Asm.sub(v, A.c); return [0, 1].map(j => m[0][j] * d[0] + m[1][j] * d[1] + m[2][j] * d[2]) }), b = bb(A.p), E = [[b.x0, b.x1], [b.y0, b.y1]];
        for (const ax of [0, 1]) { const [lo, hi] = span(L, v => v[ax]); for (const s of [1, -1]) { const v = Math.floor((s > 0 ? lo - E[ax][0] : E[ax][1] - hi) * 10 + .001) / 10, cut = D[ax] - v; if (cut < .05 || v < 40 || cut > D[ax] / 2) continue; const w = [0, 1, 2].findIndex(i => Math.abs(m[i][ax]) > .5), sw = Math.sign(m[w][ax]) * s;
          o.push({ n: `Raccourcir ${q_(A.n)} de ${mm(cut)}`, d: `${mm(D[ax])} → ${mm(v)}${twin && '.' + twin}`, c: cut + vol(A) / 1e9, ax: w, ids: [id], f: F, go: () => { const p = P_(), a = Asm.bbx([p]); Asm.resize(p, ax, v); const b = Asm.bbx([p]); p.c[w] = c2(p.c[w] + (sw > 0 ? a.a[w] - b.a[w] : a.b[w] - b.b[w])) } }) } }
        const n = Ct.notch(A, B); if (n) { const a = clone(A); a.cuts = [...(a.cuts || []), n]; const S = Asm.shape(a); if (Asm.regions(S.T).length === 1 && !S.S.some(s => Asm.regions(s.L).length !== 1) && (n.d ? A.t - n.d >= 3 : S.T.length > 1 || S.T[0].length > A.p.length)) o.push({ n: `Creuser ${q_(A.n)}`, d: `${n.d ? `Sur ${mm(n.d)} de profondeur` : 'De part en part'}, ${fr(n.w, 1)} × ${mm(n.h)}, ajusté sans jeu${twin && '.' + twin}`, c: 15 + n.w * n.h * (n.d || A.t) / 1e7, ids: [id], f: F, go: () => { const p = P_(); p.cuts = [...(p.cuts || []), { ...n, id: uid() }] } }) } }
      const ids = Asm.withG(f, [id]); if (ids.includes(B.id) || f.parts.some(p => ids.includes(p.id) && p.lk)) continue; const old = Ct.inside(f, ids).filter(i => i !== B.id);
      for (const i of [0, 1, 2]) for (const s of [1, -1]) { const r = Ct.free(f, ids, old, [[i, s]]); if (r && r.x > .04 && r.x <= 600) o.push({ n: `Décaler ${q_(A.n)} de ${mm(r.x)}`, d: `${(s > 0 ? AX : AN)[i]}${ids.length > 1 ? `, avec son groupe de ${ids.length} pièces` : ''}`, c: r.x + 10 + vol(A) / 1e9, ax: i, ids, f: F, go: () => furn(F).parts.forEach(p => { if (ids.includes(p.id)) p.c = p.c.map((v, k) => c2(v + r.d[k])) }) }) }
    } return o;
  }
  function sag(c) {                                                              // planche qui plie : plus épaisse, ou portée au milieu
    const f = furn(c.f.id), F = f.id, o = [], T = [19, 22, 25, 28, 30, 38, 40, 50]; if (isA(f)) {
      const p = f.parts.find(p => p.id === c.ids?.[0]); if (!p) return o; const id = p.id, Q = () => furn(F).parts.find(p => p.id === id); if (!p.lk) T.filter(v => v > p.t + .5).forEach((v, i) => o.push({ n: `Passer à ${mm(v)} d’épaisseur`, d: `${q_(p.n)}, ${mm(p.t)} aujourd’hui. Les pièces voisines s’ajustent.`, c: 10 + i, one: 'ep', ids: [id], f: F, go: () => { const R = { n: new Set() }; Rc.one(furn(F), Q(), v, 'ext', R); if (R.biais) throw new Error('biais') } }));
      if (c.gap) { const b = Asm.bbx([p]), { u, m } = c.gap, t = p.t, below = f.parts.filter(q => q !== p && !q.deco).map(q => Asm.bbx([q])).filter(q => q.a[u] < m - t / 2 && q.b[u] > m + t / 2 && q.b[2 - u] > b.a[2 - u] + 5 && q.a[2 - u] < b.b[2 - u] - 5 && q.b[1] <= b.a[1] + .5).map(q => q.b[1]), y0 = Math.max(Math.min(0, Asm.bbx(f.parts).a[1]), ...below), h = r1(b.a[1] - y0), w = r1(b.b[2 - u] - b.a[2 - u]); if (h > 60 && !(f.mur && !below.length)) o.push({ n: 'Ajouter un montant au milieu', d: `Sous ${q_(p.n)}, ${fr(h, 1)} × ${fr(w, 1)} × ${mm(t)}`, c: 5, ids: [], f: F, go: () => { const g = furn(F), n = { ...Asm.box('Montant', w, h, t, p.m), r: u ? [0, 0, 0] : [0, 90, 0], c: [0, y0 + h / 2, 0] }; n.c[u] = c2(m); n.c[2 - u] = c2((b.a[2 - u] + b.b[2 - u]) / 2); if (p.ep) n.ep = p.ep; if (p.eo) n.eo = p.eo; g.parts.push(n) } }) }
    } else if (c.k) { const C = El.info(f, c.k); if (!C || C.th !== 1 || Lk.of(f, c.k)) return o; const t0 = C.bx[1][1] - C.bx[1][0]; T.filter(v => v > t0 + .5).forEach((v, i) => o.push({ n: `Passer à ${mm(v)} d’épaisseur`, d: `${C.name}, ${mm(t0)} aujourd’hui`, c: 10 + i, one: 'ep', ids: [], f: F, go: () => { const g = furn(F); for (const k of new Set(c.ks || [c.k])) { const q = El.info(g, k, build(g)); if (q && !Lk.of(g, k)) El.thick(q, v) } El.tidyPo(g) } })) }
    return o;
  }

  // ---------- petit dessin : avant en pointillé, après en plein ----------
  const hull = L => { const p = L.map(q => [c2(q[0]), c2(q[1])]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = L => { const s = []; for (const q of L) { while (s.length > 1 && x(s.at(-2), s.at(-1), q) <= 0) s.pop(); s.push(q) } s.pop(); return s }; return [...h(p), ...h([...p].reverse())] };
  // volumes d'un objet du plan (x, y du plan, hauteur) ou d'une pièce (x, hauteur, profondeur)
  const vols = (S, c, id) => c.f ? (() => { const p = S.furn.find(f => f.id === c.f.id)?.parts?.find(p => p.id === id); return p ? Ct.solid(p).map(s => s.V) : [] })() : (() => { const it = S.room.it.find(q => q.id === id); if (!it) return []; const Q = { ...P, ...S }, z = itSize(it, Q), e = it.e || 0; return [corners(it, Q).flatMap(p => [[p[0], p[1], e], [p[0], p[1], e + z[2]]])] })();
  const aabb = V => [0, 1, 2].map(i => span(V.flat(), v => v[i]));
  let nC = 0; function pic(S, c, opt, w = 150, h = 110) {
    const I = c.f ? c.ids : [c.it2?.id, c.it.id]; if (!I?.[0] || !I[1]) return ''; const A = vols(S, c, I[0]), B = vols(S, c, I[1]); if (!A.length || !B.length) return ''; const a = aabb(A), b = aabb(B), O = [0, 1, 2].map(i => [Math.max(a[i][0], b[i][0]), Math.min(a[i][1], b[i][1])]), sz = O.map(q => q[1] - q[0]), Z = [0, 1, 2].sort((i, j) => sz[j] - sz[i]), drop = opt?.ax === undefined ? Z[0] : Z.find(i => i !== opt.ax), up = c.f ? 1 : 2; let [i, j] = [0, 1, 2].filter(k => k !== drop); if (i === up) [i, j] = [j, i];
    const fl = j === up ? -1 : 1, R = Math.max(25, 1.5 * Math.max(...[i, j].map(k => Math.min(sz[k], 400)))), k = Math.min(w, h) / 2 / R, cx = (O[i][0] + O[i][1]) / 2, cy = (O[j][0] + O[j][1]) / 2, path = V => V.map(v => 'M' + hull(v.map(q => [w / 2 + (q[i] - cx) * k, h / 2 + fl * (q[j] - cy) * k])).map(q => q.map(v => clamp(v, -900, 900).toFixed(1)).join(' ')).join('L') + 'Z').join(''), N = opt?.S || S, id = 'coc' + ++nC, A1 = path(vols(N, c, I[0])), B1 = path(vols(N, c, I[1])), dash = opt ? I.filter(q => opt.ids.includes(q)).map(q => `<path d="${path(q === I[0] ? A : B)}" class="d"/>`).join('') : '';
    return `<svg class="cop" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${A1}"/></clipPath></defs><path d="${A1}" class="a"/><path d="${B1}" class="b"/>${opt ? '' : `<path d="${B1}" class="x" clip-path="url(#${id})"/>`}${dash}</svg>`;
  }
  const legend = c => { const S = now(), n = c.f ? c.ids?.map(i => c.f.parts?.find(p => p.id === i)?.n) : c.it2 && [c.it2, c.it].map(q => itSize(q, P)?.[3]); return n?.[1] ? `<p class="col"><i class="ca"></i>${esc(n[0])}<i class="cb"></i>${esc(n[1])}</p>` : '' };

  // ---------- application ----------
  function apply(S) { begin(); P.furn = S.furn; P.room = S.room; Plan.load(P, true); after() }
  const live = c => look().find(q => sig(q) === sig(c));
  const same = L => flat(L).filter(c => GEO.includes(c.ty));
  // une alerte : choisir la correction
  function open(c, back) {
    const c1 = c.all ? flat([c])[0] : live(c); if (!c1) { toast('Cette alerte a déjà disparu.'); return back?.() } c = c1; const S = now(); let L = solve(S, c, 12); if (c.ty === 'sag') { let n = 0; L = L.filter(o => !o.one || n++ < 2) } L = L.filter(o => o.c <= Math.max(90, 5 * L[0].c)).slice(0, 5); const lk = c.it && [c.it, c.it2].filter(Boolean).every(q => isLk(q, P)); let k = 0;
    dialog('Corriger', `<p class="cot">${esc(c.t)}</p><div class="cir">${Cible.pic(c)}<div>${Cible.legend(c)}</div></div>${L.length && (c.it2 || c.ty === 'croise') ? `<div class="cow">${pic(S, c, null, 260, 130)}<div><b>Maintenant, de près</b>${legend(c)}</div></div>` : ''}${L.length ? `<div class="col2" role="radiogroup" aria-label="Correction">${L.map((o, i) => `<label class="coo"><input type="radio" name="co" value="${i}"${i ? '' : ' checked'}>${pic(S, c, o)}<span><b>${esc(o.n)}</b><small>${esc(o.d[0].toUpperCase() + o.d.slice(1))}</small>${o.w.map(t => `<small class="cw">Ensuite : ${esc(t)}</small>`).join('')}${i ? '' : '<em>Conseillé</em>'}</span></label>`).join('')}</div>` : `<div class="warn"><p>${lk ? 'Ces éléments sont bloqués. Débloquez-en un pour le corriger.' : 'Je n’ai pas trouvé de correction qui règle ce point sans créer un autre problème. Touchez « Voir » pour le modifier à la main.'}</p></div>`}<footer class="cof"><button class="b" data-k="back">Retour</button><button class="b" data-k="see">Voir</button>${c.ty === 'chev' || c.ty === 'croise' ? '<button class="b" data-k="ok">C’est voulu, garder ainsi</button>' : ''}${L.length ? `<button class="b pri" data-k="go">Appliquer</button>` : ''}</footer>`, d => {
      d.addEventListener('change', e => { if (e.target.name === 'co') k = +e.target.value });
      d.addEventListener('click', e => { const q = e.target.closest('button')?.dataset.k; if (!q) return; if (q === 'see') { d.close(); return Cible.show(c) } if (q === 'ok') { Al.mute(c); d.close(); return back ? back('Gardé ainsi. L’alerte reste dans « Revoir ».') : toast('Gardé ainsi.') } if (q === 'back') { d.close(); return back?.() } if (q === 'go') { const o = L[k]; d.close(); done(o.S, `${o.n} : c’est fait.`, back) } });
    });
  }
  function done(S, t, back) { apply(S); const u = H.u.at(-1); if (back) back(t, () => { if (H.u.at(-1) === u) hist(H.u, H.r); back('Correction annulée.') }); else toast(t, 6000, ['Annuler', () => { if (H.u.at(-1) === u) hist(H.u, H.r) }]) }
  // toutes les alertes de place : une correction conseillée pour chacune, à décocher au besoin
  function plan(skip) {
    let S = now(); const T = [], no = new Set(), seen = new Set(); for (let i = 0; i < 150; i++) {
      const c = within(S, () => same(Al.act2())).find(c => !seen.has(sig(c))); if (!c) break; seen.add(sig(c)); if (skip.has(sig(c))) { T.push({ c, off: 1 }); continue } const o = solve(S, c, 1)[0]; if (!o) { no.add(sig(c)); T.push({ c, no: 1 }); continue } T.push({ c, o, S0: S }); S = o.S;
    } return { T, S };
  }
  function all(back) {
    const skip = new Set(), draw = () => {
      const { T, S } = plan(skip), n = T.filter(q => q.o).length, L = T.filter(q => !q.no), N = T.filter(q => q.no); const old = $('#dlg .dc')?.scrollTop, sc = $('#dlg').scrollTop;
      dialog('Corriger plusieurs alertes', `<p>${n ? `Voici ce que l’appli propose. Décochez ce que vous préférez garder ou régler vous-même. Rien ne change avant « Appliquer ».` : 'Aucune correction cochée.'}</p><div class="cog">${L.map((q, i) => `<label class="coo"><input type="checkbox" data-n="${i}"${q.o ? ' checked' : ''}>${q.o ? within(q.S0, () => pic(q.S0, q.c, q.o)) : pic(now(), q.c, null, 150, 110)}<span><b>${esc(q.o ? q.o.n : 'Garder ainsi')}</b><small>${q.o ? esc(q.o.d[0].toUpperCase() + q.o.d.slice(1)) + '<br>' : ''}${esc(q.c.t)}</small></span></label>`).join('')}</div>${N.length ? `<div class="warn"><p>${N.length > 1 ? `${N.length} alertes restent à régler` : 'Une alerte reste à régler'} à la main :</p>${N.map(q => `<p>${esc(q.c.t)}</p>`).join('')}</div>` : ''}<footer class="cof"><button class="b" data-k="back">Retour</button><button class="b pri" data-k="go"${n ? '' : ' disabled'}>Appliquer ${n > 1 ? `les ${n} corrections` : 'la correction'}</button></footer>`, d => {
        d.scrollTop = sc; if (old) $('.dc', d).scrollTop = old; d.addEventListener('change', e => { const i = e.target.dataset.n; if (i === undefined) return; const s = sig(L[i].c); if (e.target.checked) skip.delete(s); else skip.add(s); draw() });
        d.addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (k === 'back') { d.close(); back?.() } if (k === 'go') { d.close(); done(S, `${n} correction${n > 1 ? 's appliquées' : ' appliquée'}.`, back) } });
      });
    }; draw();
  }
  return { can, open, all, same, solve, plan, now, attempt, sig, look, within };
})();
