var Bcache = f => build(f);
// Meuble évolutif : phases d'un même meuble, chacune utilisable, ajoutées selon le budget et le temps. Calculs seuls, sans écran : Stock peut reprendre ce fichier.
// f.ep = { l: [{ id, n nom, b budget TTC }], mk: phase à fabriquer maintenant ('' = tout), led: phase des lumières, pl: { calque du plan: phase montrée } }
// Une pièce porte ep = phase où elle arrive (absent = la première) et eo = phase où elle est retirée (absent = elle reste).
// Un mécanisme (f.mk) porte aussi ep et eo ; il n'arrive jamais avant les pièces qui le portent.
// Assemblage : dans la pièce. Meuble calculé : dans les réglages de l'élément (po) ou de la pièce ajoutée (extra).
const Ep = (() => {
  const on = f => !!f?.ep?.l?.length, L = f => f.ep.l, ix = (f, id) => { const i = id ? L(f).findIndex(q => q.id === id) : 0; return i < 0 ? 0 : i }, libre = f => f.kind === 'libre';
  const ST = /^(cg|cd|fg|fd|pt|pl|ft|(ds|do|pi|fo|p|l|c)\d+)$/, node = (f, p) => p.split('.').reduce((n, i) => n?.k?.[i], f.tree);
  // réglages d'un élément d'un meuble calculé, d'après sa clé « case|élément » ; mk : les crée s'il n'y en a pas
  function slot(f, k, mk) { const i = k.indexOf('|'), a = k.slice(0, i), e = k.slice(i + 1); if (/^x\d+$/.test(e)) return f.extra?.[+e.slice(1)]; const n = a ? node(f, a) : ST.test(e) ? f : f.tree; return !n ? undefined : mk ? (n.po ||= {})[e] ||= {} : n.po?.[e] }
  const rng = (f, s) => { const i = ix(f, s?.ep), o = s?.eo ? ix(f, s.eo) : 99; return [i, o > i ? o : 99] };
  function at(f, k) {                                                            // [phase d'arrivée, phase de retrait] ; un caisson suit sa façade, les pieds suivent le bas du meuble
    let s = slot(f, k); if (/\|b\d+$/.test(k) && !s?.ep && !s?.eo) s = slot(f, k.replace(/b(\d+)$/, 't$1')); if (k === '|ft') { const r = ['|do0', '|cg'].map(q => at(f, q)); return r[0][0] <= r[1][0] ? r[0] : r[1] } return rng(f, s);
  }
  const no = (a, b) => (a._o ?? 99) <= (b._i ?? 0) || (b._o ?? 99) <= (a._i ?? 0);                    // jamais présentes en même temps
  const apart = (f, p, q) => { if (!on(f)) return false; const [a, b] = rng(f, p), [c, d] = rng(f, q); return b <= c || d <= a };
  const mark = (f, B) => { for (const p of B.parts) if (!p.mk) [p._i, p._o] = libre(f) ? rng(f, p.ref) : p.k ? at(f, p.k) : [0, 99]; if (B.mk) mech(f, B); B.en = 1; return B };
  // phase d'un mécanisme : la sienne, ou celle de la dernière pièce dont il dépend (tablette, montants de chaque côté, pièces entraînées, mécanisme relié)
  function mech(f, B) {
    const R = B.parts.filter(p => !p.mk && !p.deco && !p.mv && !['facade', 'tiroir'].includes(p.cat)), box = p => { const b = bb(p.poly); return [b.x0, b.x1, b.y0, b.y1, p.z0, p.z1] };
    for (const g of B.mk) {
      const D = [...(g.X || [])], N = g.N; if (N?.S) { const s = box(N.S), zm = (s[4] + s[5]) / 2; D.push(N.S, ...R.filter(p => { const b = box(p); return p !== N.S && b[3] > N.y0 + 2 && b[2] < N.y0 + 40 && b[4] < zm && b[5] > zm && (Math.abs(b[1] - N.x0) < 4 || Math.abs(b[0] - N.x1) < 4) })) }
      const [i, o] = rng(f, g.m); g._mi = Math.max(0, ...D.map(p => p._i ?? 0)); g._i = Math.max(i, g._mi); g._o = Math.min(o, ...D.map(p => p._o ?? 99));
    }
    for (let n = 0; n < 8; n++) for (const g of B.mk) { const q = g.m.ln && B.mk.find(q => q.id === g.m.ln); if (q) { g._mi = Math.max(g._mi, q._i); g._i = Math.max(g._i, q._i); g._o = Math.min(g._o, q._o) } }
    for (const g of B.mk) for (const p of [...g.P, ...g.fixP]) [p._i, p._o] = [g._i, g._o];
  }
  const here = (p, i) => (p._i ?? 0) <= i && (p._o ?? 99) > i;

  // ---------- quincaillerie d'un meuble calculé, recomptée sur les pièces présentes ----------
  function hwOf(B, L_) {
    const h = { ch: 0, coul: {}, taq: 0, poi: 0, tringle: [], pieds: 0, verin: 0, rail: 0 }, S = new Set(), rail = new Set();
    for (const p of L_) {
      const e = (p.k || '').split('|')[1] || '';
      if (p.deco) { if (p.n === 'Poignée') h.poi++; else if (p.n === 'Poussoir' || p.n === 'Poussoir de tiroir') (h.push ||= { p: 0, t: 0 })[p.n === 'Poussoir' ? 'p' : 't']++; else if (p.n === 'Profilé poignée') { const b = bb(p.poly); (h.pfl ||= []).push(r1(Math.max(b.x1 - b.x0, b.y1 - b.y0))) } if (e === 'tr') { const b = bb(p.poly); h.tringle.push(r1(b.x1 - b.x0)) } if (e === 'ft' && !p.rd) h.pieds++; continue }
      if (p.cat === 'facade' && p.mv?.t === 'p') { const b = bb(p.poly), v = b.y1 - b.y0; h.ch += v < 900 ? 2 : v < 1600 ? 3 : v < 2000 ? 4 : 5 }
      if (p.cat === 'facade' && (p.mv?.t === 'a' || p.mv?.t === 'b')) { h.ch += 2; h.verin += 2 }
      if (/^b\d+$/.test(e) && !S.has(p.k)) { S.add(p.k); const n = Math.round(p.mv.d / .7); h.coul[n] = (h.coul[n] || 0) + 1 }
      if (/^e\d+$/.test(e)) h.taq += 4; if (/^pc\d+$/.test(e)) rail.add(p.k.split('|')[0]);
    }
    for (const a of rail) { const c = B.cells.find(c => c.path.join('.') === a); if (c) h.rail += c.x1 - c.x0 } return h;
  }
  // assemblage venu d'un meuble décomposé : sa quincaillerie se partage d'après le nom des pièces
  function hwL(U, L_) {
    const h = U.f.hw; if (!h) return U.hw; const n = (X, t) => X.filter(p => t.test(p.n)).length, k = t => { const a = n(U.parts, t); return a ? n(L_, t) / a : null }, R = (v, t, d = 1) => { const q = k(t); return Math.round((v || 0) * (q ?? d)) }, ti = /façade de tiroir|tiroir, façade/i, first = L_.some(p => (p._i ?? 0) === 0) ? 1 : 0, o = { ...clone(h), ch: R(h.ch, /^(porte|abattant)/i), taq: R(h.taq, /étagère/i), poi: R(h.poi, /^poignée/i), verin: R(h.verin, /^abattant/i), pieds: R(h.pieds, /^pied/i, first), coul: {} };
    if (h.push) o.push = { p: R(h.push.p, /^poussoir$/i), t: R(h.push.t, /^poussoir de tiroir$/i) }; if (h.pfl) o.pfl = h.pfl.slice(0, R(h.pfl.length, /^profilé poignée$/i)); for (const c in h.coul) { const v = R(h.coul[c], ti); if (v) o.coul[c] = v } o.tringle = (h.tringle || []).slice(0, R(h.tringle?.length, /^tringle/i)); if (h.rail && !k(/coulissante/i)) o.rail = 0; return o;
  }
  const hwMinus = (a, b) => { const o = { ...a, coul: {}, tringle: [...a.tringle] }; for (const k of ['ch', 'taq', 'poi', 'pieds', 'verin', 'rail']) o[k] = Math.max(0, (a[k] || 0) - (b[k] || 0)); for (const k in a.coul) { const v = a.coul[k] - (b.coul[k] || 0); if (v > 0) o.coul[k] = v } for (const v of b.tringle) { const i = o.tringle.indexOf(v); if (i >= 0) o.tringle.splice(i, 1) } if (a.push) o.push = { p: Math.max(0, a.push.p - (b.push?.p || 0)), t: Math.max(0, a.push.t - (b.push?.t || 0)) }; if (a.pfl) { o.pfl = [...a.pfl]; for (const v of b.pfl || []) { const i = o.pfl.indexOf(v); if (i >= 0) o.pfl.splice(i, 1) } } return o };

  // ---------- le meuble à une phase ----------
  const memo = new Map(), keep = (M, k, v, n = 60) => { M.set(k, v); if (M.size > n) M.delete(M.keys().next().value); return v };
  // d : seulement ce qui est à fabriquer dans cette phase ; sinon le meuble tel qu'il est à la fin de la phase
  function work(f, i, d) {
    const k = JSON.stringify([f, i, !!d]), c = memo.get(k); if (c) return c; const g = clone(f), q = L(f)[i]; g.id = f.id + '~' + q.id; g.name = `${f.name}, ${q.n}`; g._e = i; if (d) g._d = 1; delete g.vs; delete g.vn;
    if (libre(f)) { g._all = clone(f.parts); g.parts = g.parts.filter(p => { const [a, b] = rng(f, p); return a <= i && b > i }) }
    const li = f.ep.led ? ix(f, f.ep.led) : 0; if (i < li || d && i > li) { delete g.led; delete g.eli; delete g.fil } return keep(memo, k, g, 40);
  }
  const src = f => typeof P === 'undefined' || f?._e === undefined ? f : P.furn.find(q => q.id === f.id.split('~')[0]) || f;
  const whole = f => { const { _e, _d, _all, ...g } = f; if (_all) g.parts = _all; return g };
  const b0 = build; build = f => !on(f) ? b0(f) : f._e === undefined ? full(f) : state(f);
  function full(f) { const B = mark(f, b0(f)); if (libre(f) && B.warn.length && B.parts.some(p => p._o < 99)) B.warn = [...new Set(L(f).flatMap((_, i) => Bcache(work(f, i)).warn))]; return B }
  function state(g) {
    const F = whole(g), i = g._e, U = mark(F, b0(F)), was = p => i > 0 && here(p, i - 1); let B;
    if (libre(g)) { B = Asm.buildA(g); const M = new Map(U.parts.filter(p => p.ref).map(p => [p.ref.id, p])); for (const p of B.parts) { const u = M.get(p.ref.id); [p._i, p._o] = [u._i, u._o] } B.hw = hwL(U, B.parts) }
    else {
      const parts = U.parts.filter(p => here(p, i) && !p.rd && !p.mk).map(p => ({ ...p })); B = { ...U, f: g, parts, warn: [], hw: hwOf(U, parts) }; delete B.vp; const h = g.kind === 'caisson' && g.base === 'pieds' ? Math.max(+g.bh, 0) : +g.vp?.h || 0, vp = feet(g, parts, h); if (vp) B.vp = vp;
    } delete B.en; delete B.mk;
    if (U.mk) { const M = new Map(U.mk.map(q => [q.id, q])), mk = F.mk.filter(m => M.has(m.id) && here(M.get(m.id), i)); if (mk.length && B.parts.length) { Mk.attach(B, { ...g, mk }); for (const q of B.mk) { const u = M.get(q.id); q._i = u._i; q._o = u._o; for (const p of [...q.P, ...q.fixP]) [p._i, p._o] = [u._i, u._o] } } }
    if (g.ob?.some(q => q.ap) && typeof Ap !== 'undefined') { const h = Ap.hwOf(g, B); if (h.length) g.ap = { hw: h }; else delete g.ap }      // fixation sur les meubles du dessous : comptée quand la pièce posée dessus arrive
    B.U = U; B.sh = libre(g) ? Asm.sub(B.off, U.off) : [0, 0, 0];
    // repère de chaque pièce, celles des mécanismes comprises
    const ids = B => { const M = new Map(Jt.pids(B)), N = {}; for (const p of B.parts) if (p.mk) M.set(p, `mk:${p.mk}:${N[p.mk] = (N[p.mk] ?? -1) + 1}`); return M };
    // perçages : calculés une fois sur le meuble entier, pour qu'un trou prévu d'avance tombe au même endroit à chaque phase
    let H = null, E = null; const own_ = () => {
      if (E) return E; H = Jt.holes(U); const I = ids(U), J = ids(B), M = new Map(H.L.map(q => [I.get(q.p), q])), mv = c => Asm.sub(c, B.sh), id = new Set(J.values()), Q = Jt.boxes(B).map(q => ({ ...q, A: (M.get(J.get(q.p))?.H || []).map(h => ({ ...h, c: mv(h.c) })) }));
      const n = { tour: 0, vis: 0, lam: 0, exc: 0 }; for (const [t, a, b] of H.nk || []) if (a <= i && b > i) n[t]++; const G = H.G.filter(q => q.id.split('>').every(v => id.has(v))).map(q => ({ ...q, c: mv(q.c), ...(q.e ? { e: mv(q.e) } : {}) })); return E = { Q, n, G };
    };
    B.hl = () => { const { Q, n, G } = own_(), l = Q.map(({ A, ...q }) => ({ ...q, H: A.filter(h => (h.en ?? 0) <= i && (h.eo ?? 99) > i) })).filter(q => q.H.length); return { L: l, n, G } };
    B.pl = () => { const { Q, n, G } = own_(); return { L: Q.filter(q => !q.p.old).map(({ A, ...q }) => ({ ...q, H: A.filter(h => (h.eo ?? 99) > i).map(h => h.en > i ? { ...h, ph: L(g)[h.en]?.n } : h) })).filter(q => q.H.length), n, G } };
    if (g._d && i > 0) {                                                          // ce qui est déjà en place reste dessiné, mais ne compte plus
      const prev = Bcache(work(F, i - 1)); B._p = prev; B._s = Bcache(work(F, i)); B.hw = hwMinus(B.hw, prev.hw); const pv = (prev.vp || []).map(v => [v.x + (prev.sh?.[0] || 0) - B.sh[0], v.z + (prev.sh?.[2] || 0) - B.sh[2]]), dejaV = v => pv.some(q => Math.hypot(q[0] - v.x, q[1] - v.z) < 3); if (B.vp) B.vp = B.vp.filter(v => !dejaV(v));
      for (const p of B.parts) { const ft = p.rd && pv.some(q => { const b = bb(p.poly); return Math.hypot((b.x0 + b.x1) / 2 - q[0], (p.z0 + p.z1) / 2 - q[1]) < 3 }); if (p.rd ? !ft : !was(p)) continue; p.old = 1; if (p.mk) { const q = B.mk.find(q => q.id === p.mk); if (q) q.old = 1 } p.rep = `« ${p.n} »`; if (p.deco) { p.cat = 'deja'; delete p.mv; if (!libre(g)) p.k = '|old' } }
      B.out = U.parts.filter(p => p._o === i && !p.deco);
    } return B;
  }
  const c0 = Bcache, cache = new Map(); Bcache = f => { if (f?._e === undefined) return c0(f); const k = JSON.stringify(f), c = cache.get(k); return c || keep(cache, k, build(f)) };
  // meuble décomposé en pièces : chaque pièce garde sa phase
  { const x0 = Asm.explode; Asm.explode = (B, ...r) => { const o = x0(B, ...r); if (B.en && on(B.f)) B.parts.filter(p => !p.rd).forEach((p, j) => { const q = o[j]; if (!q) return; delete q.ep; delete q.eo; if (p._i > 0) q.ep = L(B.f)[p._i].id; if (p._o < 99) q.eo = L(B.f)[p._o].id }); return o } }
  const last = f => L(f).length - 1, mkI = f => f.ep.mk && L(f).some(q => q.id === f.ep.mk) ? ix(f, f.ep.mk) : -1, gone = f => Bcache(f).parts.some(p => p._o < 99);
  // meuble à compter : la phase choisie dans « À fabriquer maintenant », sinon le meuble terminé
  function use(f) { if (!on(f) || f._e !== undefined) return f; const m = mkI(f); if (m >= 0) return work(f, m, 1); if (!gone(f)) return f; const g = clone(work(f, last(f))); g.id = f.id; g.name = f.name; return g }

  // ---------- débit et quincaillerie d'une phase ----------
  { const f0 = cutList; cutList = Bs => f0(Bs.some(l => l.B._p) ? Bs.map(l => l.B._p ? { ...l, B: { ...l.B, parts: l.B.parts.filter(p => !p.old) } } : l) : Bs) }
  {
    const h0 = hardware; hardware = Bs => {
      const D = Bs.filter(l => l.B._p); if (!D.length) return h0(Bs); const N = Bs.filter(l => !l.B._p), M = new Map(), add = (R, k) => R.forEach(([n, v, u]) => { const q = n + '|' + u, e = M.get(q) || [n, 0, u]; e[1] += v * k; M.set(q, e) }); if (N.length) add(h0(N), 1);
      for (const l of D) { const R = new Map(), put = (B, k) => h0([{ ...l, f: B.f, B, name: B.f.name }]).forEach(([n, v, u]) => { const q = n + '|' + u, e = R.get(q) || [n, 0, u]; e[1] += v * k; R.set(q, e) }); put(l.B._s, 1); put(l.B._p, -1); add([...R.values()].filter(e => e[1] > .004), 1) } cutList(Bs); return [...M.values()].map(([n, v, u]) => [n, Math.round(v * 100) / 100, u]);
    };
  }

  // ---------- contrôle de chaque phase ----------
  const boxB = B => { const I = Jt.pids(B); return B.parts.filter(p => !p.deco && !p.mk).map(p => { const b = bb(p.poly), o = B.sh || [0, 0, 0]; return { p, id: I.get(p), a: [b.x0 + o[0], b.y0 + o[1], p.z0 + o[2]], b: [b.x1 + o[0], b.y1 + o[1], p.z1 + o[2]] } }) };
  const tolOf = (a, b, g) => [a, b].some(q => q.p.cat === 'tiroir' || /tiroir/i.test(q.p.n)) ? 14.5 : Math.max(3.5, g + .5), ov = (a, b, k) => Math.min(a.b[k], b.b[k]) - Math.max(a.a[k], b.a[k]), touch_ = (a, b, t) => { const v = [0, 1, 2].map(k => ov(a, b, k)); return v.every(x => x > -t) && v.filter(x => x > 2).length > 1 };
  // meubles du dessous qui portent celui-ci (appuis.js) : ils comptent comme des pieds
  const under = (f, B) => typeof Ap === 'undefined' || !f.ob?.some(q => q.ap) ? [] : Ap.ext(f, B).map(q => ({ p: { ...q.p, cat: 'pied', mk: 1 }, ex: 1, a: Asm.add(q.a, B.sh || [0, 0, 0]), b: Asm.add(q.b, B.sh || [0, 0, 0]) }));
  function held(B, y0, hang, gap, X = []) {                                               // pièces reliées au sol ou au mur, de proche en proche
    const A = boxB(B), S = new Set(A.filter(q => q.a[1] < y0 || hang && q.a[2] < 12 || X.some(r => Math.abs(q.a[1] - r.b[1]) < 3 && ov(q, r, 0) > 4 && ov(q, r, 2) > 4))), T = [...S]; while (T.length) { const q = T.pop(); for (const r of A) if (!S.has(r) && touch_(q, r, tolOf(q, r, gap))) { S.add(r); T.push(r) } } return { A, S };
  }
  const horiz = q => q.p.or !== 'hs' && q.b[1] - q.a[1] <= 60 && (q.b[1] - q.a[1]) * 4 < Math.min(q.b[0] - q.a[0], q.b[2] - q.a[2]);
  // bouts d'un panneau horizontal qui ont un appui
  function ends(q, A) { const u = q.b[0] - q.a[0] >= q.b[2] - q.a[2] ? 0 : 2, w = 2 - u, r = [0, 0], l = q.b[u] - q.a[u]; for (const s of A) { if (s === q || ['facade', 'fond', 'etagere', 'tiroir'].includes(s.p.cat) || horiz(s) && s.p.cat !== 'pied') continue; const un = Math.abs(s.b[1] - q.a[1]) < 3 && ov(s, q, 0) > 4 && ov(s, q, 2) > 4, si = ov(s, q, 1) > 4 && ov(s, q, w) > 8; for (const e of [0, 1]) { const v = e ? q.b[u] : q.a[u]; if (un && s.a[u] < v + l * .3 && s.b[u] > v - l * .3 || si && Math.min(Math.abs(s.a[u] - v), Math.abs(s.b[u] - v)) < 3.5) r[e] = 1 } } return r }
  const uniqN = X => { const M = new Map(); for (const p of X) M.set(p.n, (M.get(p.n) || 0) + 1); return [...M].map(([n, k]) => k > 1 ? `${k} × ${n}` : n) }, list_ = X => { const N = uniqN(X); return N.length > 4 ? [...N.slice(0, 4), `${N.length - 4} autres`].join(', ') : N.join(', ') };
  const chk = new Map();
  // [{ add: pièces ajoutées, out: pièces retirées, w: [{ l, t, ids, k, fix }] }] ; fix = pièces à avancer dans cette phase
  function check(f, load = 20) {
    const key = JSON.stringify([f, load]), c = chk.get(key); if (c) return c; const N = L(f), U = Bcache(f), n = N.length, B = N.map((_, i) => Bcache(work(f, i))), gap = f.fit === 'encastre' ? +f.gap || 3 : 3, all = boxB(U), hang = !!f.mur && f.mur.s !== 'bas' && (f.mur.s !== 'moi' || !!f.mur.h), y0 = Math.min(...all.map(q => q.a[1]), 1e9) + 13, ex = B.map(b => under(b.f, b)), fin = held(B[n - 1], y0, hang, gap, ex[n - 1]), okF = new Set([...fin.S].map(q => q.id)), idx = p => ({ ids: libre(f) ? [p.ref?.id] : undefined, k: libre(f) ? undefined : p.k });
    const sag = B_ => { B_ = { ...B_, parts: B_.parts.filter(p => !p.mk) }; const g = libre(f) ? B_.f : Asm.fresh('x', Asm.explode({ ...B_, en: 0 })); if (!libre(f) && B_.f.ob) g.ob = B_.f.ob; if (f.mur) g.mur = f.mur; return new Map(portees(g, libre(f) ? B_ : Asm.buildA(g), load).map(q => [q.t, q])) }, sagF = sag(B[n - 1]), slim = (A, X) => { const g = [...A.filter(q => q.a[1] < y0), ...X], a = [0, 2].map(k => Math.min(...g.map(q => q.a[k]))), b = [0, 2].map(k => Math.max(...g.map(q => q.b[k]))); let m = 0, x = 0, z = 0, h = 0; for (const q of A) { const v = (q.p.L * q.p.l * q.p.e) / 1e9 * rhoM(q.p.m); m += v; x += v * (q.a[0] + q.b[0]) / 2; z += v * (q.a[2] + q.b[2]) / 2; h = Math.max(h, q.b[1]) } return { x: x / m, z: z / m, a, b, h: h - y0 + 13, d: b[1] - a[1], g: g.length } }, slF = slim(fin.A, ex[n - 1]);
    const o = N.map((ph, i) => {
      const w = [], add = (l, t, p, fix) => w.push({ l, t, ...(p ? idx(p) : {}), ...(fix ? { fix } : {}) }), X = B[i].parts.filter(p => !p.deco), nu = X.filter(p => p._i === i), out = U.parts.filter(p => !p.deco && p._o === i); if (!X.length) { add(2, 'Aucune pièce dans cette phase.'); return { add: nu, out, w } }
      const { A, S } = held(B[i], y0, hang, gap, ex[i]), air = A.filter(q => !S.has(q)), bad = new Set(air), lat = q => all.filter(r => r.p._i > i && touch_(q, r, tolOf(q, r, gap)));
      if (i < n - 1) {
        const F_ = air.filter(q => okF.has(q.id) || !fin.A.some(r => r.id === q.id)); if (F_.length) { const R = [...new Set(F_.flatMap(lat))].map(r => r.p); add(2, `${list_(F_.map(q => q.p))} : rien ne ${F_.length > 1 ? 'les' : 'la'} tient encore.${R.length ? ` Il faut aussi ${list_(R)}, prévu plus tard.` : ''}`, F_[0].p, R.length ? R : null) }
        const E = []; for (const q of A) { if (bad.has(q) || !horiz(q) || q.a[1] < y0) continue; const e = ends(q, [...A, ...ex[i]]), z = fin.A.find(r => r.id === q.id), t = z ? ends(z, [...fin.A, ...ex[n - 1]]) : [1, 1]; if (e[0] + e[1] < 2 && t[0] + t[1] === 2) { E.push([q, e]); bad.add(q) } }
        for (const [t, T] of [['ne tient que d’un côté', E.filter(q => q[1][0] + q[1][1])], ['n’a d’appui à aucun bout', E.filter(q => !(q[1][0] + q[1][1]))]]) if (T.length) { const R = [...new Set(T.flatMap(q => lat(q[0]).filter(r => !horiz(r) && !['facade', 'fond', 'tiroir'].includes(r.p.cat))))].map(r => r.p); add(2, `${list_(T.map(q => q[0].p))} : ${T.length > 1 ? 'chaque pièce ' : ''}${t}.${R.length ? ` Avancez ${list_(R)}, ou prévoyez un pied ou une équerre provisoire.` : ' Prévoyez un appui provisoire.'}`, T[0][0].p, R.length ? R : null) }
        const bk = new Set([...bad].map(q => q.p.n)); for (const [t, q] of sag(B[i])) if (!sagF.has(t) && ![...bk].some(m => t.includes(`« ${m} »`))) add(q.l, t, q.ids?.[0] && libre(f) ? X.find(p => p.ref?.id === q.ids[0]) : null);
        const s = slim(A, ex[i]); if (s.g && !f.mur) { if (s.x < s.a[0] || s.x > s.b[0] || s.z < s.a[1] || s.z > s.b[1]) add(2, 'Le meuble bascule : son poids tombe à côté de ses appuis.'); else if (s.h > 700 && s.h / s.d > 4 && slF.h / slF.d <= 4) add(1, 'Haut et peu profond à ce stade : fixez-le au mur dès cette phase.') }
        const flat = q => horiz(q) && q.p.cat !== 'fond' && !bad.has(q) && Math.min(q.b[0] - q.a[0], q.b[2] - q.a[2]) >= 140 && (q.b[0] - q.a[0]) * (q.b[2] - q.a[2]) > 3e4, us = X => X.some(flat); if (!us(A) && us(fin.A)) add(1, 'Pas encore utilisable : aucune surface solide pour poser quelque chose.');
      }
      const fo = nu.find(p => p.cat === 'fond'); if (i && fo && f.kind === 'caisson' && f.back === 'rainure' && ['|cg', '|cd', '|do0', '|ds0'].every(k => at(f, k)[0] < i)) add(2, 'Le fond en rainure ne se glisse plus une fois le meuble fermé. Posez-le en même temps que la structure, ou choisissez un fond en applique.', fo);
      if (i) {                                                                   // pièce à tourillons entre deux pièces déjà fixées : impossible à engager
        const K0 = Jt.jn(f), G = new Map(), R = []; for (const k of Jt.links(B[i])) { const t = f.fx?.[k.id]?.t || K0; if (!['tour', 'lam', 'domi'].includes(t) || k.E.p._i !== i || k.F.p._i >= i) continue; const e = G.get(k.E.p) || new Set(); e.add(k.i + '|' + k.s); G.set(k.E.p, e) } for (const [p, s] of G) if ([0, 1, 2].some(j => s.has(j + '|1') && s.has(j + '|-1'))) R.push(p); if (R.length) add(1, `${list_(R)} : avec des tourillons ou des lamellos, ${R.length > 1 ? 'ces pièces ne s’engagent' : 'cette pièce ne s’engage'} plus entre deux pièces déjà fixées. Prenez une fixation démontable ou des vis.`, R[0]);
      }
      for (const g of U.mk || []) if (g._i === i && g._o <= i) add(2, `${g.n} : la pièce qui porte ce mécanisme est retirée avant qu’il arrive. Il n’est donc jamais posé.`);
      const tmp = nu.filter(p => p._o < 99); if (tmp.length) {                    // pièce provisoire : elle doit pouvoir se démonter
        const K0 = Jt.jn(f), R = new Set(); for (const k of Jt.links(B[i])) if (['tour', 'lam', 'domi', 'colle'].includes(f.fx?.[k.id]?.t || K0)) for (const p of [k.E.p, k.F.p]) if (p._o < 99) R.add(p); if (R.size) add(1, `${list_([...R])} : à démonter en ${N[Math.min(...[...R].map(p => p._o))].n}, mais les fixations prévues sont collées. Prenez des vis ou une fixation démontable.`, [...R][0]);
      } return { add: nu, out, w };
    }); return keep(chk, key, o, 12);
  }
  // ce qu'il faut préparer dès maintenant pour les phases suivantes : [[texte], …] par phase
  function prep(f) {
    const N = L(f), g0 = typeof Notice !== 'undefined' && Notice.ready ? Notice.ready(f) : { f, guess: 0 }, g = g0.f, U = Bcache(f), o = N.map(() => []); if (f.ep && !g.ep) g.ep = f.ep;
    N.forEach((ph, i) => {
      const M = new Map(); let k = 0; for (const q of Bcache(work(g, i, 1)).pl().L) for (const h of q.H) if (h.en > i) { const e = M.get(h.en) || new Map(); e.set(q.p.n, (e.get(q.p.n) || 0) + 1); M.set(h.en, e); k++ }
      if (k) o[i].push(`${k} trou${k > 1 ? 's' : ''} à percer dès cette phase pour la suite : ${[...M].sort((a, b) => a[0] - b[0]).map(([j, e]) => `${N[j].n} (${[...e].map(([n, v]) => `${n} ${v}`).join(', ')})`).join(' ; ')}. Ils sont sur les plans de perçage, avec la mention de leur phase.`);
    });
    const li = f.ep.led ? ix(f, f.ep.led) : 0; if (li && (f.led || f.eli?.length)) o[0].push(`Les lumières viennent en ${N[li].n} : prévoyez maintenant le passage du câble et l’accès à une prise.`);
    const W = new Map(); for (const p of U.parts) if (!p.deco && MATS[p.m]?.g) { const s = W.get(p.m) || new Set(); s.add(p._i); W.set(p.m, s) } for (const [m, s] of W) if (s.size > 1) o[Math.min(...s)].push(`${MATS[m].n} sert dans plusieurs phases. Le veinage et la teinte changent d’un lot à l’autre : achetez tous ces panneaux ensemble si l’aspect compte.`);
    if (f.mur && N.length > 1) o[0].push('La fixation au mur se pose dès cette phase. Elle est calculée pour le meuble terminé.'); return { l: o, guess: g0.guess };
  }
  return { on, L, ix, at, rng, slot, no, apart, here, work, src, use, check, prep, last, mkI, gone, mark, list: list_, get _c() { return cache } };
})();
