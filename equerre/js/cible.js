// De quelle partie parle une alerte : la retrouver, la nommer, la situer, la montrer
// Une alerte vise par : it, it2, op, mur (plan) ; k, ks, ids, ps (pièces calculées), cel, jon, ap, open 'mk' (meuble). Sinon, le meuble entier.
const Cible = (() => {
  const box = (a, b) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]), mm = v => fr(Math.round(v)) + ' mm';
  const ext = V => [0, 1, 2].map(i => { let a = 1e12, b = -1e12; for (const v of V) for (const p of v) { a = Math.min(a, p[i]); b = Math.max(b, p[i]) } return [a, b] });
  // volumes d'une pièce, dans le repère de la vue 3D
  const volP = p => (p.ref ? Ct.solid(p.ref) : Ct.solidB(p)).map(s => s.V);
  const volI = (it, Q) => { const z = itSize(it, Q), e = it.e || 0; return z ? [corners(it, Q).flatMap(p => [[p[0], e, p[1]], [p[0], e + z[2], p[1]]])] : [] };
  const real = p => !p.deco || p.cat === 'appareil';

  // ---------- quelles pièces ----------
  // conseils du calcul du meuble : ils ne portent que du texte, la cote citée désigne la pièce
  function byText(t, B) {
    const L = B.parts.filter(p => p.k), sz = (p, i) => { const b = bb(p.poly); return fr(i ? b.y1 - b.y0 : b.x1 - b.x0) }; let m;
    if (m = t.match(/^Porte de (.+?) mm de (large|haut)/)) return L.filter(p => p.n === 'Porte' && sz(p, m[2] === 'haut') === m[1]);
    if (m = t.match(/^Tiroir de (.+?) mm de large/)) { const T = L.filter(p => /^t\d+$/.test(p.k.split('|')[1]) && real(p)); const E = T.filter(p => sz(p, 0) === m[1]); return E.length ? E : T }
    if (/^Tiroirs de moins de 60/.test(t)) return L.filter(p => /^t\d+$/.test(p.k.split('|')[1]) && real(p) && (b => b.y1 - b.y0 < 60)(bb(p.poly)));
    if (/^Un tiroir (touche la pente|n’a pas la place)/.test(t)) return L.filter(p => /^t\d+$/.test(p.k.split('|')[1]) && real(p));
    if (/^Penderie/.test(t)) return L.filter(p => p.n === 'Tringle');
    const a = Object.entries(APP).find(([, v]) => t.startsWith(v[0] + ' : ')); if (a) return L.filter(p => p.k.split('|')[1] === 'ap' && nodeAt(B.f, p.k.split('|')[0].split('.').filter(Boolean).map(Number))?.a === a[0]);
    return [];
  }
  const cellBox = (f, B, c) => { const q = B.cells.find(q => q.path.join() === c.join()); return q && box([q.x0, q.y0, 0], [q.x1, q.y1, f.D]) };
  // groupes visés : [{ n nom, V volumes, q nombre }], un ou deux ; whole : tout le meuble
  function find(c) {
    if (!c.f) {
      const G = [c.it2, c.it].filter(Boolean).map(q => P.room.it.find(i => i.id === q.id)).filter(Boolean).map(it => ({ n: itSize(it, P)[3], V: volI(it, P), q: 1 }));
      const w = c.op && walls(P.room)[c.op.w]; if (w) { const o = c.op, at = (s, n) => [w.a[0] + w.u[0] * s + w.n[0] * n, w.a[1] + w.u[1] * s + w.n[1] * n], y = o.s || 0; G.push({ n: (OPEN[o.t] || OPEN.porte)[0] + ' de la pièce', V: [[at(o.p - o.l / 2, 0), at(o.p + o.l / 2, 0), at(o.p + o.l / 2, -P.room.th), at(o.p - o.l / 2, -P.room.th)].flatMap(p => [[p[0], y, p[1]], [p[0], y + o.h, p[1]]])], q: 1 }) } return { G };
    }
    const f = P.furn.find(q => q.id === c.f.id) || c.f, B = Bcache(f), K = c.ks || (c.k ? [c.k] : []); let S = [];
    if (c.jon) { let k; try { k = Jt.links(B).find(q => q.id === c.jon) } catch { } if (k) S = [[k.E.p], [k.F.p]] }
    else if (c.ps) S = c.ps.map(p => [p]);
    else if (c.ids?.some(Boolean)) S = c.ids.filter(Boolean).map(i => B.parts.filter(p => p.ref?.id === i));
    else if (K.length) S = [B.parts.filter(p => K.includes(p.k) && real(p))];
    else if (c.open === 'mk') { const g = (B.mk || []).find(g => c.t.startsWith(g.n + ' : ')); if (g) S = [B.parts.filter(p => p.mk === g.id)] }
    else if (!c.open || c.open === 'fix') S = [byText(c.t, B)];
    let G = S.filter(L => L.length).map(L => { const one = new Set(L.map(p => p.k || p)).size; return { n: L[0].n, V: L.flatMap(volP), q: one, L } });
    if (c.ap) { const it = f.ob?.find(q => q.id === c.ap); if (it) G.push({ n: itSize(it, P)[3], V: Ap.is(it) ? Ap.world(it).map(q => box(q.a, q.b)) : [(b => box(b.a, b.b))(Tem.boxO(it))], q: 1 }) }
    if (!G.length && c.cel && isA(f) === false) { const V = cellBox(f, B, c.cel); if (V) G = [{ n: 'Case', V: [V], q: 1 }] }
    G = G.filter(g => g.V.length).slice(0, 2); return { G, f, B, whole: !G.length };
  }
  const memo = new WeakMap(), of = c => { let r = memo.get(c); if (!r) { try { r = find(c) } catch (e) { console.warn('cible', e); r = { G: [], whole: !!c.f } } memo.set(c, r) } return r };

  // ---------- où : en mots ----------
  const third = (v, [a, b], n) => { const t = (v - a) / (b - a || 1); return t < .36 ? n[0] : t > .64 ? n[2] : n[1] };
  const frame = (c, r) => c.f ? ext(r.B.parts.filter(real).flatMap(volP)) : (() => { const b = bb(P.room.pts); return [[b.x0, b.x1], [0, P.room.h], [b.y0, b.y1]] })();
  function where(c, r, g) {
    if (g.q > 1) return `${g.q} pièces, en couleur sur le dessin`; const e = ext(g.V), F = frame(c, r), m = e.map(q => (q[0] + q[1]) / 2), W = F.map(q => q[1] - q[0]), wide = i => e[i][1] - e[i][0] > W[i] * .8;
    if (!c.f) { const x = wide(0) ? '' : third(m[0], F[0], ['à gauche', 'au milieu', 'à droite']), y = wide(2) ? '' : third(m[2], F[2], ['en haut', 'au centre', 'en bas']); return `${[y, x].filter(Boolean).join(', ') || 'sur toute la pièce'} du plan, ${e[1][0] > 1 ? `à ${mm(e[1][0])} du sol` : 'posé au sol'}` }
    const x = wide(0) ? '' : third(m[0], F[0], ['à gauche', 'au milieu', 'à droite']), z = W[2] > 0 && !wide(2) && e[2][1] - e[2][0] < W[2] * .5 ? third(m[2], F[2], ['au fond', '', 'devant']) : ''; return [x, z, wide(1) ? 'sur toute la hauteur' : `à ${mm(e[1][0] - F[1][0])} du bas`].filter(Boolean).join(', ');
  }
  const col = (r, i) => r.G.length > 1 ? i ? 'c2' : 'c1' : 'c0';
  const legend = c => { const r = of(c); return r.whole ? `<p class="ciw">Concerne tout le meuble${c.f ? ` « ${esc(r.f?.name || c.f.name)} »` : ''}.</p>` : `<ul class="cil">${r.G.map((g, i) => `<li><i class="${col(r, i)}"></i><span><b>${esc(g.n)}</b> ${esc(nb(where(c, r, g)))}</span></li>`).join('')}</ul>` };

  // ---------- petit dessin de repérage ----------
  const hull = L => { const p = L.map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = L => { const s = []; for (const q of L) { while (s.length > 1 && x(s.at(-2), s.at(-1), q) <= 0) s.pop(); s.push(q) } s.pop(); return s }; return [...h(p), ...h([...p].reverse())] };
  const pth = (V, f) => V.map(v => { const h = hull(v.map(f)); return h.length ? 'M' + h.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L') + 'Z' : '' }).join('');
  const iso = p => [.906 * p[0] - .42 * p[2], -.94 * p[1] + .34 * (.906 * p[2] + .42 * p[0])], top = p => [p[0], p[2]], deep = p => .94 * (.906 * p[2] + .42 * p[0]) + .34 * p[1];
  let bg = null;                                                                 // fond déjà dessiné du meuble ou du plan
  function back(c, r, w, h) {
    const key = c.f ? r.B : P.room; if (bg?.key === key && bg.w === w && bg.s === (c.f ? '' : JSON.stringify(P.room.it))) return bg; let L, pr = c.f ? iso : top, X;
    if (c.f) { L = r.B.parts.filter(real).map(p => { const V = volP(p); return { V, d: Math.max(...V.flat().map(deep)) } }).sort((a, b) => a.d - b.d).map(q => q.V); X = L.flat(2) } else { X = P.room.pts.map(p => [p[0], 0, p[1]]); L = Ph.its(P.room).filter(it => !isSoft(it)).map(it => volI(it, P)).filter(v => v.length) }
    const Q = X.map(pr), x0 = Math.min(...Q.map(q => q[0])), x1 = Math.max(...Q.map(q => q[0])), y0 = Math.min(...Q.map(q => q[1])), y1 = Math.max(...Q.map(q => q[1])), k = Math.min((w - 12) / (x1 - x0 || 1), (h - 12) / (y1 - y0 || 1)), f = p => { const q = pr(p); return [w / 2 + (q[0] - (x0 + x1) / 2) * k, h / 2 + (q[1] - (y0 + y1) / 2) * k] };
    return bg = { key, w, s: c.f ? '' : JSON.stringify(P.room.it), f, svg: (c.f ? '' : `<path class="mu" d="M${X.map(p => f(p).map(n => n.toFixed(1)).join(' ')).join('L')}Z"/>`) + `<path class="fo" d="${L.map(V => pth(V, f)).join('"/><path class="fo" d="')}"/>` };
  }
  function pic(c, w = 132, h = 100) {
    const r = of(c); if (c.f && !r.B) return ''; let b; try { b = back(c, r, w, h) } catch { return '' } const T = r.whole ? '' : r.G.map((g, i) => { const Q = g.V.flat().map(b.f), x = Q.map(q => q[0]), y = Q.map(q => q[1]), X = [Math.min(...x), Math.max(...x)], Y = [Math.min(...y), Math.max(...y)], s = Math.max(X[1] - X[0], Y[1] - Y[0]); return `<path class="${col(r, i)}" d="${pth(g.V, b.f)}"/>` + (s < 16 ? `<circle class="${col(r, i)}" cx="${((X[0] + X[1]) / 2).toFixed(1)}" cy="${((Y[0] + Y[1]) / 2).toFixed(1)}" r="11"/>` : '') }).join('');
    return `<svg class="ci${r.whole ? ' all' : ''}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${b.svg}${T}</svg>`;
  }

  // ---------- dans la vue : contour de couleur et carte ----------
  let on = null, raf = 0, last = '';
  const host = () => $(mode === 'plan' ? '#pview' : '#mview');
  // téléphone : la vue est petite, la carte va sous elle, au-dessus des onglets
  const small = matchMedia('(max-width:699px)'), cardHost = () => small.matches ? document.body : host();
  const nb = t => t.replace(/(\d) (?=\d{3}|mm|cm|kg)/g, '$1\u00a0').replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');
  // point du projet -> écran, selon la vue affichée ; null : la vue ne permet pas de le situer
  function eye() {
    const e = host(), r = e.getBoundingClientRect(), c = on.c; if (mode === 'plan' ? pv === '3d' : mv === '3d') { if (!c.f || V3.ex > 0) { if (c.f) return null } const T = V3.room3, a = $('#c3').getBoundingClientRect(); return p => { const q = T.projW(p, a.width, a.height); return q && [q[0] + a.left - r.left, q[1] + a.top - r.top] } }
    if (mode === 'plan') { const v = Plan._v, a = $('#psvg').getBoundingClientRect(); return p => [(p[0] - v.x) * v.k + a.left - r.left, (p[2] - v.y) * v.k + a.top - r.top] }
    if (!msvgV || !['int', 'fac'].includes(mv) || cutOn) return null; const a = $('#msvg').getBoundingClientRect(), o = on.r.B.off || [0, 0, 0]; return p => [(p[0] - o[0] - msvgV.vb[0]) * msvgV.k + a.left - r.left, (-(p[1] - o[1]) - msvgV.vb[1]) * msvgV.k + a.top - r.top];
  }
  const alive = () => on && P.id === on.pid && (on.c.f ? mode === 'meubles' && cur === on.c.f.id : mode === 'plan');
  const seen = f => { const e = host(), w = e.clientWidth, h = e.clientHeight; return on.r.G.every(g => { const m = ext(g.V).map(q => (q[0] + q[1]) / 2), q = f(m); return q && q[0] > 0 && q[1] > 0 && q[0] < w && q[1] < h }) };
  function tick() {
    raf = 0; if (!on) return; if (!alive()) return hide(); let s = $('#cisv'); if (s?.parentElement !== host()) { s?.remove(); s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'cisv'; s.setAttribute('aria-hidden', 'true'); host().append(s); last = '' } if ($('#cica')?.parentElement !== cardHost()) { cardHost().append($('#cica')); place() }
    const S = JSON.stringify(on.c.f ? P.furn.find(f => f.id === on.c.f.id) : P.room.it); if (S !== on.s) return hide();                    // le projet a changé : l'alerte n'est peut-être plus vraie
    const f = eye(); let h = ''; if (f) on.r.G.forEach((g, i) => { let B = null; const d = g.V.map(v => { const Q = v.map(f); if (Q.some(q => !q)) return ''; for (const q of Q) B = B ? [Math.min(B[0], q[0]), Math.min(B[1], q[1]), Math.max(B[2], q[0]), Math.max(B[3], q[1])] : [...q, ...q]; return pth([Q], q => q) }).join(''); if (!B) return; h += `<path class="${col(on.r, i)}" d="${d}"/>`; if (Math.max(B[2] - B[0], B[3] - B[1]) < 44) h += `<circle class="${col(on.r, i)}" cx="${((B[0] + B[2]) / 2).toFixed(1)}" cy="${((B[1] + B[3]) / 2).toFixed(1)}" r="26"/>` }); if (h !== last) s.innerHTML = last = h; raf = requestAnimationFrame(tick);
  }
  // la carte se met en bas, ou en haut si elle cacherait la pièce
  function place() {
    const e = $('#cica'), f = on && eye(); e?.classList.remove('up'); if (!e || !f || small.matches || !on.r.G.length) return; const H = host().getBoundingClientRect(), hid = () => { const a = e.getBoundingClientRect(), x0 = a.left - H.left, y0 = a.top - H.top; return on.r.G.reduce((n, g) => { const Q = g.V.flat().map(f).filter(Boolean), X = Q.map(q => q[0]), Y = Q.map(q => q[1]), l = Math.min(...X), t = Math.min(...Y), w = Math.max(...X) - l + 1, h = Math.max(...Y) - t + 1; return n + Math.max(0, Math.min(l + w, x0 + a.width) - Math.max(l, x0)) * Math.max(0, Math.min(t + h, y0 + a.height) - Math.max(t, y0)) / (w * h) }, 0) };
    const b = hid(); if (b < .05) return; e.classList.add('up'); if (hid() >= b) e.classList.remove('up');
  }
  function hide() { on = null; cancelAnimationFrame(raf); raf = 0; last = ''; $('#cisv')?.remove(); $('#cica')?.remove(); document.body.classList.remove('cion') }
  // montre l'alerte dans la vue en cours ; L : la liste où passer à la suivante
  function show(c, L = null) {
    hide(); Al.go(c); if (!(c.f ? P.furn.some(f => f.id === c.f.id) : mode === 'plan')) return; memo.delete(c); const r = of(c), i = L ? L.indexOf(c) : -1; if (!r.whole && !r.G.length) return; if (c.f && !r.whole && !['3d', 'int', 'fac'].includes(mv)) { mv = '3d'; drawM() }
    on = { c, r, pid: P.id, s: JSON.stringify(c.f ? P.furn.find(f => f.id === c.f.id) : P.room.it) }; document.body.classList.add('cion'); const e = document.createElement('div'); e.id = 'cica'; e.setAttribute('role', 'status');
    e.innerHTML = `<button class="ib" data-ci="x" aria-label="Fermer">${ic('x')}</button><p>${esc(nb(c.t))}</p>${legend(c)}<div class="row">${Corr.can(c) ? '<button class="b pri" data-ci="co">Corriger</button>' : ''}${L?.length > 1 ? `<button class="b" data-ci="n">Suivante (${i + 1} sur ${L.length})</button>` : ''}<button class="b" data-ci="l">Liste</button></div>`;
    e.onclick = ev => { const k = ev.target.closest('[data-ci]')?.dataset.ci; if (!k) return; if (k === 'n') return show(L[(i + 1) % L.length], L); hide(); if (k === 'l') Al.box(); if (k === 'co') Corr.open(c, Al.again) }; cardHost().append(e);
    // hors de l'écran : la vue y va, sinon elle ne bouge pas
    setTimeout(() => { if (on?.c !== c || r.whole) return; const f = eye(); if (f && !seen(f)) { if (mode === 'plan' && pv === '2d') Plan.fit(); else if (mode === 'plan' || mv === '3d') { const x = ext(r.G.flatMap(g => g.V)); V3.look(x.map(q => (q[0] + q[1]) / 2), Math.max(500, Math.hypot(...x.map(q => q[1] - q[0])) * .9)) } setTimeout(() => on?.c === c && place(), 600) } }, 700); tick(); if (!r.whole) place();
  }
  return { of, pic, legend, where, show, hide, get on() { return on } };
})();
