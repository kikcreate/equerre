// Lumières d'un meuble : les allumer dans la vue 3D, en poser sur une pièce, et montrer le passage du fil
IC.lampe = 'M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0012 3z'; IC.fil = 'M4 20c0-6 6-4 8-8s-2-8 4-8h4M18 2v4M20 4h2';
const Lu = (() => {
  let on = false, amb = .18; const FN = ['Côté gauche', 'Côté droit', 'Dessous', 'Dessus', 'Arrière', 'Avant'];
  // faces d'une pièce, nommées d'après leur direction dans le meuble
  const faces = r => { const M = Asm.mat(r.r), N = {}; return [0, 1, 2, 3, 4, 5].map(s => { const v = M.map(q => q[s >> 1] * (s % 2 ? 1 : -1)), i = v.map(Math.abs).indexOf(Math.max(...v.map(Math.abs))), n = FN[i * 2 + (v[i] > 0 ? 1 : 0)]; N[n] = (N[n] || 0) + 1; return { s, v, n: N[n] > 1 ? `${n} ${N[n]}` : n } }) };
  // toutes les lumières d'un meuble, dans le repère de la vue : P centre, u sens du ruban, n direction éclairée
  function src(B, edit) {
    const f = B.f, o = [], raw = f.kind === 'libre' && B.off || [0, 0, 0], a = edit ? raw : [0, 0, 0], b = edit ? [0, 0, 0] : raw.map(v => -v), IT = i => (Led.IT[i] || Led.IT[2])[1]; if (f.led?.p?.length) for (const s of Led.strips(f.led, f.W, f.H, f.D, B)) o.push({ P: Asm.add([s.x, s.y, s.z], a), u: s.ax ? [0, 1, 0] : [1, 0, 0], n: s.n, L: s.L, sp: s.sp, c: Led.fin(f.led.t), li: IT(f.led.i) });
    for (const s of Led.lamps(f, B)) o.push({ ...s, P: Asm.add(s.P, b), c: Led.fin(s.t), li: IT(s.i) });
    for (const { r } of Led.zones(f, B)) for (const c of r.cuts?.length ? Asm.all(r) : []) { if (c.u !== 'led' || Asm.through(r, c)) continue; const q = c.fl ? Asm.bake(r, c) : c, s = c.s < 0 ? -1 : 1, M = Asm.mat(r.r), t = (c.a || 0) * Math.PI / 180; o.push({ P: Asm.add(Asm.add(r.c, b), Asm.ap(M, [q.x, q.y, s * r.t / 2])), u: Asm.ap(M, [Math.cos(t), Math.sin(t), 0]), n: Asm.ap(M, [0, 0, s]), L: q.w, c: Led.fin('c'), li: 1, rn: 1 }) } return o;
  }
  // profilé : corps en aluminium et diffuseur
  function prof(s, b, c) {
    const q = PROF[s.pf], n = new THREE.Vector3(...(s.nb || s.n)), u = new THREE.Vector3(...s.u), g = new THREE.Group(), z = u.clone().cross(n), e = Math.sign(z.dot(new THREE.Vector3(...s.v))) || 1, box = (w, h, d, y, k, m, r) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.position.set(0, y, k); x.userData.r = r; g.add(x); return x }, al = [V3.fin('inox'), { v: 'inox', k: 'metal' }], L = [V3.fin(c), { v: c, o: 'led', ln: s.n, li: (Led.IT[s.i] || Led.IT[2])[1] }];
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, n, z)); g.position.set(...Asm.add(s.P, b));
    if (s.pf === 'ang') { const o = e * (s.fl ? -1 : 1); box(s.L, 1.4, q.w, .7, 0, ...al); box(s.L, q.h, 1.4, q.h / 2, o * (q.w / 2 - .7), ...al); const d = box(s.L - 2, 1.4, Math.hypot(q.w, q.h) - 6, q.h / 2, 0, ...L); d.rotation.x = -o * Math.atan2(q.h, q.w) }
    else if (q.g) { box(s.L, 1.2, q.w, .6, 0, ...al); box(s.L - 2, 1, q.w - 8, 1.5, 0, ...L) } else { box(s.L, q.h, q.w, q.h / 2, 0, ...al); box(s.L - 2, 1, q.w - 5, q.h + .3, 0, ...L) } return g;
  }
  // rubans et spots posés sur une pièce, dessinés dans la vue
  function group(B, edit) {
    const G = new THREE.Group(), b = edit || B.f.kind !== 'libre' ? [0, 0, 0] : B.off.map(v => -v); for (const s of Led.lamps(B.f, B)) {
      const c = Led.fin(s.t); if (s.pf && !s.sp) { G.add(prof(s, b, c)); continue } const n = new THREE.Vector3(...s.n), m = new THREE.Mesh(s.sp ? new THREE.CylinderGeometry(30, 30, 4, 24) : new THREE.BoxGeometry(s.L, 4, 10), V3.fin(c)), u = new THREE.Vector3(...s.u); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, n, u.clone().cross(n))); m.position.set(...Asm.add(Asm.add(s.P, b), s.n.map(v => v * 2))); m.userData.r = { v: c, o: 'led', ln: s.n, li: (Led.IT[s.i] || Led.IT[2])[1] * (s.sp ? 2.5 : 1) }; G.add(m);
      if (s.sp) { const r = new THREE.Mesh(new THREE.TorusGeometry(33, 4, 8, 28), V3.fin('inox')); r.rotation.x = Math.PI / 2; r.userData.r = { v: 'inox', k: 'metal' }; m.add(r) }
    } return G;
  }
  const has = f => { const B = f && Bcache(f); return !!B && src(B).length > 0 };
  function toggle(v = !on) { const f = F0(); if (v && !has(f)) { openD.leds = true; drawM(); setTimeout(() => $('[data-d=leds]')?.scrollIntoView({ block: 'start' }), 60); return toast('Ce meuble n’a pas encore de lumière. Ajoutez-en dans « Lumières et fil ».', 5000) } on = v; if (on && mv !== '3d') mv = '3d'; if (on) V3.ex = 0; drawM() }
  const dn = q => Math.abs(q.v[2]) > .7 ? 'Du bord avant' : Math.abs(q.v[1]) > .7 ? 'Du bord haut' : 'Du bord droit';
  function card(f, B, q, L) {
    const r = Led.zones(f, B).find(z => z.id === q.p)?.r; if (!r) return `<div class="lum"><p class="hint">La pièce qui portait cette lumière n’existe plus.</p><button class="b dan" data-lu="del" data-i="${esc(q.id)}">Retirer</button></div>`; const e = L.find(s => s.id === q.id), I = 'li.' + q.id + '.';
    const pf = q.k !== 's' && PROF[q.pf], cut = pf?.g && rainOf(q);
    return `<div class="lum"><b>${q.k === 's' ? 'Spots' : 'Ruban'} sur « ${esc(r.n)} »</b><div class="g2">${Sx(I + 'k', 'Type', q.k, [['r', 'Ruban LED'], ['s', 'Spots encastrés']])}${Sx(I + 's', 'Posé sur la face', q.s, faces(r).map(a => [a.s, a.n]))}${F(I + 'd', e ? dn(e) : 'Du bord', q.d ?? '', { ph: 'au milieu' })}${q.k === 's' ? F(I + 'n', 'Nombre', q.n || '', { ph: String(L.filter(s => s.id === q.id).length) }) : F(I + 'm', 'Marge aux bouts', q.m ?? 20)}${q.k === 's' ? '' : Sx(I + 'pf', 'Profilé', q.pf || '', [['', 'Aucun, ruban collé'], ...Object.entries(PROF).map(([k, v]) => [k, `${v.n}, ${fr(v.w)} × ${fr(v.h, 1)}`])])}${pf?.g ? F(I + 'g', 'Largeur de rainure', q.g || pf.g[0]) : ''}${Sx(I + 't', 'Lumière', q.t || 'c', Object.entries(Led.TE).map(([k, v]) => [k, v[0]]))}${Sx(I + 'i', 'Intensité', q.i || 2, Object.entries(Led.IT).map(([k, v]) => [k, v[0]]))}</div>${pf?.g ? `<p class="hint">Rainure de ${fr(q.g || pf.g[0], 1)} × ${fr(pf.g[1], 1)} mm${pf.v ? '. La largeur change selon la marque : mesurez votre profilé avant de creuser' : ''}.${cut ? ' Elle est creusée dans la pièce.' : ''}</p>` : ''}<div class="row">${pf?.g ? `<button class="b${cut ? '' : ' pri'}" data-lu="rain" data-i="${esc(q.id)}">${cut ? 'Recreuser la rainure' : 'Creuser la rainure'}</button>` : ''}${q.pf === 'ang' ? `<button class="b" data-lu="flip" data-i="${esc(q.id)}">Éclairer de l’autre côté</button>` : ''}${pf ? `<button class="b" data-crs="p_${q.pf}">Comment ça marche ?</button>` : ''}<button class="b" data-lu="turn" data-i="${esc(q.id)}">Dans l’autre sens</button><button class="b dan" data-lu="del" data-i="${esc(q.id)}">Retirer</button></div></div>`;
  }
  function panel(f, B) {
    const L = Led.lamps(f, B), id = cSel(), p = id && partC(id), n = src(B).length, W = Led.wires(f, B), W_ = W.reduce((a, w) => a + w.L, 0); return D('leds', `Lumières et fil${n || W.length ? ' (oui)' : ''}`, `<div class="row"><button class="b${on ? ' on' : n ? ' pri' : ''}" data-lu="on" aria-pressed="${on}">${ic('lampe')}${on ? 'Éteindre' : 'Allumer'}</button></div>
    <h3 class="h3">Sur une pièce</h3>${p ? `<p class="hint">Pièce choisie : ${esc(p.n)}.</p><div class="row"><button class="b" data-lu="add" data-i="r">Ajouter un ruban</button><button class="b" data-lu="add" data-i="s">Ajouter des spots</button></div>` : '<p class="hint">Touchez une pièce du meuble pour y poser un ruban ou des spots.</p>'}${(f.eli || []).map(q => card(f, B, q, L)).join('')}
    <button class="b" data-crs="p_choix">${ic('guidel')}Bien choisir ruban et profilé</button>
    <h3 class="h3">Sur tout le meuble</h3>${Led.form(f.led, isA(f))}
    <h3 class="h3">Fil</h3><p class="hint">${W.length ? `${fr(Math.ceil(W_ / 100) / 10, 1)} m en tout. La longueur est ajoutée à la quincaillerie.` : 'Montrez par où passe le câble, de l’alimentation jusqu’aux lumières.'}</p><div class="row"><button class="b" data-lu="auto">Proposer un passage</button><button class="b${Fil.tool ? ' on' : ''}" data-lu="fil">${ic('fil')}${W.length ? 'Modifier le fil' : 'Tracer le fil'}</button>${W.length ? `<button class="b" data-lu="hide">${f.fil.h ? 'Montrer' : 'Cacher'}</button><button class="b dan" data-lu="clear">Effacer</button>` : ''}</div>`);
  }
  // rainure du profilé encastré, creusée au bon endroit dans la pièce
  const rainOf = q => { const r = partC(q.p); return r?.cuts?.find(c => c.pf === q.id) };
  function rain(q) {
    const f = F0(), B = Bcache(f), e = Led.lamps(f, B).find(s => s.id === q.id), r = partC(q.p), g = PROF[q.pf]?.g; if (!e?.lo || !r || !g) return; const { i, sg, u, L, p, t } = e.lo, w = q.g || g[0]; if (i !== 2) return toast('Une rainure dans un chant se fait à la défonceuse : elle n’est pas dessinée ici.', 5000); if (t < g[1] + 3) return toast(`La pièce fait ${fr(t, 1)} mm : trop mince pour une rainure de ${fr(g[1], 1)} mm. Prenez un profilé plus fin ou en applique.`, 6000);
    const c = { id: uid(), k: 'rect', x: r1(p[0]), y: r1(p[1]), w: r1(u === 0 ? L + 4 : w), h: r1(u === 0 ? w : L + 4), d: g[1], s: sg, u: 'autre', pf: q.id }; let R; edit(() => { R = cPut(r, [...(r.cuts || []).filter(c => c.pf !== q.id), c]) }); sayC(R); if (!R?.n) toast(`Rainure de ${fr(w, 1)} × ${fr(g[1], 1)} mm creusée. Elle figure sur le plan de fabrication.`, 5000);
  }
  function add(k) {
    const f = F0(), id = cSel(), r = id && partC(id); if (!r) return toast('Touchez d’abord une pièce du meuble.'); const F_ = faces(r), M = Asm.mat(r.r), big = [4, 5].map(s => F_[s]), B = Bcache(f), o = isA(f) ? B.off : [0, 0, 0], c = [f.W / 2, f.H / 2, f.D / 2].map((v, i) => v + o[i] - r.c[i]), s = Math.abs(M[1][2]) > .7 ? big.find(a => a.v[1] < 0) : big.reduce((a, b) => Asm.dot(a.v, c) >= Asm.dot(b.v, c) ? a : b);
    openD.leds = true; edit(() => (f.eli ||= []).push({ id: uid(), p: id, k, s: s.s, d: k === 's' ? null : 40 })); if (!on) toggle(true);
  }
  function field(id, val) {
    const [a, k, m] = id.split('.'); if (a !== 'li') return false; const f = F0(), q = f.eli?.find(q => q.id === k); if (!q) return true; edit(() => { if (m === 'k' || m === 't') q[m] = val; else if (m === 'pf') { if (PROF[val]) q.pf = val; else delete q.pf; delete q.g } else if (m === 'g') { const v = num(val, NaN); if (v >= 5) q.g = clamp(r1(v), 5, 60); else delete q.g } else if (m === 's' || m === 'i') q[m] = +val; else { const v = num(val, NaN); if (v >= 0) q[m] = m === 'n' ? clamp(Math.round(v), 0, 40) : r1(v); else q[m] = null; if (m === 'n' && !q.n) delete q.n; if (m === 'm' && q.m === null) delete q.m } }); return true;
  }
  function click(d) {
    if (!d.lu) return false; const f = F0(), i = d.i; switch (d.lu) {
      case 'on': toggle(); break; case 'add': add(i); break; case 'rain': rain(f.eli.find(q => q.id === i)); break; case 'flip': edit(() => { const q = f.eli.find(q => q.id === i); if (q.o) delete q.o; else q.o = 1 }); break;
      case 'del': edit(() => { f.eli = f.eli.filter(q => q.id !== i); if (!f.eli.length) delete f.eli }); break; case 'turn': edit(() => { const q = f.eli.find(q => q.id === i); if (q.v) delete q.v; else q.v = 1 }); break;
      case 'auto': Fil.auto(); break; case 'fil': Fil.tool ? Fil.stop() : Fil.start(); break; case 'hide': edit(() => { if (f.fil.h) delete f.fil.h; else f.fil.h = 1 }); break; case 'clear': Fil.stop(); edit(() => delete f.fil); break; default: Fil.click(d.lu);
    } return true;
  }
  document.addEventListener('input', e => { if (e.target.id === 'lua') { amb = e.target.value / 100; V3.amb() } });
  const bar = f => `<button class="b${on ? ' on' : ''}" data-lu="on" aria-pressed="${on}">${ic('lampe')}Lumières</button>` + (on ? `<label class="ck rgx">Pièce<input type="range" id="lua" min="0" max="100" value="${Math.round(amb * 100)}" aria-label="Lumière de la pièce, de la nuit au jour"></label>` : '');
  return { src, group, panel, field, click, bar, toggle, has, get on() { return on }, set on(v) { on = v }, get amb() { return amb } };
})();
// ---------- fil des LED ----------
const Fil = (() => {
  let tool = null, drag = null; const COL = '#e8641e', R3 = v => Math.round(v * 1e5) / 1e5, W = (f, B = Bcache(f)) => Led.wires(f, B), of = () => { const f = F0(); return tool && f?.fil?.l?.find(w => w.id === tool.id) };
  // point accroché à une pièce : il la suit si elle bouge ou change de taille
  function anch(p, id, Z) { let r = id && Z.find(z => z.id === id); if (!r) { let d = 1e9; for (const z of Z) { const b = Asm.bbx([z.r]), e = Math.hypot(...p.map((v, i) => Math.max(b.a[i] - v, 0, v - b.b[i]))); if (e < d) { d = e; r = z } } } const a = p.map(v => Math.round(v * 10) / 10); if (!r) return { p: '', u: [0, 0, 0], a }; const q = r.r, b = bb(q.p), M = Asm.mat(q.r), v = Asm.sub(p, q.c), l = [0, 1, 2].map(j => M[0][j] * v[0] + M[1][j] * v[1] + M[2][j] * v[2]), lo = [b.x0, b.y0, -q.t / 2], hi = [b.x1, b.y1, q.t / 2]; return { p: r.id, u: l.map((v, i) => R3((v - lo[i]) / (hi[i] - lo[i] || 1))), a } }
  // aligne sur le point voisin, pour des passages droits
  function snap(h, near) { const p = h.p.map((v, i) => v + h.n[i] * 4); if (guideOn) for (const i of [0, 1, 2]) { if (Math.abs(h.n[i]) > .5) continue; const t = V3.pxmm(p) * 14; let b = null; for (const q of near) if (q && Math.abs(q[i] - p[i]) < t && (b === null || Math.abs(q[i] - p[i]) < Math.abs(b - p[i]))) b = q[i]; if (b !== null) p[i] = b } return p }
  const say = () => { const w = of(), f = F0(), L = w && W(f).find(q => q.id === w.id)?.L; setHud(!tool ? '' : !w ? 'Touchez l’endroit de l’alimentation' : w.pts.length < 2 ? 'Touchez le passage du fil, point après point' : `Fil : ${fr(L / 1000, 2)} m · touchez pour continuer, glissez un point pour le déplacer`) };
  function start() { const f = F0(); if (mv !== '3d') mv = '3d'; if (cutOn) setCut(''); Cf.stop(); selA = []; selE = null; El.setM(f, []); multiA = false; mateA = null; stretchOn = false; fxOn = false; V3.ex = 0; tool = { id: f.fil?.l?.at(-1)?.id }; if (f.fil?.h) edit(() => delete f.fil.h); drawM(); say() }
  function stop() { if (!tool) return; const f = F0(); tool = null; drag = null; setHud(''); if (f?.fil?.l?.some(w => w.pts.length < 2)) edit(() => { f.fil.l = f.fil.l.filter(w => w.pts.length > 1); if (!f.fil.l.length) delete f.fil }); drawM() }
  function tap(h) {
    if (!h) return toast('Touchez une pièce du meuble.'); const f = F0(), w = of(), P = w && W(f).find(q => q.id === w.id).P, p = snap(h, [P?.at(-1)]), q = anch(p, h.id, Led.zones(f, Bcache(f))); edit(() => { if (w) w.pts.push(q); else { tool.id = uid(); ((f.fil ||= { l: [] }).l ||= []).push({ id: tool.id, pts: [q] }) } }); say();
  }
  // point sous le doigt, dans tous les fils
  function near(x, y) { const f = F0(); let b = null; for (const w of W(f)) w.P.forEach((p, i) => { const s = V3.room3.proj(p); if (!s) return; const d = Math.hypot(s[0] - x, s[1] - y) + (w.id === tool.id ? 0 : 4); if (d < 24 && (!b || d < b.d)) b = { d, id: w.id, i } }); return b }
  function down(x, y) { drag = near(x, y); if (drag) { drag.f0 = clone(F0().fil); tool.id = drag.id } return !!drag }
  function move(h) { if (!drag || !h) return; const f = F0(), w = f.fil.l.find(w => w.id === drag.id), P = W(f).find(q => q.id === drag.id).P; if (!drag.m) { drag.m = 1; f.fil = clone(drag.f0); begin() } const g = F0().fil.l.find(w => w.id === drag.id); g.pts[drag.i] = anch(snap(h, [P[drag.i - 1], P[drag.i + 1]]), h.id, Led.zones(f, Bcache(f))); V3.wire(); say() }
  function up(ok) { const D = drag; drag = null; if (!D) return; if (D.m) { if (ok) after(); else hist(H.u, H.r); say() } else { barA(F0()); V3.req() } }
  function auto() {
    const f = F0(), B = Bcache(f), S = Lu.src(B, true); if (!S.length) return toast('Ajoutez d’abord une lumière à ce meuble.'); const Z = Led.zones(f, B), o = isA(f) ? B.off : [0, 0, 0], fo = isA(f) ? null : B.parts.find(p => p.cat === 'fond'), zb = o[2] + (fo ? fo.z1 : 0) + 5, xs = o[0] + f.W - (isA(f) ? 20 : (+f.fr || 0) + f.th + 12), ys = o[1] + Math.min(60 + (f.base && f.base !== 'sol' ? +f.bh || 0 : 0), f.H / 3), l = [];
    let sp = null; const lines = []; for (const s of S) { if (s.sp && sp && Math.abs(sp.P[1] - s.P[1]) < 5 && Math.abs(sp.P[2] - s.P[2]) < 5) { sp.more.push(s.P); continue } const e = { P: s.P, more: [], s }; if (s.sp) sp = e; else e.P = [1, -1].map(k => Asm.add(s.P, s.u.map(v => v * k * s.L / 2))).sort((a, b) => Math.hypot(a[0] - xs, a[1] - ys) - Math.hypot(b[0] - xs, b[1] - ys))[0]; lines.push(e) }
    // un fil principal monte derrière, et une branche part vers chaque lumière
    const top = Math.max(...lines.map(e => e.P[1])), br = lines.length > 1 && top - ys > 40, put = (pts, b) => l.push({ id: uid(), ...(b ? { b: 1 } : {}), pts: pts.filter((p, i) => !i || Math.hypot(...p.map((v, j) => v - pts[i - 1][j])) > 2).map(p => anch(p, null, Z)) }); if (br) put([[xs, ys, zb], [xs, top, zb]]);
    for (const e of lines) { const all = [e.P, ...e.more].sort((a, b) => b[0] - a[0]), A = all[0], y = A[1], pts = br ? [[xs, y, zb]] : [[xs, ys, zb], [xs, y, zb]]; if (Math.abs(A[0] - xs) > 3) pts.push([A[0], y, zb]); if (Math.abs(A[2] - zb) > 3) pts.push(A); pts.push(...all.slice(1)); if (pts.length > 1) put(pts, br) }
    openD.leds = true; edit(() => f.fil = { l }); if (mv !== '3d') { mv = '3d'; drawM() } toast('Passage proposé depuis le bas, à l’arrière droit. « Modifier le fil » permet de glisser chaque point.', 5000);
  }
  function click(k) { const f = F0(), w = of(); if (k === 'fend') stop(); if (k === 'fnew') { tool.id = null; say(); barA(f); V3.req() } if (k === 'fback' && w) { edit(() => { w.pts.pop(); if (!w.pts.length) { f.fil.l = f.fil.l.filter(q => q !== w); if (!f.fil.l.length) delete f.fil; tool.id = null } }); say() } if (k === 'fdel' && w) { edit(() => { f.fil.l = f.fil.l.filter(q => q !== w); if (!f.fil.l.length) delete f.fil }); tool.id = F0().fil?.l.at(-1)?.id; say(); barA(F0()); V3.req() } }
  const bar = () => { const w = of(), b = (k, t, on = 1, c = '') => `<button class="b ${c}" data-lu="${k}"${on ? '' : ' disabled'}>${t}</button>`; return b('fend', 'Terminer', 1, 'pri') + b('fnew', 'Nouveau fil', !!w) + b('fback', 'Retirer le dernier point', !!w) + b('fdel', 'Effacer ce fil', !!w, 'dan') };
  // tracé dans la vue : vif là où on le voit, pâle derrière les pièces
  function group(B, edit) {
    const f = B.f, G = new THREE.Group(); if (f.fil?.h || !f.fil?.l?.length) return G; const o = edit || f.kind !== 'libre' ? [0, 0, 0] : B.off, m = new THREE.MeshStandardMaterial({ color: COL, roughness: .5, emissive: COL, emissiveIntensity: .35 }), gh = new THREE.MeshBasicMaterial({ color: COL, depthTest: false, transparent: true, opacity: .38 }), v = p => new THREE.Vector3(...Asm.sub(p, o)), r = clamp(Math.max(f.W, f.H) / 420, 2.5, 5); for (const w of W(f, B)) {
      const V = w.P.map(v); V.forEach((q, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m); s.position.copy(q); G.add(s); if (!i) return; const a = V[i - 1], d = q.clone().sub(a), l = d.length(); if (l < .5) return; const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 10), m); c.position.copy(a).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); G.add(c); const h = new THREE.Mesh(c.geometry, gh); h.renderOrder = 6; c.add(h) });
      if (w.b) continue; const a = new THREE.Mesh(new THREE.BoxGeometry(60, 34, 22), new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: .6 })); a.position.copy(V[0]); a.userData.al = 1; G.add(a);
    } return G;
  }
  function paint(g, w, h, k = 1) {
    const f = F0(); if (!f?.fil?.l?.length || f.fil.h) return; const pj = p => V3.room3.projW(p, w, h), L = W(f), seen = []; g.save(); g.font = `600 ${13 * k}px Barlow, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const q of L) { if (q.b) continue; const p = pj(q.P[0]); if (!p || seen.some(s => Math.hypot(s[0] - p[0], s[1] - p[1]) < 30 * k)) continue; seen.push(p); const t = 'Alimentation', n = g.measureText(t).width + 12 * k; g.fillStyle = '#fff'; g.strokeStyle = COL; g.lineWidth = 1.5 * k; g.beginPath(); g.rect(p[0] - n / 2, p[1] + 14 * k, n, 20 * k); g.fill(); g.stroke(); g.fillStyle = '#17212b'; g.fillText(t, p[0], p[1] + 24.500 * k) }
    if (tool) for (const q of L) { const me = q.id === tool.id; q.P.forEach((p, i) => { const s = pj(p); if (!s) return; g.beginPath(); g.arc(s[0], s[1], (me ? 9 : 6) * k, 0, 7); g.fillStyle = me ? COL : '#fff'; g.fill(); g.lineWidth = 2.5 * k; g.strokeStyle = me ? '#fff' : COL; g.stroke() }) } g.restore();
  }
  return { get tool() { return tool }, start, stop, tap, down, move, up, auto, click, bar, group, paint, COL };
})();
