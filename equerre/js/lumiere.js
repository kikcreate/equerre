// Lumières d'un meuble : les allumer dans la vue 3D et en poser sur une pièce. Les câbles sont dans cables.js.
IC.lampe = 'M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0012 3z'; IC.fil = 'M4 20c0-6 6-4 8-8s-2-8 4-8h4M18 2v4M20 4h2';
const Lu = (() => {
  let on = false, amb = .18; const FN = ['Côté gauche', 'Côté droit', 'Dessous', 'Dessus', 'Arrière', 'Avant'];
  // faces d'une pièce, nommées d'après leur direction dans le meuble
  const faces = r => { const M = Asm.mat(r.r), N = {}; return [0, 1, 2, 3, 4, 5].map(s => { const v = M.map(q => q[s >> 1] * (s % 2 ? 1 : -1)), i = v.map(Math.abs).indexOf(Math.max(...v.map(Math.abs))), n = FN[i * 2 + (v[i] > 0 ? 1 : 0)]; N[n] = (N[n] || 0) + 1; return { s, v, n: N[n] > 1 ? `${n} ${N[n]}` : n } }) };
  // toutes les lumières d'un meuble, dans le repère de la vue : P centre, u sens du ruban, n direction éclairée
  function src(B, edit) {
    const f = B.f, o = [], raw = f.kind === 'libre' && B.off || [0, 0, 0], a = edit ? raw : [0, 0, 0], b = edit ? [0, 0, 0] : raw.map(v => -v), IT = i => (Led.IT[i] || Led.IT[2])[1]; if (f.led?.p?.length) for (const s of Led.strips(f.led, f.W, f.H, f.D, B)) o.push({ P: Asm.add([s.x, s.y, s.z], a), u: s.ax ? [0, 1, 0] : [1, 0, 0], n: s.n, L: s.L, sp: s.sp, c: Led.fin(f.led.t), li: IT(f.led.i) });
    for (const s of Led.lamps(f, B)) o.push({ ...s, P: Asm.add(s.P, b), c: Led.fin(s.t), li: IT(s.i) });
    for (const { r } of Led.zones(f, B)) for (const c of r.cuts?.length ? Asm.all(r) : []) { if (c.u !== 'led' || Asm.through(r, c)) continue; const q = c.fl ? Asm.bake(r, c) : c, s = c.s < 0 ? -1 : 1, M = Asm.mat(r.r), t = (c.a || 0) * Math.PI / 180; o.push({ P: Asm.add(Asm.add(r.c, b), Asm.ap(M, [q.x, q.y, s * r.t / 2])), u: Asm.ap(M, [Math.cos(t), Math.sin(t), 0]), n: Asm.ap(M, [0, 0, s]), L: q.w, c: Led.fin(c.lt), li: IT(c.li), rn: 1 }) } return o;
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
  function toggle(v = !on) { const f = F0(); if (v && !has(f)) { openD.leds = true; drawM(); setTimeout(() => $('[data-d=leds]')?.scrollIntoView({ block: 'start' }), 60); return toast('Ce meuble n’a pas encore de lumière. Ajoutez-en dans « Lumières ».', 5000) } on = v; if (on && mv !== '3d') mv = '3d'; if (on) V3.ex = 0; drawM() }
  const dn = q => Math.abs(q.v[2]) > .7 ? 'Du bord avant' : Math.abs(q.v[1]) > .7 ? 'Du bord haut' : 'Du bord droit';
  function card(f, B, q, L) {
    const r = Led.zones(f, B).find(z => z.id === q.p)?.r; if (!r) return `<div class="lum"><p class="hint">La pièce qui portait cette lumière n’existe plus.</p><button class="b dan" data-lu="del" data-i="${esc(q.id)}">Retirer</button></div>`; const e = L.find(s => s.id === q.id), I = 'li.' + q.id + '.';
    const pf = q.k !== 's' && PROF[q.pf], cut = pf?.g && rainOf(q);
    return `<div class="lum"><b>${q.k === 's' ? 'Spots' : 'Ruban'} sur « ${esc(r.n)} »</b><div class="g2">${Sx(I + 'k', 'Type', q.k, [['r', 'Ruban LED'], ['s', 'Spots encastrés']])}${Sx(I + 's', 'Posé sur la face', q.s, faces(r).map(a => [a.s, a.n]))}${F(I + 'd', e ? dn(e) : 'Du bord', q.d ?? '', { ph: 'au milieu' })}${q.k === 's' ? F(I + 'n', 'Nombre', q.n || '', { ph: String(L.filter(s => s.id === q.id).length) }) : F(I + 'm', 'Marge aux bouts', q.m ?? 20)}${q.k === 's' ? '' : Sx(I + 'pf', 'Profilé', q.pf || '', [['', 'Aucun, ruban collé'], ...Object.entries(PROF).map(([k, v]) => [k, `${v.n}, ${fr(v.w)} × ${fr(v.h, 1)}`])])}${pf?.g ? F(I + 'g', 'Largeur de rainure', q.g || pf.g[0]) : ''}${Sx(I + 't', 'Lumière', q.t || 'c', Object.entries(Led.TE).map(([k, v]) => [k, v[0]]))}${Sx(I + 'i', 'Intensité', q.i || 2, Object.entries(Led.IT).map(([k, v]) => [k, v[0]]))}</div>${pf?.g ? `<p class="hint">Rainure de ${fr(q.g || pf.g[0], 1)} × ${fr(pf.g[1], 1)} mm${pf.v ? '. La largeur change selon la marque : mesurez votre profilé avant de creuser' : ''}.${cut ? ' Elle est creusée dans la pièce.' : ''}</p>` : ''}${Fil.state(f, B, { k: 'l', i: q.id })}<div class="row">${pf?.g ? `<button class="b${cut ? '' : ' pri'}" data-lu="rain" data-i="${esc(q.id)}">${cut ? 'Recreuser la rainure' : 'Creuser la rainure'}</button>` : ''}${q.pf === 'ang' ? `<button class="b" data-lu="flip" data-i="${esc(q.id)}">Éclairer de l’autre côté</button>` : ''}${pf ? `<button class="b" data-crs="p_${q.pf}">Comment ça marche ?</button>` : ''}<button class="b" data-lu="turn" data-i="${esc(q.id)}">Dans l’autre sens</button><button class="b dan" data-lu="del" data-i="${esc(q.id)}">Retirer</button></div></div>`;
  }
  function panel(f, B) {
    const L = Led.lamps(f, B), id = cSel(), p = id && partC(id), n = src(B).length, old = f.led?.p?.length; return D('leds', `Lumières${n ? ' (oui)' : ''}`, `<div class="row"><button class="b${on ? ' on' : n ? ' pri' : ''}" data-lu="on" aria-pressed="${on}">${ic('lampe')}${on ? 'Éteindre' : 'Allumer'}</button></div>
    ${p ? `<p class="hint">Pièce choisie : ${esc(p.n)}.</p><div class="row"><button class="b" data-lu="add" data-i="r">Ajouter un ruban</button><button class="b" data-lu="add" data-i="s">Ajouter des spots</button></div>` : '<p class="hint">Touchez une pièce du meuble pour y poser un ruban ou des spots.</p>'}${(f.eli || []).map(q => card(f, B, q, L)).join('')}
    ${old ? `<div class="lum"><b>Éclairage posé avant</b><p class="hint">${f.led.p.map(k => Led.PO[k]?.[0]).filter(Boolean).map(esc).join(', ')}. Il reste en place. Pour le changer, retirez-le et ajoutez des rubans pièce par pièce.</p><button class="b dan" data-lu="old">Retirer cet éclairage</button></div>` : ''}
    <button class="b" data-crs="p_choix">${ic('guidel')}Bien choisir ruban et profilé</button>`) + Fil.panel(f, B);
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
      case 'old': edit(() => delete f.led); break; default: Fil.click(d.lu, i);
    } return true;
  }
  document.addEventListener('input', e => { if (e.target.id === 'lua') { amb = e.target.value / 100; V3.amb() } });
  const bar = f => `<button class="b${on ? ' on' : ''}" data-lu="on" aria-pressed="${on}">${ic('lampe')}Lumières</button>` + (on ? `<label class="ck rgx">Pièce<input type="range" id="lua" min="0" max="100" value="${Math.round(amb * 100)}" aria-label="Lumière de la pièce, de la nuit au jour"></label>` : '');
  return { src, group, panel, field, click, bar, toggle, has, get on() { return on }, set on(v) { on = v }, get amb() { return amb } };
})();
