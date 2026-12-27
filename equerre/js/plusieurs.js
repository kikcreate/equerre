// Plusieurs objets à la fois : les choisir, les entourer, puis tout changer d'un coup (plan, 3D de la pièce, repères d'un meuble)
// Dans la pièce : Plan.sel = { k: 'its', ids }. Dans un meuble : tm = { f, ids }, tant que « Plusieurs » est actif (multiA).
// Les pièces d'un meuble ont déjà leur choix multiple (selA, El.sels) ; ici s'ajoutent « Entourer » et leur transparence (champ tr de la pièce ou de son réglage po).
IC.plusieurs = 'M4 4h9v9H4zM16 8h4v12H8v-4M6 8.500l2 2 3.500-4'; IC.entourer = 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M11 4h2M11 20h2M4 11v2M20 11v2';
const Gr = (() => {
  let on = false, box = false, tm = { f: '', ids: [] }, G = null; const AX = ['#d2341c', '#2f8a3a', '#1f5fc4'], BL = '#1f6fe0', GY = '#5b6b7d', s_ = n => n > 1 ? 's' : '', cad = () => mode === 'meubles' && multiA && mv === '3d' && !cutOn && !Fil.tool && !Cf.tool && !Eq.on();
  // ---------- ce qui est choisi ----------
  const room = () => mode === 'plan', pool = () => room() ? Ph.its(P.room).filter(q => !Ty.lkq(P.room, q)) : Tem.list(F0());
  const pieces = f => isA(f) ? selA.length : El.sels(f).length;
  const tem = () => { const f = F0(); if (mode !== 'meubles' || !multiA || !f || tm.f !== f.id || !tm.ids.length || f.obh || Mk.sel || cutOn || Tem.item()) return []; if (pieces(f)) { tm.ids = []; return [] } return Tem.list(f).filter(q => tm.ids.includes(q.id)) };
  const items = () => { if (!room()) return tem(); const s = Plan.sel; return s?.k === 'its' ? pool().filter(q => s.ids.includes(q.id)) : [] }, ids = () => items().map(q => q.id), lkd = it => room() ? isLk(it, P) : !!it.lk, free = () => items().filter(q => !lkd(q));
  const paint = () => { if (room()) { panelP(); V3.req() } else drawM() };
  function choose(L) {
    L = [...new Set(L)]; if (room()) { on = true; Plan.sel = L.length ? { k: 'its', ids: L } : null } else { const f = F0(); if (L.length) { Tem.sel = null; Mk.sel = null; selA = []; El.setM(f, []); selE = null } tm = { f: f.id, ids: L } } paint();
  }
  const toggle = id => { const s = Plan.sel, L = room() && s?.k === 'it' ? [s.id] : ids(); choose(L.includes(id) ? L.filter(q => q !== id) : [...L, id]) };
  function start() { const s = room() && Plan.sel?.k === 'it' ? [Plan.sel.id] : !room() && Tem.item() ? [Tem.item().id] : []; if (room()) { if (Vie.on) Vie.ferme(); Pip.stop(); if (Cotes.tool) Cotes.stop(); Plan.tool = null; on = true; Plan.sel = null } else { Tem.sel = null; multiA = true } box = false; choose(s); if (room()) drawP(); toast(room() && pv === '2d' ? 'Touchez chaque élément, ou tracez un cadre autour. Deux doigts déplacent le plan.' : 'Touchez chaque élément à ajouter. Touchez-le encore pour l’enlever.', 4500) }
  function stop() { box = false; if (room()) { on = false; Plan.sel = null; drawP(); V3.req() } else { multiA = false; tm.ids = []; drawM() } }

  // ---------- déplacement du groupe ----------
  const En = () => room() ? P3.En : Tem.H.En, hud = t => room() ? pHud(t) : setHud(t), top = it => (it.e || 0) + itSize(it, P)[2];
  // les autres éléments du groupe n'arrêtent pas celui qu'on tient : ils bougent avec lui
  function alone(it, S, fn) { if (!room()) return fn(); const L = P.room.it; P.room.it = L.filter(q => q === it || !S.has(q.id)); try { return fn() } finally { P.room.it = L } }
  function grab(lead) {
    const L = free(); if (!L.length) return null; begin(); const S = new Set(L.map(q => q.id)), it = L.find(q => q.id === lead) || L[0];
    const ride = room() ? L.map(b => [b.id, Plan.riders(b.id).filter(r => !S.has(r.q.id))]) : []; for (const [, R] of ride) for (const r of R) S.add(r.q.id);
    return { id: it.id, S, ride, c: [it.x, it.y], e: it.e || 0, s: itSize(it, P), at: new Map(L.map(q => [q.id, [q.x, q.y, q.e || 0]])), n: items().length - L.length };
  }
  // un élément qui était dans la pièce n'en sort pas parce qu'un autre le tire
  function hold(g, d) {
    if (!room() || Rg.v.ct === 'libre' || P.room.van) return ''; let hit = ''; const max = Rg.mag ? Rg.mag / g.vk : 1e9;
    for (const w of walls(P.room)) { let m = 0; for (const [id, a] of g.at) { const it = P.room.it.find(q => q.id === id), s = it && itSize(it, P); if (!s) continue; for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = rotP(c[0] * s[0] / 2, c[1] * s[1] / 2, it.r || 0, [a[0], a[1]]), n0 = (p[0] - w.a[0]) * w.n[0] + (p[1] - w.a[1]) * w.n[1], n = n0 + d[0] * w.n[0] + d[1] * w.n[1], t = (p[0] + d[0] - w.a[0]) * w.u[0] + (p[1] + d[1] - w.a[1]) * w.u[1]; if (n0 > -1 && t > 0 && t < w.l) m = Math.min(m, n) } } if (m < -.05 && -m < max) { d[0] -= w.n[0] * m; d[1] -= w.n[1] * m; hit = 'Arrêté contre le mur' } } return hit;
  }
  function put(g, d) {
    const L = pool(); if (d[2]) { let lo = 1e9, hi = -1e9; for (const [id, a] of g.at) { const it = L.find(q => q.id === id); if (it) { lo = Math.min(lo, a[2]); hi = Math.max(hi, a[2] + itSize(it, P)[2]) } } if (d[2] < 0) d[2] = Math.max(d[2], Math.min(0, g.lo - lo)); else d[2] = Math.min(d[2], Math.max(0, En().top() - hi)) }
    for (const [id, a] of g.at) { const it = L.find(q => q.id === id); if (!it) continue; it.x = r1(a[0] + d[0]); it.y = r1(a[1] + d[1]); if (d[2]) { it.e = r1(a[2] + d[2]); if (it.on && !g.S.has(under(it, P)?.id)) delete it.on } else if (it.e || a[2]) it.e = a[2] } for (const [id, R] of g.ride) Plan.carry(P.room.it.find(q => q.id === id), R);
  }
  // x, y : place voulue pour l'élément tenu ; ax : un seul axe ; v : hauteur voulue
  function slide(g, vk, x, y, ax, v) {
    const it = pool().find(q => q.id === g.id); if (!it) return; g.vk = vk; g.lo = room() ? 0 : Math.min(0, ...[...g.at.values()].map(a => a[2])); let d, t = '';
    if (ax === 1) { it.e = g.e; const on0 = it.on; alone(it, g.S, () => En().lift(it, g, v, vk)); d = [0, 0, (it.e || 0) - g.e]; if (on0) it.on = on0 }
    else { t = alone(it, g.S, () => En().move(it, g, vk, x, y, room() || v === undefined ? null : v)) || ''; d = [it.x - g.c[0], it.y - g.c[1], room() || v === undefined ? 0 : (it.e || 0) - g.e]; if (ax === 0) d[1] = 0; if (ax === 2) d[0] = 0 }
    t = hold(g, d) || t; put(g, d); const q = [[d[0], 'à droite', 'à gauche'], [d[1], room() ? 'vers le bas du plan' : 'vers l’avant', room() ? 'vers le haut du plan' : 'vers l’arrière'], [d[2], 'plus haut', 'plus bas']].filter(q => Math.abs(q[0]) > .4).map(([v, a, b]) => `${fr(Math.abs(v))} mm ${v > 0 ? a : b}`); hud([`${g.at.size} élément${s_(g.at.size)}`, ...q, g.n ? `${g.n} bloqué${s_(g.n)} sur place` : '', t].filter(Boolean).join(' · '));
  }

  // ---------- plan à plat ----------
  function hit2(w, k) {
    const r = P.room, L = pool(), S = Plan.S; for (const it of L) if (!it.f && OBJ[it.o]?.sy) { const c = Ty.syC(it, itSize(it, P), S); if (Math.hypot(c[0] - w[0], c[1] - w[1]) < 16 / k) return it.id }
    for (const it of inOrder(L).reverse()) { const s = itSize(it, P); if (!s || !it.f && OBJ[it.o]?.sy) continue; const q = rotP(w[0] - it.x, w[1] - it.y, -(it.r || 0), [0, 0]); if (Math.abs(q[0]) < s[0] / 2 + 5 / k && Math.abs(q[1]) < s[1] / 2 + 5 / k) return it.id } return null;
  }
  const plus = e => e.shiftKey || e.ctrlKey || e.metaKey;
  // prend le geste quand « Plusieurs » est actif, ou avec la touche Maj ou Ctrl
  function down2(e, w, k) { if (Pip.on || Cotes.tool || !on && !plus(e)) return false; const id = hit2(w, k); if (!on && !id) return false; G = { w, id, mv: ids().includes(id) && pool().some(q => q.id === id && !lkd(q)) }; return true }
  function move2(e, w, p, p0, k) {
    if (!G || !G.m && Math.hypot(p[0] - p0[0], p[1] - p0[1]) < Vue.jeu(e, 5)) return; if (!G.m) { G.m = 1; if (G.mv) G.g = grab(G.id) } if (G.g) slide(G.g, k, G.g.c[0] + w[0] - G.w[0], G.g.c[1] + w[1] - G.w[1]); else G.b = w;
  }
  function up2(ok) { const g = G; G = null; hud(''); if (!g) return; if (g.g) return ok ? after() : undoM(); if (!ok) return Plan.draw(); if (!g.m) return g.id ? toggle(g.id) : undefined; if (!g.b) return; const a = [0, 1].map(i => Math.min(g.w[i], g.b[i])), b = [0, 1].map(i => Math.max(g.w[i], g.b[i])); add(pool().filter(q => q.x > a[0] && q.x < b[0] && q.y > a[1] && q.y < b[1]).map(q => q.id)) }
  const add = L => { if (!L.length) toast('Aucun élément dans le cadre. Il faut entourer leur milieu.'); choose([...ids(), ...L]) };
  function marks2(k) {
    if (!on && !G) return ''; let h = ''; for (const it of items()) { const c = corners(it, P); if (c.length) h += `<path d="M${c.map(q => q.join(' ')).join('L')}Z" fill="${BL}" fill-opacity=".16" stroke="${lkd(it) ? GY : BL}" stroke-width="${3 / k}"${lkd(it) ? ` stroke-dasharray="${8 / k} ${5 / k}"` : ''}/>` }
    if (G?.b) h += `<path d="M${G.w}H${G.b[0]}V${G.b[1]}H${G.w[0]}Z" fill="${BL}" fill-opacity=".1" stroke="${BL}" stroke-width="${2 / k}" stroke-dasharray="${8 / k} ${5 / k}"/>`; return h;
  }

  // ---------- vues 3D : celle de la pièce et celle d'un meuble ----------
  const T = V3.room3, cube = it => { const e = it.e || 0, h = itSize(it, P)[2]; return corners(it, P).flatMap(p => [[p[0], e, p[1]], [p[0], e + h, p[1]]]) }, EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [2, 4], [4, 6], [6, 0], [1, 3], [3, 5], [5, 7], [7, 1]]; let arrows = [];
  const around = L => { const V = L.flatMap(cube); return [0, 1, 2].map(i => [Math.min(...V.map(p => p[i])), Math.max(...V.map(p => p[i]))]) };
  function paint3(g, W, H) {
    arrows = []; const L = items(); g.lineWidth = 1.8; for (const it of L) { const C = cube(it).map(T.proj); if (C.some(c => !c)) continue; g.strokeStyle = lkd(it) ? GY : BL; g.setLineDash(lkd(it) ? [5, 4] : []); g.beginPath(); for (const [a, b] of EDG) { g.moveTo(...C[a]); g.lineTo(...C[b]) } g.stroke() } g.setLineDash([]);
    const F = L.filter(q => !lkd(q)); if (F.length && !(G && G.box)) {                       // une flèche par axe, du côté où on la voit le mieux
      const b = around(F), c = b.map(q => (q[0] + q[1]) / 2), mm = T.mm(c), eye = T.eye(); for (const i of [0, 2, 1]) {
        const sg = i === 1 ? 1 : Math.sign(eye[i] - c[i]) || 1, v = [0, 0, 0]; v[i] = sg; let p = [...c], q, A, B; for (const y of i === 1 ? [b[1][1] + 4 * mm, c[1]] : [0]) { if (i === 1) p[1] = y; else p[i] = b[i][sg > 0 ? 1 : 0] + sg * 4 * mm; q = p.map((x, j) => x + v[j] * 66 * mm); A = T.proj(p); B = T.proj(q); if (B && B[1] > 70) break } if (!A || !B || Math.hypot(A[0] - B[0], A[1] - B[1]) < 14) continue; arrows.push({ i, A, B, p: p.map((x, j) => x + v[j] * 42 * mm), a: v });
        const l = Math.hypot(B[0] - A[0], B[1] - A[1]), u = (B[0] - A[0]) / l, w = (B[1] - A[1]) / l, k = Math.min(17, l * .5), hot = G?.ax === i; g.lineCap = 'round'; for (const [col, z] of [['#fff', hot ? 11 : 9], [AX[i], hot ? 6 : 4.5]]) { g.strokeStyle = col; g.lineWidth = z; g.beginPath(); g.moveTo(...A); g.lineTo(B[0] - u * k * .7, B[1] - w * k * .7); g.stroke() }
        g.beginPath(); g.moveTo(B[0] + u * 3, B[1] + w * 3); g.lineTo(B[0] - u * k - w * 9.5, B[1] - w * k + u * 9.5); g.lineTo(B[0] - u * k + w * 9.5, B[1] - w * k - u * 9.5); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.fillStyle = AX[i]; g.fill(); g.lineCap = 'butt'; g.lineJoin = 'miter';
      }
    }
    if (G?.box && G.b) { const [a, b] = [G.a, G.b]; g.beginPath(); g.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); g.fillStyle = '#1f6fe01c'; g.fill(); g.strokeStyle = BL; g.lineWidth = 2; g.setLineDash([8, 5]); g.stroke(); g.setLineDash([]) }
  }
  const live3 = () => room() ? on && !Pip.on && !Cotes.tool : cad(), hot = () => live3() && (box || items().length > 0);
  function down3(e) {
    G = null; if (!hot()) return false; const l = T.loc(e), M = En(); if (box) { G = { box: 1, a: l }; return true } let b = null; for (const h of arrows) { const d = P3.segD(l, h.A, h.B); if (d < 22 && (!b || d < b.d)) b = { d, h } } if (b?.d > 12 && free().some(q => q.id === M.hit(e)?.id)) b = null; if (b) { G = { l, ax: b.h.i, h: b.h, k0: P3.along(e, b.h.p, b.h.a) }; return true }
    const h = M.hit(e, 10), it = h && free().find(q => q.id === h.id); if (!it) return false; const v = T.ray(e).d, n = Math.abs(v[1]) > .16 ? [0, 1, 0] : (k => [v[0] / k, 0, v[2] / k])(Math.hypot(v[0], v[2])), p0 = P3.plane(e, h.p, n); if (!p0) return false; G = { l, id: it.id, p: h.p, p0, n }; return true;
  }
  let raf = 0; const redo = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { raf = 0; room() ? T.place(Ph.its(P.room)) : V3.tem() }) };
  function move3(e) {
    const g = G, l = T.loc(e); if (!g) return; if (g.box) { g.b = l; return V3.req() } if (!g.g) { if (Math.hypot(l[0] - g.l[0], l[1] - g.l[1]) < Vue.jeu(e, 6)) return; if (!(g.g = grab(g.id))) return } const q = g.g, a = around(free()), vk = 1 / T.mm(a.map(v => (v[0] + v[1]) / 2));
    if (g.h) { const k = P3.along(e, g.h.p, g.h.a); if (k === null || g.k0 === null) return; const d = (k - g.k0) * g.h.a[g.ax]; g.ax === 1 ? slide(q, vk, 0, 0, 1, q.e + d) : slide(q, vk, q.c[0] + (g.ax ? 0 : d), q.c[1] + (g.ax ? d : 0), g.ax) }
    else { const p = P3.plane(e, g.p, g.n); if (!p) return; slide(q, vk, q.c[0] + p[0] - g.p0[0], q.c[1] + p[2] - g.p0[2], undefined, g.n[1] ? undefined : q.e + p[1] - g.p0[1]) } redo();
  }
  function up3(e) {
    const g = G; G = null; hud(''); cancelAnimationFrame(raf); if (!g) return; if (g.g) return after(); if (!g.box) return room() ? P3.tap(e) : tapT(En().hit(e)?.id); box = false; if (!g.b || Math.hypot(g.a[0] - g.b[0], g.a[1] - g.b[1]) < 12) { bars(); return V3.req() } const a = [0, 1].map(i => Math.min(g.a[i], g.b[i])), b = [0, 1].map(i => Math.max(g.a[i], g.b[i])), inn = p => { const q = T.proj(p); return q && q[0] > a[0] && q[0] < b[0] && q[1] > a[1] && q[1] < b[1] };
    const f = F0(), mid = it => [it.x, (it.e || 0) + itSize(it, P)[2] / 2, it.y]; if (room() || tem().length) return add(pool().filter(q => inn(mid(q))).map(q => q.id)); const L = Tem.boxes(f).filter(q => q.id && !/^mk:/.test(q.id) && inn(q.a.map((v, i) => (v + q.b[i]) / 2))).map(q => q.id); if (!L.length) { toast('Aucune pièce dans le cadre. Il faut entourer leur milieu.'); return drawM() }
    if (isA(f)) selA = [...new Set([...selA, ...Asm.withG(f, L)])]; else El.setM(f, [...El.sels(f), ...L]); drawM();
  }
  function cancel3() { const g = G; G = null; hud(''); cancelAnimationFrame(raf); if (g?.g) { undoM(); En().back0() } V3.req() }
  const tapT = id => { if (id) toggle(id) }, bars = () => room() ? panelP() : barA(F0());
  // P3 et Tem.H gardent leurs gestes ; ceux du groupe passent devant
  for (const H of [P3, Tem.H]) { const o = { paint: H.paint, down: H.down, move: H.move, up: H.up, cancel: H.cancel, tap: H.tap }, me = () => H === P3 === room(); let mine = false; H.paint = (g, w, h) => { o.paint(g, w, h); if (me() && live3()) paint3(g, w, h) }; H.down = e => (mine = me() && down3(e)) || (me() && hot() ? false : o.down(e)); H.move = e => mine ? move3(e) : o.move(e); H.up = e => { if (!mine) return o.up(e); mine = false; up3(e) }; H.cancel = () => { if (!mine) return o.cancel(); mine = false; cancel3() }; if (H === P3) H.tap = e => { if (Pip.on || Cotes.tool || !on && !plus(e)) return o.tap(e); const h = T.hit(e, 12); if (h) toggle(h.id) } }

  // ---------- transparence des pièces d'un meuble ----------
  const slotR = (f, k) => { if (isA(f)) return f.parts.find(p => p.id === k); const C = El.info(f, k); return C && (C.t === 'x' ? f.extra[C.i] : C.nd?.po?.[C.kk]) }, keys = f => isA(f) ? selA : El.sels(f);
  const trMap = (f, B) => { const M = new Map(); if (!f || !JSON.stringify(isA(f) ? f.parts : [f.po, f.tree, f.extra]).includes('"tr":')) return M; for (const k of isA(f) ? f.parts.map(p => p.id) : new Set(B.parts.map(p => p.k).filter(Boolean))) { const t = slotR(f, k)?.tr; if (t) M.set(k, t) } return M };
  const same = (L, g) => L.length && L.every(q => g(q) === g(L[0])) ? g(L[0]) : undefined, trOf = L => Vu.sl('data-tr="gr"', same(L, q => q?.tr || 0) || 0, 'Transparence');
  const trP = f => keys(f).length && mv === '3d' ? trOf(keys(f).map(k => slotR(f, k))) : '', trAny = f => trMap(f, Bcache(f)).size ? `<div class="row"><button class="b" data-gr="opq">${ic('fantome')}Rendre toutes les pièces opaques</button></div>` : '';
  // ce que règle le curseur de transparence commun
  const trL = () => { const L = items(); if (L.length || room()) return L; const f = F0(); return isA(f) ? partsA() : El.sels(f).map(k => El.slot(El.info(f, k))) };

  // ---------- changements ----------
  const B = (k, i, n, c = '') => `<button class="b ${c}" data-gr="${k}">${i ? ic(i) : ''}${n}</button>`, bt = (k, i, n, o) => `<button class="b${o ? ' on' : ''}" data-gr="${k}" aria-pressed="${!!o}">${ic(i)}${n}</button>`;
  const btn = () => bt('go', 'plusieurs', 'Plusieurs', on), boxB = () => cad() || room() && pv === '3d' ? bt('box', 'entourer', 'Entourer', box) : '';
  function bar() {
    const L = items(), F = L.filter(q => !lkd(q)), rl = room() && P.room.lk; if (!L.length) return `<span class="msg">${ic('plusieurs')}Touchez les éléments</span>${boxB()}${B('all', '', 'Tout choisir')}${B('end', '', 'Terminer', 'pri')}`;
    return `<span class="msg">${L.length} choisi${s_(L.length)}</span>` + B('end', '', 'Terminer', 'pri') + boxB() + (F.length ? B('del', 'suppr', 'Supprimer', 'dan') : '') + (!room() || pv === '3d' ? trOf(L) : '') + (rl ? '' : (F.length ? B('lk', 'verrou', 'Bloquer') : '') + (F.length < L.length ? B('ul', 'libre', 'Débloquer') : '')) + (F.length ? B('r90', 'rot', 'Tourner') + B('dup', 'copie', 'Dupliquer') : '');
  }
  const furs = L => [...new Set(L.map(q => q.f).filter(Boolean))].map(i => P.furn.find(f => f.id === i)).filter(f => f && !f.lkf), col1 = it => OBJ[it.o]?.col?.[0]?.[0], colF = (f, k) => f.kind === 'libre' ? same(f.parts, p => p.m) : f[k] || f.mat;
  function colors(L) {
    const O = L.filter(q => !q.f && !q.fu && OBJ[q.o]?.col?.length), M = room() ? furs(L) : [], R = [], row = (k, n, c, o = {}) => R.push(D_('gc' + k, `<span>${n}</span><em>${c ? `<i style="background:${Teinte.bg(c)}"></i>${esc(finOf(c).n || 'Couleur')}` : 'Différentes'}</em>`, Teinte.pick('gc', k + ':', c || '', o))), mt = k => ({ fur: 1, sw: Object.entries(MATS).filter(([, m]) => !m.g).map(([a, m]) => Teinte.btn('gc', k + ':', a, '', m.n)).join('') });
    if (O.length && M.length) row('u', 'Tout de la même couleur', '', mt('u')); if (O.length && O.every(q => q.o === O[0].o)) for (const [k, n] of OBJ[O[0].o].col) row('o' + k, esc(n), same(O, q => oCol(q, k))); else if (O.length) row('p', M.length ? 'Couleur des objets' : 'Couleur principale', same(O, q => oCol(q, col1(q))));
    if (M.length) { if (M.some(f => f.kind === 'caisson')) row('fm', 'Façades des meubles', same(M.filter(f => f.kind === 'caisson'), f => colF(f, 'fm')), mt('fm')); row('mat', 'Corps des meubles', same(M, f => colF(f, 'mat')), mt('mat')); if (M.some(f => f.wt > 0)) row('wm', 'Plans de travail', same(M.filter(f => f.wt > 0), f => colF(f, 'wm')), mt('wm')) } return R.join('');
  }
  function color(k, v) {
    const L = free(), M = room() ? furs(L) : [], O = L.filter(q => !q.f && !q.fu && OBJ[q.o]?.col?.length), pm = f => f.parts.forEach(p => { if (p.m !== 'verre' && p.m !== 'miroir' && !(p.lk > 1)) p.m = Teinte.furV(v) }); if (!L.length) return toast('Tout est bloqué. Débloquez d’abord ces éléments.');
    edit(() => { if (k === 'u' || k === 'p') O.forEach(q => objSet(q, 'c', col1(q), v)); if (k[0] === 'o') O.forEach(q => objSet(q, 'c', k.slice(1), v)); for (const f of M) { const m = Teinte.furV(v); if (f.kind === 'libre') { if (k === 'u' || k === 'mat') pm(f); continue } if (k === 'fm' && f.kind !== 'caisson' || k === 'wm' && !(f.wt > 0)) continue; if (k === 'u') { f.mat = m; if (f.kind === 'caisson') f.fm = m } else if (['fm', 'mat', 'wm'].includes(k)) f[k] = m } });
  }
  function form() {
    const L = items(), F_ = L.filter(q => !lkd(q)), no = F_.length ? '' : ' disabled', M = new Map(); L.forEach(q => { const n = itSize(q, P)[3]; M.set(n, (M.get(n) || 0) + 1) }); const v = i => { const x = same(L, q => itSize(q, P)[i]); return x === undefined ? '' : r1(x) }, ph = { ph: 'divers' }, Z = F_.filter(q => canSize(q, P)).length;
    return `<h2>${L.length} élément${s_(L.length)} choisi${s_(L.length)}</h2><p class="hint">${esc([...M].map(([n, q]) => q > 1 ? `${n} × ${q}` : n).join(', '))}</p>${F_.length < L.length ? `<div class="warn ok"><p>${L.length - F_.length} bloqué${s_(L.length - F_.length)} : ${L.length - F_.length > 1 ? 'ils ne changeront' : 'il ne changera'} pas.</p></div>` : ''}<fieldset class="lkf"${no}>
    <p class="hint">Déplacer ensemble, en mm</p><div class="g3">${F('gr.mx', 'Vers la droite', 0)}${F('gr.my', room() ? 'Vers le bas' : 'Vers l’avant', 0)}${F('gr.me', 'En hauteur', 0)}</div>
    ${colors(L)}${trOf(L)}${Z ? `<p class="hint">Même taille pour tous${Z < F_.length ? ` (${Z} sur ${F_.length} peuvent changer)` : ''}</p><div class="g3">${F('gr.w', 'Largeur', v(0), ph)}${F('gr.h', 'Hauteur', v(2), ph)}${F('gr.d', 'Profondeur', v(1), ph)}</div>` : ''}<div class="g2">${F('gr.e', 'Hauteur au sol', (x => x === undefined ? '' : r1(x))(same(L, q => q.e || 0)), ph)}${F('gr.r', 'Rotation (°)', (x => x === undefined ? '' : Math.round(x))(same(L, q => q.r || 0)), ph)}</div>
    ${L.length > 1 ? D('gral', 'Aligner et espacer', `<div class="row">${B('al:0:0', '', 'À gauche')}${B('al:0:1', '', 'À droite')}${B('al:1:0', '', room() ? 'En haut du plan' : 'À l’arrière')}${B('al:1:1', '', room() ? 'En bas du plan' : 'À l’avant')}</div>${L.length > 2 ? `<div class="row">${B('sp:0', '', 'Espacer de gauche à droite')}${B('sp:1', '', room() ? 'Espacer de haut en bas' : 'Espacer d’arrière en avant')}</div>` : ''}`) : ''}</fieldset>
    <div class="row">${B('ls', 'vtaille', L.every(q => q.ls) ? 'Débloquer la taille' : 'Bloquer la taille')}${B('same', '', 'Choisir aussi les mêmes')}${B('all', '', 'Tout choisir')}</div><p class="hint">${room() && pv === '2d' ? 'Glissez l’un des éléments choisis pour tous les déplacer. Tracez un cadre à côté pour en ajouter.' : 'Glissez l’un d’eux, ou tirez une flèche, pour tous les déplacer.'} Touchez un élément pour l’ajouter ou l’enlever.</p>`;
  }
  // d'un coup, sans glisser
  function shift(d) { const L = free(); if (!L.length) return; const u = grab(); u.lo = room() ? 0 : Math.min(0, ...[...u.at.values()].map(a => a[2])); put(u, d); after() }
  function field(id, val) {
    if (!id.startsWith('gr.')) return false; const k = id.slice(3), v = num(val, NaN), L = free(); if (!Number.isFinite(v)) { paint(); return true } if (k[0] === 'm') { const d = [0, 0, 0]; d['xye'.indexOf(k[1])] = v; if (v) shift(d); return true }
    edit(() => { const R = room() ? L.map(q => [q, Plan.riders(q.id).filter(r => !L.includes(r.q))]) : [], done = new Set(); for (const it of L) {
      if (k === 'e') { delete it.on; it.e = clamp(v, 0, 9000) } else if (k === 'r') it.r = ((v % 360) + 360) % 360; else if (v > 0 && canSize(it, P)) { if (it.f) { const f = P.furn.find(f => f.id === it.f); if (done.has(f)) continue; done.add(f); k === 'h' ? resizeF(f, 'H', v) : resizeKeep(it, P, k === 'w' ? v : 0, k === 'd' ? v : 0) } else if (room() && k !== 'h') resizeKeep(it, P, k === 'w' ? v : 0, k === 'd' ? v : 0); else objSet(it, '', k, v) } } R.forEach(([q, r]) => Plan.carry(q, r)) }); return true;
  }
  const flat = it => { const b = bb(corners(it, P)); return [[b.x0, b.x1], [b.y0, b.y1]] };
  function place(L, fn) { edit(() => { const S = new Set(L), R = room() ? L.map(q => [q, Plan.riders(q.id).filter(r => !S.has(r.q))]) : []; fn(); R.forEach(([q, r]) => Plan.carry(q, r)) }) }
  function turn() { const L = free(), b = around(L), c = [(b[0][0] + b[0][1]) / 2, (b[2][0] + b[2][1]) / 2]; place(L, () => L.forEach(q => { const p = rotP(q.x - c[0], q.y - c[1], 90, c); q.x = r1(p[0]); q.y = r1(p[1]); q.r = ((q.r || 0) + 90) % 360 })) }
  const align = (i, s) => { const L = free(), B_ = L.map(flat), t = s ? Math.max(...B_.map(b => b[i][1])) : Math.min(...B_.map(b => b[i][0])); place(L, () => L.forEach((q, j) => q[i ? 'y' : 'x'] = r1(q[i ? 'y' : 'x'] + t - B_[j][i][s]))) };
  // même vide entre chacun ; les deux bouts restent en place
  function space(i) { const L = free().map(q => ({ q, b: flat(q)[i] })).sort((a, b) => a.b[0] + a.b[1] - b.b[0] - b.b[1]); if (L.length < 3) return toast('Il faut au moins trois éléments débloqués.'); const a = L[0].b[1], z = L.at(-1).b[0], M = L.slice(1, -1), e = (z - a - M.reduce((s, q) => s + q.b[1] - q.b[0], 0)) / (L.length - 1); let x = a; place(L.map(q => q.q), () => M.forEach(({ q, b }) => { x += e; q[i ? 'y' : 'x'] = r1(q[i ? 'y' : 'x'] + x - b[0]); x += b[1] - b[0] })); toast(e < 0 ? 'La place manque : ils se chevauchent également.' : `${fr(e)} mm entre chacun.`) }
  function copy(own) {
    const L = free(), b = around(L), w = b[0][1] - b[0][0], h = b[2][1] - b[2][0], N = [], M = new Map(); let d = [w + 50, 0]; if (room()) { const R = bb(P.room.pts), ok = d => b[0][0] + d[0] >= R.x0 && b[0][1] + d[0] <= R.x1 && b[2][0] + d[1] >= R.y0 && b[2][1] + d[1] <= R.y1; d = [d, [-w - 50, 0], [0, h + 50], [0, -h - 50]].find(ok) || [200, 200] }
    edit(() => { for (const q of L) { const c = clone(q); c.id = uid(); delete c.lk; c.x = r1(c.x + d[0]); c.y = r1(c.y + d[1]); if (own && c.f) { if (!M.has(c.f)) { const f = copieF(P.furn.find(f => f.id === c.f)); V3.like(c.f, f.id); P.furn.push(f); M.set(c.f, f.id) } c.f = M.get(c.f) } N.push(c); if (room()) P.room.it.push(Ph.tag(c)); else F0().ob.push(c) } if (room()) Plan.sel = { k: 'its', ids: N.map(q => q.id) }; else tm.ids = N.map(q => q.id) }); toast(`${N.length} élément${s_(N.length)} dupliqué${s_(N.length)}. Les copies sont choisies, vous pouvez les déplacer.`);
  }
  const dup = () => room() && free().some(q => q.f) ? dialog('Dupliquer ces éléments', `<div class="mn big"><button class="b" data-k="own"><span><b>Des meubles à modifier</b><small>Les copies changent seules, les originaux restent comme ils sont.</small></span></button><button class="b" data-k="meme"><span><b>Les mêmes meubles, une fois de plus</b><small>Un changement sur l’un vaut pour tous.</small></span></button></div>`, d => d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) { d.close(); copy(k === 'own') } })) : copy();
  function del() {
    const L = free(), n = L.length, S = new Set(L), kept = items().length - n, msg = () => `${n} élément${s_(n)} supprimé${s_(n)}${kept ? `, ${kept} bloqué${s_(kept)} gardé${s_(kept)}` : ''}`; if (!n) return toast('Tout est bloqué. Débloquez d’abord ces éléments.');
    if (!room()) { edit(() => { const f = F0(); f.ob = f.ob.filter(q => !S.has(q)); if (!f.ob.length) delete f.ob; tm.ids = [] }); return toast(msg() + '. La flèche Annuler, en haut, remet tout.') }
    const c = Ph.cur(P.room), out = q => !(c && Ph.ids(P.room, q).some(i => i !== c.id)), last = furs(L.filter(out)).filter(f => !P.room.it.some(q => q.f === f.id && !(S.has(q) && out(q))));
    const go = all => { edit(() => { P.room.it = P.room.it.filter(q => !S.has(q) || c && Ph.drop(P.room, q)); if (all) { P.furn = P.furn.filter(f => !last.includes(f)); if (!P.furn.some(f => f.id === cur)) { cur = P.furn[0]?.id || null; selC = [] } } on = false; Plan.sel = null }); lost(msg()) };
    if (!last.length) return go(); dialog('Supprimer ces éléments ?', `<p>${last.length > 1 ? `${last.length} d’entre eux sont` : `« ${esc(last[0].name)} » est`} aussi dans vos meubles à fabriquer.</p><div class="mn big"><button class="b dan" data-k="all">${ic('suppr')}<span><b>Supprimer partout</b><small>Du plan, des meubles, du débit et du devis.</small></span></button><button class="b" data-k="one">${ic('plan')}<span><b>Retirer du plan seulement</b><small>Les meubles restent dans l’onglet Meubles.</small></span></button></div>`, d => d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) { d.close(); go(k === 'all') } }));
  }
  function click(d) {
    if (d.gc) { const [k, v] = cut2(d.gc); color(k, v); return true } if (!d.gr) return false; const [k, a, b] = d.gr.split(':'), L = items(), set = (q, k, v) => { if (v) q[k] = 1; else delete q[k] };
    if (k === 'go') (room() ? on : multiA && !Tem.item()) ? stop() : start(); else if (k === 'end') stop(); else if (k === 'box') { box = !box; if (box && V3.ex) V3.ex = 0; bars(); if (box) toast('Tracez un cadre dans la vue. Tout ce qui a son milieu dedans est choisi, même derrière.', 4500) } else if (k === 'all') choose(pool().map(q => q.id));
    else if (k === 'opq') edit(() => { const f = F0(); for (const q of trMap(f, Bcache(f)).keys()) delete slotR(f, q).tr; if (!isA(f)) El.tidyPo(f) }); else if (k === 'same') { const S = new Set(L.map(q => q.f || q.o)); choose(pool().filter(q => S.has(q.f || q.o)).map(q => q.id)) }
    else if (k === 'lk' || k === 'ul') { edit(() => L.forEach(q => set(q, 'lk', k === 'lk'))); toast(k === 'lk' ? `${L.length} élément${s_(L.length)} bloqué${s_(L.length)}.` : 'Débloqués.') } else if (k === 'ls') { const v = !L.every(q => q.ls); edit(() => L.forEach(q => set(q, 'ls', v))) }
    else if (k === 'del') del(); else if (!free().length) toast('Tout est bloqué. Débloquez d’abord ces éléments.'); else if (k === 'r90') turn(); else if (k === 'dup') dup(); else if (k === 'al') align(+a, +b); else if (k === 'sp') space(+a); return true;
  }
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('#dlg').open || !(room() ? on : multiA)) return; const k = e.key, ar = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], n = items().length; let ok = 1;
    if (k === 'Escape' && (room() || n)) stop(); else if (/^(Delete|Backspace)$/.test(k) && n) del(); else if (room() && (e.ctrlKey || e.metaKey) && k.toLowerCase() === 'a') choose(pool().map(q => q.id)); else if (ar && n) shift([...ar.map(v => v * (e.shiftKey ? 100 : 10)), 0]); else ok = 0; if (ok) { e.preventDefault(); e.stopImmediatePropagation() }
  }, true);
  return { get on() { return on }, get box() { return box }, hot, cad, items, tem, choose, toggle, start, stop, down2, move2, up2, marks2, trMap, trP, trAny, trL, btn, boxB, bar, form, field, click, paint3, tapT, get _a() { return arrows } };
})();
