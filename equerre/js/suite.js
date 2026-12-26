// Rainures qui se suivent d'une pièce à l'autre, et découpes copiées d'une pièce sur une autre
IC.suite = 'M3 8h9v9M12 17l-3-3M12 17l3-3M17 4v16'; IC.copier = 'M8 8h12v12H8zM16 8V4H4v12h4'; IC.coller = 'M6 5h12v16H6zM9 3h6v4H9zM9 12h6M9 16h6';
const Su = (() => {
  const { add, sub, dot } = Asm, k_ = (v, t) => v.map(q => q * t), len = v => Math.hypot(...v), col = (m, j) => m.map(r => r[j]), tr = m => [0, 1, 2].map(j => m.map(r => r[j])), R3 = v => Math.round(v * 1000) / 1000;
  const isG = c => !!c && c.k === 'rect' && !!c.u && !c.pf && !c.au, all = () => partsC(F0()).filter(p => !p.deco && !p.cyl && p.m !== 'verre');
  // une rainure dans l'espace : milieu, direction, normale de sa face, bouts sur la face
  function geo(p, c) { const q = c.fl ? Asm.bake(p, c) : c, m = Asm.mat(p.r), a = (q.a || 0) * Math.PI / 180, s = c.s < 0 ? -1 : 1, n = k_(col(m, 2), s), u = Asm.ap(m, [Math.cos(a), Math.sin(a), 0]), O = add(p.c, Asm.ap(m, [q.x, q.y, s * p.t / 2])); return { O, u, n, l: q.w, d: c.d > 0 ? c.d : p.t, E: [-1, 1].map(e => ({ o: k_(u, e), P: add(O, k_(u, e * q.w / 2)) })) } }
  const loc = (p, w) => { const m = tr(Asm.mat(p.r)); return Asm.ap(m, sub(w, p.c)) };
  // portion d'une droite (repère du profil) dans le contour de la pièce : la plage qui contient ou suit t0
  function span(p, a, v) {
    const T = Asm.regions(Asm.shape({ ...p, cuts: (p.cuts || []).filter(c => Asm.through(p, c)) }).T), X = []; for (const r of T) for (const L of [r.o, ...r.h]) L.forEach((q, i) => { const z = L[(i + 1) % L.length], e = [z[0] - q[0], z[1] - q[1]], D = v[0] * e[1] - v[1] * e[0]; if (Math.abs(D) < 1e-9) return; const w = [q[0] - a[0], q[1] - a[1]], t = (w[0] * e[1] - w[1] * e[0]) / D, s = (w[0] * v[1] - w[1] * v[0]) / D; if (s >= -1e-9 && s < 1 - 1e-9) X.push(t) }); X.sort((a, b) => a - b); const o = []; for (let i = 0; i + 1 < X.length; i += 2) o.push([X[i], X[i + 1]]); return o;
  }
  // la rainure s'arrête à la première pièce posée contre la face
  function stop(P, skip, W, m, v, t0, t1) {
    let lo = t1; const at = t => add(add(W, k_(v, t)), k_(m, 1.5)), A = at(t0), Z = at(t1); for (const q of all()) {
      if (skip.includes(q.id) || q.id === P.id) continue; const b = Asm.bbx([q]); let a = t0, z = t1; for (let i = 0; i < 3; i++) { const p0 = A[i] - v[i] * t0; if (Math.abs(v[i]) < 1e-6) { if (p0 < b.a[i] + .05 || p0 > b.b[i] - .05) z = -1e9 } else { const x = [(b.a[i] - p0) / v[i], (b.b[i] - p0) / v[i]].sort((a, b) => a - b); a = Math.max(a, x[0]); z = Math.min(z, x[1]) } }
      if (z - a < .5 || a - t0 < 5 || a >= lo) continue; if (q.r.every(r => r % 90 === 0) && q.p.length === 4) { lo = a; continue } for (let t = a; t < Math.min(z, lo); t += 2) if (Asm.solidAt(q, at(t))) { lo = t; break }
    } return lo;
  }
  function mk(P, s, A, B, c, d) {                                                // découpe de A à B sur la face s
    const b = bb(P.p); let a = Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI; if (a > 90.01) a -= 180; if (a <= -89.99) a += 180; a = r1(a); if (Math.abs(a) < .05) a = 0; const w = Math.hypot(B[0] - A[0], B[1] - A[1]), n = { id: uid(), k: 'rect', u: c.u, x: R3((A[0] + B[0]) / 2), y: R3((A[1] + B[1]) / 2), w: r1(w), h: c.h, d, s, ...(a ? { a } : {}) }; for (const k of ['lt', 'li', 'no']) if (c[k] !== undefined) n[k] = c[k];
    const i = a === 90 ? 1 : 0; if ((a === 0 || a === 90) && P.p.length === 4) { const q = [A[i], B[i]].sort((x, y) => x - y); if (q[0] <= (i ? b.y0 : b.x0) + .6 && q[1] >= (i ? b.y1 : b.x1) - .6) n.fl = 1 } return n;
  }
  const has = (P, n) => (P.cuts || []).some(c => { if (!isG(c) && !c.pf || (c.s < 0 ? -1 : 1) !== n.s) return false; const a = bb(Asm.cutPoly(P, c)), b = bb(Asm.cutPoly(P, n)), x = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), y = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return x > .4 * Math.min(a.x1 - a.x0, b.x1 - b.x0) && y > .4 * Math.min(a.y1 - a.y0, b.y1 - b.y0) });
  const kin = (a, b) => { const f = p => p.cat === 'facade' ? 'f' : p.cat === 'tiroir' ? 't' + p.k : 'c'; return f(a) === f(b) };
  // suites possibles d'une rainure c de la pièce Q ; only : seulement sur cette pièce
  function next(Q, c, only) {
    const g = geo(Q, c), o = [], dp = P => c.d > 0 ? r1(Math.min(c.d, Math.max(1, P.t - 3))) : 0; for (const P of only ? [only] : all()) {
      if (P.id === Q.id || !kin(P, Q)) continue; const M = Asm.mat(P.r), z = col(M, 2);
      for (const s of [1, -1]) {
        const m = k_(z, s), F = add(P.c, k_(m, P.t / 2)), mn = dot(m, g.n);
        if (mn > .9995 && Math.abs(dot(sub(F, g.O), g.n)) < 1.5) {                // même face : tout droit
          for (const e of g.E) { const a = loc(P, e.P), v = loc(P, add(P.c, e.o)), S = span(P, a, v).find(q => q[1] > 5 && q[0] > -150); if (!S || S[0] > 120) continue; const z1 = stop(P, [Q.id], e.P, m, e.o, S[0], S[1]); if (z1 - S[0] < 10) continue; const at = t => [a[0] + v[0] * t, a[1] + v[1] * t], n = mk(P, s, at(S[0]), at(z1), c, dp(P)); if (!has(P, n)) o.push({ Q, c, P, n, gap: S[0], t: 'droit' }) }
        } else if (Math.abs(mn) < .001) for (const e of g.E) {                    // pièce en travers du bout : on tourne le coin
          const mo = dot(m, e.o); if (Math.abs(mo) < .9995) continue; const t = dot(sub(F, e.P), e.o), inn = mo < 0; if (inn ? t < -Math.min(g.l - 5, 60) || t > 60 : t < -25 || t > 60) continue;
          const X = add(e.P, k_(e.o, t)), dir = k_(g.n, inn ? 1 : -1), a = loc(P, X), v = loc(P, add(P.c, dir)), S = span(P, a, v).find(q => q[1] > 5 && q[0] < 25 && (inn || q[0] > -3)); if (!S) continue; let t0 = inn ? Math.max(S[0], c.d > 0 ? -g.d : 0) : Math.max(S[0], 0); if (inn && S[0] < 0 && S[0] > -g.d - 3) t0 = S[0]; if (!inn && S[0] < 3) t0 = S[0];
          const t1 = stop(P, [Q.id], X, m, dir, Math.max(t0, 0), S[1]); if (t1 - t0 < 12) continue; const at = t => [a[0] + v[0] * t, a[1] + v[1] * t], n = mk(P, s, at(t0), at(t1), c, dp(P)); if (!has(P, n)) o.push({ Q, c, P, n, gap: Math.abs(t), t: inn ? 'coin' : 'tour' });
        } else if (mn < -.9995) {                                                // pièce en face, au même niveau
          const D_ = dot(sub(F, g.O), g.n); if (D_ < 5) continue; const a = loc(P, g.O), v = loc(P, add(P.c, g.u)), S = span(P, a, v).find(q => q[0] < 0 && q[1] > 0); if (!S) continue; const t0 = c.fl ? S[0] : Math.max(S[0], -g.l / 2), t1 = c.fl ? S[1] : Math.min(S[1], g.l / 2); if (t1 - t0 < 12) continue; const at = t => [a[0] + v[0] * t, a[1] + v[1] * t], n = mk(P, s, at(t0), at(t1), c, dp(P)); if (!has(P, n)) o.push({ Q, c, P, n, gap: D_, t: 'face' });
        }
      }
    }
    // en face : seulement la pièce la plus proche ; sinon une suite par pièce et par bout
    const fa = o.filter(q => q.t === 'face').sort((a, b) => a.gap - b.gap)[0]; return [...o.filter(q => q.t !== 'face').sort((a, b) => a.gap - b.gap), ...(fa ? [fa] : [])];
  }
  // suites qui arrivent sur la pièce choisie, depuis toutes les rainures des autres
  let mem = null; function into(P) {
    if (!P || P.cyl) return []; const f = F0(), L = all(), k = f.id + P.id + JSON.stringify(L.map(p => [p.id, p.c, p.r, p.p, p.cuts])); if (mem?.k === k) return mem.v; const o = []; for (const Q of L) if (Q.id !== P.id) for (const c0 of Q.cuts || []) if (isG(c0)) for (const c of Asm.twins(Q, c0)) for (const q of next(Q, c, P)) if (!o.some(z => near(P, z.n, q.n))) o.push(q); const W = { droit: 0, coin: 0, tour: 1, face: 2 }; o.sort((a, b) => W[a.t] - W[b.t] || a.gap - b.gap); mem = { k, v: o.slice(0, 8) }; return mem.v;
  }
  const near = (P, a, b) => a.s === b.s && (p => has({ ...P, cuts: [a] }, b))();
  const nm = q => q.t === 'face' ? `En face, « ${q.P.n} »` : `« ${q.P.n} »`, info = c => `${fr(c.h, 1)} × ${c.d > 0 ? fr(c.d, 1) : 'traversante'}`;
  // plusieurs pièces de même nom : on ajoute où elles sont
  function names(L, w) { const N = L.map(w), P = L.map(q => q[w === nm ? 'P' : 'Q']); return N.map((n, i) => { const S = L.map((_, j) => j).filter(j => N[j] === n); if (S.length < 2) return n; const o = P[S.find(j => j !== i)], d = sub(P[i].c, o.c), k = d.map(Math.abs).indexOf(Math.max(...d.map(Math.abs))); if (Math.abs(d[k]) < 5) return n; return n + ', ' + [['à gauche', 'à droite'], ['en bas', 'en haut'], ['derrière', 'devant']][k][d[k] > 0 ? 1 : 0] }) }
  function put(q) { const n = { ...clone(q.n), id: uid() }, P = partC(q.P.id); if (!P) return; let r; edit(() => { cPick(P.id); cutId = { pid: P.id, id: n.id }; r = cPut(P, [...(P.cuts || []), n]) }); openD.cuts = true; sayC(r); setHud(`Rainure prolongée sur « ${P.n} »`); if (mv === '3d' && V3.live) V3.marks(); return n.id }
  // suit la rainure de pièce en pièce, sans repasser deux fois sur la même
  function chain(Q, c) {
    const seen = new Set([Q.id]), out = [], go = [[Q, c]]; while (go.length && out.length < 24) { const [A, k] = go.shift(); for (const q of next(A, k)) { if (q.t === 'face' || seen.has(q.P.id)) continue; seen.add(q.P.id); out.push(q); go.push([q.P, q.n]) } } return out;
  }
  function putAll(p, c) { const L = chain(p, c); if (!L.length) return toast('Aucune pièce voisine ne prolonge cette rainure.'); edit(() => L.forEach(q => { const P = partC(q.P.id); if (P) { const k = { pid: p.id, id: c.id }; cPut(P, [...(P.cuts || []), { ...q.n, id: uid() }]); cutId = k } })); toast(`Rainure prolongée sur ${L.length} pièce${L.length > 1 ? 's' : ''}. Vous pouvez annuler.`, 5000) }
  let cand = [];                                                                 // propositions affichées, dans l'ordre des boutons
  function chips(small) {                                                        // dans la barre : suites de la rainure choisie, ou rainures à prolonger jusqu'à la pièce choisie
    const c = theCut(), p = cutPart(); if (isG(c)) { cand = next(p, c); const N = names(cand, nm), m = chain(p, c).length; return cand.length ? `<span class="msg">Prolonger sur</span>` + N.slice(0, small ? 3 : 6).map((n, i) => `<button class="b" data-su="n${i}">${ic('suite')}${esc(n)}</button>`).join('') + (m > 1 ? `<button class="b" data-su="all">Partout (${m})</button>` : '') : '' }
    if (cutOn !== 'rain') return ''; cand = into(partC(cSel())); const N = names(cand, q => `« ${q.Q.n} »`); return cand.length ? `<span class="msg">Prolonger</span>` + N.slice(0, small ? 3 : 6).map((n, i) => `<button class="b" data-su="n${i}">${ic('suite')}${esc(n)}, ${info(cand[i].c)}</button>`).join('') : '';
  }
  const dots = p => into(p).map(q => ({ q: [bake(p, q.n).x, bake(p, q.n).y], su: q, P: Asm.cutPoly(p, q.n), s: q.n.s })), bake = (p, c) => c.fl ? Asm.bake(p, c) : c;

  // ---------- copier, coller ----------
  let Cl = null, last = null; const KEY = 'eq-coupe', get = () => { if (Cl) return Cl; try { const q = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(q?.L) && q.L.length && Array.isArray(q.z)) Cl = q } catch { } return Cl };
  const own = p => (p?.cuts || []).filter(c => !c.au && !c.pf), clean = c => { const { au, pf, gr, nm, ...k } = clone(c); return k };
  function copy(p, L, quiet) { L = L.filter(c => !c.pf && !c.au); if (!p || !L.length) return toast('Cette pièce n’a pas de découpe à copier.'); Cl = { L: L.map(clean), z: Asm.dims(p), n: p.n, r: p.r, c: p.c, f: F0().id, pid: p.id }; try { localStorage.setItem(KEY, JSON.stringify(Cl)) } catch { } last = null; if (!quiet) { cutId = null; openD.cuts = true; setCut('coll'); setHud(`${L.length > 1 ? L.length + ' découpes copiées' : 'Copié'}. Touchez les pièces où coller.`) } }
  // passage d'un repère à l'autre : { s: change de face, x, y: miroirs, r: quart de tour }
  function fit(P) {
    const o = { s: 0, x: 0, y: 0, r: 0 }, q = Cl; if (q.f !== F0().id || q.pid === P.id) return o; const A = Asm.mat(q.r), B = Asm.mat(P.r), n = dot(col(A, 2), col(B, 2)); if (Math.abs(n) < .999) return o; const xx = dot(col(A, 0), col(B, 0)), yy = dot(col(A, 1), col(B, 1)); if (Math.abs(xx) > .999) { o.x = xx < 0 ? 1 : 0; o.y = yy < 0 ? 1 : 0 } if (n < 0) o.s ^= 1;
    const c = q.L.find(c => c.s && c.d > 0); if (c) { const w = k_(col(A, 2), c.s < 0 ? -1 : 1); if (Math.abs(w[1]) < .5 && dot(w, sub(P.c, q.c)) > Math.max(q.z[2], P.t) + 1) o.s ^= 1 } return o;       // deux panneaux qui se regardent : la découpe reste du côté intérieur
  }
  const turnable = L => L.every(c => c.k === 'rond' || c.k === 'rect' || c.k === 'forme' && !c.op);
  function turn(c) { c = clone(c); [c.x, c.y] = [-(c.y || 0), c.x || 0]; const F = q => [-q[1], q[0]]; if (c.k === 'rect') { let a = (c.a || 0) + 90; if (a > 90) a -= 180; if (a) c.a = r1(a); else delete c.a } else if (c.k === 'forme') { if (c.p) c.p = c.p.map(F); if (c.nd) c.nd = c.nd.map(F); if (c.sh) { c.a = r1((c.a || 0) + 90); if (c.a > 180) c.a -= 360; if (!c.a) delete c.a } } if (c.sy) c.sy = [0, 2, 1, 3][c.sy]; return c }
  function made(P, m, ids) {
    const D = Asm.dims(P); let L = Cl.L.map(clone), z = Cl.z; if (m.r && turnable(L)) { L = L.map(turn); z = [z[1], z[0], z[2]] } if (m.x) L = L.map(c => Asm.mirC(Asm.O0, c, 0)); if (m.y) L = L.map(c => Asm.mirC(Asm.O0, c, 1)); if (m.s) L = L.map(c => ({ ...c, s: -(c.s || 1) }));
    return Asm.fitCuts(L, z, D).map((c, i) => { c.id = ids?.[i] || uid(); if (c.d > 0 && (c.u || c.k === 'chant') && c.d > D[2] - 2) c.d = r1(Math.max(1, D[2] - 3)); if (c.dz > 0 && c.dz >= c.d) delete c.dz; return c });
  }
  // colle sur une pièce ; m : réglages, sinon devinés
  function paste(P, m) {
    if (!get()) return toast('Copiez d’abord une découpe : touchez-la, puis « Copier ».'); if (!P || P.cyl) return toast('Une pièce ronde ne se découpe pas ici.'); m ||= { ...fit(P), ...(last?.keep || {}) }; let N = made(P, m), base = P.cuts || []; const V = volC({ ...P, cuts: base }), ok = N.filter(c => { const v = volC({ ...P, cuts: [...base, c] }); return c.k === 'coin' || c.in || Math.abs(v - V) > 1 }); if (!ok.length) return toast('Ces découpes tombent en dehors de cette pièce.'); const v = volC({ ...P, cuts: [...base, ...ok] }); if (v < 1) return toast('Il ne resterait rien du panneau.'); if (ok.length === N.length && ok.every(c => base.some(b => same(P, b, c)))) return toast('Ces découpes y sont déjà.');
    let r; edit(() => { cPick(P.id); cutId = null; r = cPut(P, [...base, ...ok]) }); sayC(r); last = r?.n || r?.out ? null : { pid: P.id, ids: N.map(c => c.id), m }; barA(F0()); setHud(`Collé sur « ${P.n} »${ok.length < N.length ? `. ${N.length - ok.length} découpe${N.length - ok.length > 1 ? 's' : ''} hors de la pièce` : ''}`); return ok;
  }
  const same = (P, a, b) => a.k === b.k && (a.s || 1) === (b.s || 1) && (a.d || 0) === (b.d || 0) && (x => x.every(v => v < .3))((A => { const B = bb(Asm.cutPoly(P, b)); return ['x0', 'x1', 'y0', 'y1'].map(k => Math.abs(A[k] - B[k])) })(bb(Asm.cutPoly(P, a))));
  function change(k) { const P = last && partC(last.pid); if (!P || !get()) return; const m = { ...last.m, [k]: last.m[k] ? 0 : 1 }, N = made(P, m, last.ids), L = [...(P.cuts || []).filter(c => !last.ids.includes(c.id)), ...N]; if (volC({ ...P, cuts: L }) < 1) return toast('Il ne resterait rien du panneau.'); let r; edit(() => r = cPut(P, L)); last = { ...last, m }; if (r?.n || r?.out) { sayC(r); last = null } cutId = null; cRef() }
  function bar() {                                                               // outil « coller »
    const q = get(); if (!q) return ''; const B = (k, t, i) => `<button class="b" data-su="m${k}">${i ? ic(i) : ''}${t}</button>`; return `<span class="msg">${last ? `Collé sur « ${esc(partC(last.pid)?.n || '')} »` : `${q.L.length} découpe${q.L.length > 1 ? 's' : ''} de « ${esc(q.n)} » : touchez une pièce`}</span>` + (last ? B('x', 'Miroir gauche-droite', 'sym') + B('y', 'Miroir haut-bas') + B('s', 'Autre face') + (turnable(q.L) ? B('r', 'Quart de tour') : '') : '');
  }
  // boutons communs à la barre et au panneau
  const btns = (p, c) => { const n = own(p).length, q = get(), B = (k, t, i) => `<button class="b" data-su="${k}">${ic(i)}${t}</button>`; return (c && !c.pf && !c.au ? B('cc', 'Copier cette découpe', 'copier') : '') + (n && (!c || n > 1) ? B('ca', n > 1 ? `Copier les ${n} découpes` : 'Copier la découpe', 'copier') : '') + (q ? B('co', `Coller ici (${q.L.length})`, 'coller') : '') };
  const mini = () => { const c = theCut(), p = partC(cSel()), q = get(), n = own(p).length; return (c && !c.pf ? `<button class="b" data-su="cc">${ic('copier')}Copier</button>` : n ? `<button class="b" data-su="ca">${ic('copier')}Copier tout</button>` : '') + (q ? `<button class="b" data-su="ct">${ic('coller')}Coller (${q.L.length})</button>` : '') };
  function click(d) {
    const x = d.su; if (x === undefined) return false; const c = theCut(), p = cutPart() || partC(cSel()); if (x[0] === 'n') { const q = cand[+x.slice(1)]; if (q) put(q) } else if (x === 'all') putAll(p, c); else if (x === 'cc') copy(p, c ? [c] : []); else if (x === 'ca') copy(p, own(p)); else if (x === 'ct') { last = null; cutId = null; setCut('coll') } else if (x === 'co') paste(p); else if (x[0] === 'm') change(x[1]); return true;
  }
  function tap(h) { const P = partC(h.id); if (!P) return; if (last && last.pid !== P.id) last = null; if (last?.pid === P.id) return toast('Déjà collé ici. Réglez le sens dans la barre, ou touchez une autre pièce.'); paste(P) }
  return { next, into, chain, put, putAll, chips, dots, copy, paste, change, bar, btns, mini, click, tap, isG, get clip() { return get() }, reset() { last = null }, get last() { return last } };
})();
CUTH.coll = 'Touchez les pièces où coller';
