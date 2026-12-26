// Recalage : quand une épaisseur change, les pièces voisines suivent
// ext : dimensions hors tout gardées ; int : passages intérieurs gardés, le meuble grandit ; non : seule la pièce change
const Rc = (() => {
  const MODES = { ext: ['Garder le hors tout', 'Les pièces voisines s’ajustent, le meuble garde sa taille.'], int: ['Garder l’intérieur', 'Les passages intérieurs ne bougent pas, le meuble change de taille.'], non: ['Ne rien recaler', 'Seule l’épaisseur change.'] };
  const c2 = v => Math.round(v * 100) / 100, board = p => !p.deco && !p.cyl && p.t <= Math.min(...Asm.dims(p).slice(0, 2)) + .05;
  // axe local de la pièce parallèle à l'axe ax du meuble, ou -1 si elle est en biais
  const along = (p, ax) => [0, 1, 2].find(i => Math.abs(Asm.mat(p.r)[ax][i]) > .9995) ?? -1;
  // change une dimension en laissant en place le côté opposé à s
  function size(p, k, v, ax, s) { const a = Asm.bbx([p]); Asm.resize(p, k, r1(v)); const b = Asm.bbx([p]); p.c[ax] = c2(p.c[ax] + (s > 0 ? a.a[ax] - b.a[ax] : a.b[ax] - b.b[ax])) }

  // ----- pièces assemblées -----
  function one(f, p, v, mode, R) {
    const t0 = p.t, d = v - t0, ax = [0, 1, 2].find(i => Math.abs(Asm.mat(p.r)[i][2]) > .9995); if (ax === undefined || mode === 'non') { const a = Asm.bbx([p]); Asm.resize(p, 2, v); if (ax !== undefined) { const b = Asm.bbx([p]); p.c[ax] = c2(p.c[ax] + a.a[ax] - b.a[ax]) } else if (mode !== 'non') R.biais = 1; return }
    const O = f.parts.filter(q => q !== p), all = Asm.bbx(f.parts.filter(q => !q.deco)), P = Asm.bbx([p]), lo = P.a[ax], hi = P.b[ax], el = Math.abs(lo - all.a[ax]) < .6, eh = Math.abs(hi - all.b[ax]) < .6, done = new Set([p]);
    // rainures et entailles taillées exactement à l'épaisseur de la pièce
    const slots = O.flatMap(q => (q.cuts || []).filter(c => c.k === 'rect' && !c.a && !c.fl && !c.sy).flatMap(c => { const u = along(q, ax); if (u < 0 || u > 1) return []; const s = Math.sign(Asm.mat(q.r)[ax][u]), w = u ? c.h : c.w, m = q.c[ax] + s * (u ? c.y : c.x); return Math.abs(m - w / 2 - lo) < 1.2 && Math.abs(m + w / 2 - hi) < 1.2 ? [{ q, c, u, s, j: w - t0 }] : [] }));
    const over = (A, B) => [0, 1, 2].every(i => i === ax || Math.min(A.b[i], B.b[i]) - Math.max(A.a[i], B.a[i]) > 1), hit = q => { if (!done.has(q)) { done.add(q); if (!q.deco) R.n.add(q.id) } };
    // la face placée en z, tournée vers s, se déplace de m : ce qui la touche suit
    const push = (z, s, m, B, back) => { if (Math.abs(m) < .01) return; for (const q of O) { if (done.has(q)) continue; const Q = Asm.bbx([q]), near = s > 0 ? Q.a[ax] : Q.b[ax], far = s > 0 ? Q.b[ax] : Q.a[ax], g = (near - z) * s; const w = g > 4 ? s * (s * m - g) : m; if (g > 4 && g >= s * m || g < -back + .5 || (far - z) * s < 1 || !over(B, Q)) continue; const k = along(q, ax); if (k < 0) { R.biais = 1; continue } const L = Asm.dims(q)[k]; if (q.deco || (q.cyl ? k < 2 : board(q) && k === 2)) { hit(q); q.c[ax] = c2(q.c[ax] + w); push(far, s, w, Q, 1) } else if (L - s * w > 8) { hit(q); size(q, k, L - s * w, ax, -s) } } };
    if (mode === 'ext') { const nl = el ? lo : eh ? lo - d : lo - d / 2; Asm.resize(p, 2, v); p.c[ax] = c2(p.c[ax] + nl + v / 2 - (lo + hi) / 2); push(hi, 1, nl + v - hi, P, t0); push(lo, -1, nl - lo, P, t0) }
    else {
      for (const q of O) { const Q = Asm.bbx([q]), a = Q.a[ax], b = Q.b[ax]; if (a >= hi - 1.5 || a > lo + .5 && b > hi + .5) { hit(q); q.c[ax] = c2(q.c[ax] + d) } else if (b >= hi - .6 && a < lo + .6) { const k = along(q, ax); if (k < 0) { R.biais = 1; if ((a + b) / 2 > hi) q.c[ax] = c2(q.c[ax] + d) } else if (!(board(q) && k === 2) && !(q.cyl && k < 2)) { hit(q); size(q, k, Asm.dims(q)[k] + d, ax, 1) } } }
      Asm.resize(p, 2, v); p.c[ax] = c2(p.c[ax] + d / 2);
    }
    const N = Asm.bbx([p]), m = (N.a[ax] + N.b[ax]) / 2; for (const { q, c, u, s, j } of slots) { c[u ? 'h' : 'w'] = r1(v + j); c[u ? 'y' : 'x'] = c2((m - q.c[ax]) * s); R.n.add(q.id) }
  }
  const sameT = (f, t, ids) => f.parts.filter(p => board(p) && Math.abs(p.t - t) < .06 && !ids.includes(p.id));

  // ----- meubles calculés : le calcul tient déjà le hors tout, on rattrape l'intérieur et les pièces ajoutées -----
  const leaf = B => B.cells.filter(c => c.leaf), bx = p => { const b = bb(p.poly); return [[b.x0, b.x1], [b.y0, b.y1], [p.z0, p.z1]] };
  const leafF = n => !!n.f || !n.s && (n.c === 'tiroirs' || n.c === 'app') || (n.k || []).some(leafF);
  function grow(f, o, B0) {
    if (f.kind === 'table') { f.H = clamp(r1(f.H + f.th - o.th), ...LIM.H); return }
    const was = new Map(leaf(B0).map(c => [c.path.join(), c])); for (const [K, a, z] of [['W', 'x0', 'x1'], ['H', 'y0', 'y1']]) { const loss = () => { let m = 0; for (const c of leaf(build(f))) { const q = was.get(c.path.join()); if (q) { const e = q[z] - q[a] - (c[z] - c[a]); if (Math.abs(e) > Math.abs(m)) m = e } } return m }; let g = loss(), r = 1; for (let i = 0; i < 14 && Math.abs(g) > .06; i++) { const w = f[K]; f[K] = clamp(r1(w + g * r), ...LIM[K]); if (f[K] === w) break; const n = loss(), s = (g - n) / (f[K] - w); if (s < .02) { f[K] = w; break } r = 1 / s; g = n } }
    const d = (f.ft - o.ft) * (f.fit !== 'applique' || leafF(f.tree) ? 1 : 0) + (f.back !== 'aucun' ? f.bt - o.bt : 0); if (d) f.D = clamp(r1(f.D + d), ...LIM.D); fitSl(f);
  }
  // une pièce ajoutée à la main reste collée aux éléments qu'elle touchait
  function follow(f, B0, R) {
    if (!f.extra?.length) return; const B1 = build(f), now = new Map(B1.parts.filter(p => p.k).map(p => [p.k, bx(p)])), L = B0.parts.filter(p => p.k && !p.deco && !/^\|x/.test(p.k)).map(p => [p.k, bx(p)]);
    f.extra.forEach((x, i) => { const p = B0.parts.find(p => p.k === '|x' + i); if (!p || p.biais) return; const b = bx(p); let ch = 0; [['x', 'w'], ['y', 'h'], ['z', 'd']].forEach(([a, s], j) => {
      const E = [0, 1].map(e => { let r; for (const [k, q] of L) { const n = now.get(k); if (!n || [0, 1, 2].some(t => t !== j && Math.min(q[t][1], b[t][1]) - Math.max(q[t][0], b[t][0]) < 1)) continue; if (Math.abs(b[j][e] - q[j][1 - e]) < 1) return n[j][1 - e] - q[j][1 - e]; if (r === undefined && Math.abs(b[j][e] - q[j][e]) < .6) r = n[j][e] - q[j][e] } return r }); let [u, v] = E; if (u === undefined && v === undefined) return; const thin = x[s] <= Math.min(x.w, x.h, x.d) + .05; if (u === undefined || v === undefined || thin) u = v = thin && u !== undefined && v !== undefined ? (Math.abs(u) > Math.abs(v) ? u : v) : u ?? v; if (Math.abs(u) < .05 && Math.abs(v) < .05) return; x[a] = r1(x[a] + u); x[s] = Math.max(3, r1(x[s] + v - u)); ch = 1 }); if (ch) R.n.add('x' + i) });
  }

  // ----- action et choix proposés -----
  let C = null;                                                                  // { id, o: meuble avant, run(f, mode, all), t0, t1, same, mode, all, now }
  function put(f, o) { for (const k in f) delete f[k]; Object.assign(f, clone(o)) }
  function play(mode, all) {
    const c = C, R = { n: new Set() }; if (c.now) { if (!live()) return hide(); hist(H.u, H.r) } edit(() => { const f = F0(); c.run(f, mode, all, R) }); const f = F0(); Object.assign(c, { mode, all, R, now: JSON.stringify(f) }); C = c; card();
  }
  const live = () => C && F0()?.id === C.id && JSON.stringify(F0()) === C.now, hide = () => { C = null; $('#rcard')?.remove() }, sz = f => { if (isA(f)) { const b = Asm.bbx(f.parts); const z = b.b.map((v, i) => v - b.a[i]); if (f.mk?.length) { const h = Hx(f); z[0] += h[0] - f.W; z[1] = Math.max(z[1], h[1]); z[2] += h[2] - f.D } return z } return [f.W, f.H, f.D] }, tz = L => [L[0], L[1], L[2]].map(v => fr(r1(v), 1)).join(' × ');
  function card() {
    $('#rcard')?.remove(); if (!C) return; const f = F0(), n = C.R.n.size, a = sz(C.o), b = sz(f), grew = a.some((v, i) => Math.abs(v - b[i]) > .06), e = document.createElement('div'); e.id = 'rcard'; e.setAttribute('role', 'status');
    e.innerHTML = `<button class="ib" data-r="x" aria-label="Fermer">×</button><p><b>Épaisseur ${fr(C.t0, 1)} → ${fr(C.t1, 1)} mm</b><br>${C.all && isA(f) ? 'Toutes les pièces de même épaisseur sont changées. ' : ''}${C.mode === 'non' ? 'Rien d’autre n’a bougé. ' : `${isA(f) ? n ? `${n} autre${n > 1 ? 's' : ''} pièce${n > 1 ? 's' : ''} recalée${n > 1 ? 's' : ''}. ` : C.all ? '' : 'Aucune autre pièce à recaler. ' : 'Meuble recalculé. '}`}${grew ? `Hors tout : ${tz(b)} mm.` : C.mode === 'non' ? '' : 'Hors tout inchangé.'}${C.R.biais ? ' Les pièces en biais sont à vérifier.' : ''}</p><div class="row">${Object.entries(MODES).filter(([k]) => !C.only || C.only.includes(k)).map(([k, m]) => `<button class="b${k === C.mode ? ' on' : ''}" data-r="${k}" aria-pressed="${k === C.mode}">${m[0]}</button>`).join('')}${C.same ? `<button class="b${C.all ? ' on' : ''}" data-r="all" aria-pressed="${!!C.all}">${C.same}</button>` : ''}</div>`;
    e.onclick = ev => { const r = ev.target.closest('[data-r]')?.dataset.r; if (r === 'x') hide(); else if (r === 'all') play(C.mode, !C.all); else if (r && r !== C.mode) play(r, C.all) }; $('#mview').append(e);
  }
  // point d'entrée : c.run applique le changement selon le mode choisi
  function start(c) {
    hide(); const f = F0(); if (Math.abs(c.t0 - c.t1) < .05) return; Object.assign(c, { id: f.id, o: clone(f) }); const ep = Rg.v.ep; if (ep === 'non') { edit(() => c.run(F0(), 'non', 0, { n: new Set() })); return }
    if (ep === 'ask') return dialog('L’épaisseur change', `<p>De ${fr(c.t0, 1)} à ${fr(c.t1, 1)} mm. Que faire du reste du meuble ?</p><div class="mn big">${Object.entries(MODES).filter(([k]) => !c.only || c.only.includes(k)).map(([k, m]) => `<button class="b" data-k="${k}"><span><b>${m[0]}</b><small>${m[1]}</small></span></button>`).join('')}</div>${c.same ? `<label class="ck"><input type="checkbox" id="rcs"> ${c.same}</label>` : ''}`, d => d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; const s = $('#rcs', d)?.checked; d.close(); C = c; play(k, s) }));
    C = c; play('ext', 0);
  }
  // épaisseur tapée pour une pièce libre
  function part(f, p, v) { const t0 = p.t, id = p.id, S = sameT(f, t0, [id]); start({ t0, t1: v, same: S.length ? `${S.length > 1 ? `Aussi les ${S.length} autres pièces` : 'Aussi l’autre pièce'} en ${fr(t0, 1)} mm` : '', run(f, mode, all, R) { const L = [id, ...(all ? S.map(p => p.id) : [])]; L.forEach(i => one(f, f.parts.find(p => p.id === i), v, mode, R)); L.forEach(i => R.n.delete(i)) } }) }
  // réglage d'un meuble calculé ; set(f) pose la valeur, whole(f) l'étend à tout le corps
  function par(t0, t1, set, whole) { start({ t0, t1, only: F0().extra?.length ? null : ['ext', 'int'], same: whole ? 'Tout le corps à cette épaisseur' : '', run(f, mode, all, R) { const o = clone(f), B0 = build(o); set(f); if (all) whole(f); if (mode === 'int') grow(f, o, B0); if (mode !== 'non') follow(f, B0, R) } }) }
  // champs d'épaisseur : renvoie true si le recalage s'en occupe
  const T = { th: 1, wt: 1, ft: 1, bt: 1 };
  function field(a, k, val) {
    const f = F0(); if (a === 'f' && T[k] && !isA(f)) { const v = clamp(r1(num(val, f[k])), ...LIM[k]); if (!(f[k] > 0) || !v || Math.abs(v - f[k]) < .05) return false; par(+f[k], v, f => resizeF(f, k, v)); return true }
    if (a === 'e') { const c = El.cur(f); if (!c || c.t === 'b' || c.t === 'x' || !(k === 'd' + c.th)) return false; const t0 = r1(c.bx[c.th][1] - c.bx[c.th][0]), v = clamp(r1(num(val, t0)), 3, 120); if (Math.abs(v - t0) < .05) return false; const key = c.k, body = ['cg', 'cd', 'ds', 'do', 'sep', 'e'].includes(c.t); par(t0, v, f => { const q = El.info(f, key, build(f)); if (q) El.thick(q, v); El.tidyPo(f) }, body ? f => { const v1 = clamp(v, ...LIM.th); f.th = v1; const go = n => { for (const k in n.po || {}) if (/^(cg|cd|ds\d|do\d|sep|e\d+)$/.test(k)) delete n.po[k].e; n.k?.forEach(go) }; go(f); go(f.tree); El.tidyPo(f) } : null); return true }
    return false;
  }
  return { part, field, one, grow, follow, card, hide, chk() { if (C?.now && !live()) hide() }, get cur() { return C } };
})();
