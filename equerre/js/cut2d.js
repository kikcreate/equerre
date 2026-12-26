// Vues 2D d'un meuble : choisir une pièce, la voir à plat et la découper au doigt ou au stylet
const Cu2 = (() => {
  // axes de l'écran et direction du regard : façade depuis l'avant, côté depuis la droite, dessus depuis le haut
  const VW = { fac: [0, 1, 2], int: [0, 1, 2], cote: [2, 1, 0], haut: [0, 2, 1] }, dep = f => f.D + (f.wt ? +f.ov || 0 : 0);
  let D = null, last = null;
  const on = () => !!cutOn && mv !== '3d', px = () => 1 / msvgV.k, off = (f, B) => isA(f) && B.off || [0, 0, 0];
  // pièces de la vue, de la plus loin à la plus proche
  function list(f, B) {
    const V = VW[mv]; if (!V) return []; const [i, j, k] = V, o = off(f, B), Z = q => mv === 'cote' ? [dep(f) - q[0], -q[1]] : mv === 'haut' ? q : [q[0], -q[1]], z = p => Math.round(Asm.bbx([p]).b[k] * 10) / 10;
    return partsC(f, B).filter(p => isA(f) || mv !== 'int' || !['facade', 'tiroir'].includes(p.cat)).map(p => { const O = Asm.outline(p, i, j, k, o), P = O.map(Z); if (O.h) P.h = O.h.map(l => l.map(Z)); return { p, P, z: z(p) } }).sort((a, b) => a.z - b.z);
  }
  // face visible d'une pièce : 1 (A), -1 (B), 0 si elle est vue par la tranche ou de biais
  const face = p => { if (mv === 'plat') return 1; const n = Asm.mat(p.r)[VW[mv][2]][2]; return Math.abs(n) > .999 ? Math.sign(n) : 0 };
  // repère de la pièce <-> dessin
  function map(p, f = F0(), B = Bcache(f)) {
    if (mv === 'plat') { const b = bb(p.p); return { to: q => [q[0] - b.x0, -(q[1] - b.y0)], from: w => [w[0] + b.x0, b.y0 - w[1]] } } const [i, j, k] = VW[mv], o = off(f, B), m = Asm.mat(p.r), s = face(p) || 1;
    return { to(q) { const v = Asm.add(p.c, Asm.ap(m, [q[0], q[1], s * p.t / 2])), a = v[i] - o[i], b = v[j] - o[j]; return mv === 'cote' ? [dep(f) - a, -b] : mv === 'haut' ? [a, b] : [a, -b] }, from(w) { const v = [0, 0, 0]; v[i] = (mv === 'cote' ? dep(f) - w[0] : w[0]) + o[i] - p.c[i]; v[j] = (mv === 'haut' ? w[1] : -w[1]) + o[j] - p.c[j]; return [0, 1].map(c => m[i][c] * v[i] + m[j][c] * v[j]) } };
  }
  const flat = f => { let p = partC(cSel()); if (!p) { p = partsC(f).find(p => !p.deco && !p.cyl) || partsC(f)[0]; if (p) cPick(p.id) } return p };
  // dessin d'une vue pendant les découpes : toutes les pièces en élévation, la pièce choisie devant
  function dwg(f, B, S) {
    if (mv === 'plat') { const p = flat(f); return p ? Asm.dwgPart(p, S, cutId?.pid === p.id ? cutId.id : null) : new Dwg(S).text(0, 0, 'Aucune pièce', 4) }
    const d = new Dwg(S), L = list(f, B), id = cSel(), s = L.find(q => q.p.id === id), put = (q, o) => d.poly(q.P, { h: q.P.h, f: q.p.m === 'verre' ? '#cfe3e8' : matC(q.p.m), w: .25, ...o }); for (const q of L) if (q !== s && !(s && soloOn)) put(q, s ? { op: Rg.op } : {}); if (s) { put(s, { w: .5, c: '#1f6fe0' }); marksOf(d, s, S) } return d;
  }
  // découpes non traversantes et numéros sur la pièce choisie
  function marksOf(d, q, S) { const M = map(q.p), F_ = face(q.p); if (!F_) return; Asm.all(q.p).forEach(c => { if (Asm.isCh(c)) { const s = c.bf || (c.s < 0 ? -1 : 1) === F_, w = Asm.chW(q.p, c); for (const r of Asm.chR(q.p, c)) for (const k of r.S) { const [A, B] = [k.a, k.b].map(z => M.to([z[0] - k.u[1] * w, z[1] + k.u[0] * w])); d.line(...A, ...B, .2, { c: '#7a5a34', dash: s ? null : [1.2, .8] }) } return } if (c.in || Asm.through(q.p, c)) return; const v = (c.s < 0 ? -1 : 1) === F_; d.poly(Asm.cutPoly(q.p, c).map(M.to), { w: .3, f: v ? '#ffffff' : undefined, fo: .45, dash: v ? null : [1.2, .8] }) }) }
  // hors découpe : les autres pièces s'effacent quand une pièce est choisie
  function fade(d, f, B, S) {
    if (Rg.op > .99 && !soloOn || mv === 'plat') return d; const K = isA(f) ? new Set(selA) : null, L = list(f, B).filter(q => K ? K.has(q.p.id) : El.has(f, q.p.k)); if (!L.length) return d;
    let n = -1; d.o.forEach((e, i) => { if (e.L === 'TRAITS' && e.k !== 't') { e.op = soloOn ? 0 : Rg.op; n = i } }); const t = new Dwg(S); for (const q of L) { t.poly(q.P, { h: q.P.h, f: q.p.m === 'verre' ? '#cfe3e8' : matC(q.p.m), w: .5, c: '#1f6fe0' }); marksOf(t, q, S) } d.o.splice(n + 1, 0, ...t.o); return d;
  }
  // découpe choisie, poignées, aperçu et repères
  function svg(f) {
    if (mv === '3d' || !cutOn) return ''; const k = msvgV.k, W = v => (v / k).toFixed(3), pa = (P, z = 'Z') => 'M' + P.map(q => q.map(v => +v.toFixed(2)).join(' ')).join('L') + z; let h = ''; const tw = (p, c, M) => Asm.twins(p, c).slice(1).map(t => `<path d="${pa(Asm.cutPoly(p, t).map(M.to))}" fill="none" stroke="#1f6fe0" stroke-width="${W(2)}"/>`).join('');
    if (D?.r) { const p = D.h.q.p, M = map(p, f), b = bb(p.p), { c, line, g } = D.r; h += line ? `<path d="${pa(line.map(M.to), '')}" stroke="#e0391f" stroke-width="${W(3)}" fill="none"/>` : `<path d="${pa(Asm.cutPoly(p, c).map(M.to))}" fill="#1f6fe0" fill-opacity=".28" stroke="#1f6fe0" stroke-width="${W(2.5)}"/>` + tw(p, c, M); for (const [i, v] of g || []) h += `<path d="${pa((i ? [[b.x0 - 30, v], [b.x1 + 30, v]] : [[v, b.y0 - 30], [v, b.y1 + 30]]).map(M.to), '')}" stroke="#e0391f" stroke-width="${W(1.5)}" fill="none"/>` }
    else { const c = theCut(), p = cutPart(), s = partC(cSel()); if (s && face(s)) { const M = map(s, f); for (const q of CX.dots(s)) { const z = M.to(q.q); if (q.P) h += `<path d="${pa(q.P.map(M.to))}" fill="#1f6fe0" fill-opacity=".12" stroke="#1f6fe0" stroke-dasharray="${W(7)} ${W(5)}" stroke-width="${W(2)}"/>`; h += `<circle cx="${z[0]}" cy="${z[1]}" r="${W(q.c ? 7 : 9)}" fill="${q.c ? '#9fc3ee' : '#fff'}" stroke="#1d4f91" stroke-width="${W(3)}"/>` } } if (c && cSel() === p.id && face(p)) { const M = map(p, f); h += `<path d="${pa(Asm.cutPoly(p, c).map(M.to))}" fill="#1f6fe0" fill-opacity=".2" stroke="#1f6fe0" stroke-width="${W(2.5)}"/>` + tw(p, c, M) + EDC.cutHandles(p, c).map((q, i) => { if (!q) return ''; const s = M.to(q); return `<circle cx="${s[0]}" cy="${s[1]}" r="${W(i ? 9 : 10)}" fill="${i ? '#1d4f91' : '#c4301c'}" stroke="#fff" stroke-width="${W(2.5)}"/>` }).join('') } }
    return `<g id="cu2" pointer-events="none">${h}</g>`;
  }
  const pos = e => { const r = $('#msvg').getBoundingClientRect(); return [msvgV.vb[0] + (e.clientX - r.left) / msvgV.k, msvgV.vb[1] + (e.clientY - r.top) / msvgV.k] };
  const inside = (P, w, t = 0) => { const b = bb(P), W = b.x1 - b.x0, H = b.y1 - b.y0, ex = Math.max(0, t - W / 2), ey = Math.max(0, t - H / 2); if (w[0] < b.x0 - ex || w[0] > b.x1 + ex || w[1] < b.y0 - ey || w[1] > b.y1 + ey) return false; if (ex || ey) return true; let k = false; for (const l of [P, ...(P.h || [])]) for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > w[1]) !== (l[j][1] > w[1]) && w[0] < (l[j][0] - l[i][0]) * (w[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) k = !k; return k };
  // pièces sous le doigt, la plus proche d'abord ; une pièce vue par la tranche reste facile à toucher
  const under_ = (f, B, w) => mv === 'plat' ? [flat(f)].filter(Boolean) : list(f, B).reverse().filter(q => inside(q.P, w, 9 * px())).map(q => q.p);
  const H_ = (p, w) => { const s = face(p); return { id: p.id, q: { p }, s: s || 1, side: !s, xy: s ? map(p).from(w) : [0, 0] } };
  // choisir en touchant ; toucher encore au même endroit passe à la pièce derrière
  function next(L, w) { const i = L.findIndex(p => p.id === cSel()), again = last && Math.hypot(w[0] - last[0], w[1] - last[1]) < 24 * px(); last = w; return i >= 0 && again && L.length > 1 ? L[(i + 1) % L.length] : L[0] }
  function down(e) {
    const f = F0(); if (!f || !msvgV || mv === '3d') return false; if (D) return true; const B = Bcache(f), w = pos(e);
    if (!cutOn) {
      if (mv !== 'plat' && !isA(f) && (mv === 'fac' || mv === 'int')) return false; const s = partC(cSel()), k = s && face(s) && cutNear(s, map(s).from(w), 12 * px()); if (k) { EDC.cutOpen({ id: s.id, cut: k.c.id }); return true } if (mv === 'plat') return true;
      const L = under_(f, B, w); if (!L.length) { if (multiA) return true; if (cSel() || selA.length || El.sels(f).length) { El.setM(f, []); selA = []; selE = null; drawM() } return true } const p = next(L, w); if (multiA) { if (isA(f)) { const G = Asm.withG(f, [p.id]); selA = selA.includes(p.id) ? selA.filter(i => !G.includes(i)) : [...new Set([...selA, ...G])]; drawM() } else El.pick(p.k); return true } if (isA(f)) { selA = Asm.withG(f, [p.id]); if (selA.includes(p.id) && L.length > 1 && selA.length > 1) selA = [p.id] } else cPick(p.id); drawM(); Pile.show(isA(f) ? L.map(p => p.id) : [...new Set(L.map(p => p.k))]); return true;
    }
    $('#msvg').setPointerCapture(e.pointerId); const o = { x: e.clientX, y: e.clientY, sl: e.pointerType === 'pen' ? 5 : 9, w }, c = theCut(), cp = cutPart(), sel = partC(cSel()), L = under_(f, B, w); o.P = L.map(p => p.id); const dt = sel && face(sel) && CX.dots(sel).map(d => { const s = map(sel).to(d.q); return { d, l: Math.hypot(s[0] - w[0], s[1] - w[1]) / px() } }).sort((a, b) => a.l - b.l)[0];
    if (c && cSel() === cp.id && face(cp)) { const M = map(cp), h = H_(cp, w); let b = null; EDC.cutHandles(cp, c).forEach((q, i) => { if (!q) return; const s = M.to(q), d = Math.hypot(s[0] - w[0], s[1] - w[1]) / px(); if (d < 24 && (!b || d < b.d - (i ? 0 : 6))) b = { d, i } }); if (dt && dt.l < 24 && (!b || dt.l < b.d)) { D = { ...o, h, dot: dt.d }; return true } if (!b && cutOn !== 'chant' && !cutDist(cp, c, h.xy)) b = { i: 0 }; if (b) { D = { ...o, i: b.i, h, c0: clone(c) }; return true } }
    if (dt && dt.l < 24) { D = { ...o, h: H_(sel, w), dot: dt.d }; return true }
    // la pièce choisie garde la main sur toute sa surface, même cachée derrière une autre
    const inn = m => sel && face(sel) && (b => { const q = map(sel).from(w); return q[0] > b.x0 - m && q[0] < b.x1 + m && q[1] > b.y0 - m && q[1] < b.y1 + m })(bb(sel.p)), mine = inn(px()), C = mine ? [sel] : [sel, L[0]].filter((p, i, A) => p && face(p) && A.indexOf(p) === i); for (const p of C) { const h = H_(p, w), k = cutNear(p, h.xy, 14 * px()); if (!k) continue; const dr = !k.d && (cutOn === 'sel' || Asm.through(p, k.c)); D = { ...o, h, cut: k.c.id, ...(dr ? { i: 0, c0: clone(k.c) } : {}) }; return true }
    const top = L[0]; D = { ...o, mine, h: inn(26 * px()) ? H_(sel, w) : top ? H_(top, w) : null, L, top }; return true;
  }
  function show() { const g = $('#cu2'), t = document.createElement('div'); if (!g) return; t.innerHTML = '<svg>' + svg(F0()) + '</svg>'; g.replaceWith(t.querySelector('#cu2')) }
  function move(e) {
    if (!D) return on(); if (!D.mv) { if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < D.sl) return true; D.mv = 1 } if (!D.h || cutOn === 'sel' && D.i === undefined) return true; if (D.h.side) { setHud('Cette pièce est vue par la tranche'); return true }
    const r = EDC.cutDraw(D.h, D.h.xy, map(D.h.q.p).from(pos(e)), 11 * px(), D); if (!r) return true; D.r = r; setHud(r.t); show(); return true;
  }
  function up(e) {
    if (!D) return on(); const d = D; D = null; setHud(''); if (e.type === 'pointercancel') { show(); return true }
    if (d.mv) { if (d.r) EDC.cutDone(d.h, d.r.c, d.i !== undefined || !!d.dot?.c); else { show(); if (d.h?.side) EDC.side(d.h.q.p) } return true }
    const n = H.u.length, done = () => { if (mv !== 'plat') Pile.show(d.P || [], H.u.length > n); return true };
    if (d.cut) { EDC.cutTap({ ...d.h, cut: d.cut }); return done() } if (d.dot) { EDC.cutTap({ ...d.h, dot: d.dot }); return done() } if (d.i !== undefined) { CX.knob(d.i); return true }
    // la pièce choisie reçoit la découpe là où elle passe, même dessous ; ailleurs on choisit la pièce touchée
    if (d.mine) { if (cutOn === 'sel') setHud('Touchez une découpe, ou prenez un outil'); else EDC.cutTap(d.h); return done() } const L = d.L || []; if (!L.length) { if (d.h) EDC.cutTap(d.h); return true } EDC.cutTap(H_(next(L, d.w), d.w)); return done();
  }
  return { on, dwg, fade, svg, down, move, up, list, map, face, _at: (id, q) => { const p = partC(id), s = map(p).to(q), r = $('#msvg').getBoundingClientRect(); return [r.left + (s[0] - msvgV.vb[0]) * msvgV.k, r.top + (s[1] - msvgV.vb[1]) * msvgV.k] } };
})();
