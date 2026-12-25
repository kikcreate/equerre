// Découpes de panneaux : mêmes outils en 3D et sur les vues à plat, pour un assemblage comme pour un meuble calculé
let cutOn = '', cutId = null, cutO = { d: 0, f: 0 }, cutP = null;                  // outil actif, découpe choisie { pid, id }, réglages de la prochaine, pièce choisie d'un meuble calculé
const CUTS = { sel: ['Choisir', 'M6 3l12 9-5 1 3 6-3 1-3-6-4 4z'], rect: ['Rectangle', 'M4 7h16v10H4z'], rond: ['Rond', 'M12 5a7 7 0 100 14 7 7 0 000-14z'], oblong: ['Oblong', 'M8 8h8a4 4 0 010 8H8a4 4 0 010-8z'], angle: ['Angle', 'M4 4h9l7 7v9H4z'], scie: ['Coupe droite', 'M12 3v4M12 10v4M12 17v4M4 5v14M20 5v14'], forme: ['Forme libre', 'M5 14c-1-6 4-10 8-8s2 4 5 5 2 7-3 8-9 1-10-5z'] };
IC.prec = 'M15 5l-7 7 7 7'; IC.suiv = 'M9 5l7 7-7 7'; IC.decoupe = 'M4 4h16v7h-6v3h-4v-3H4zM4 15v5h16v-5'; for (const k in CUTS) IC['ct_' + k] = CUTS[k][1];
// ---------- pièces à découper ----------
// Un assemblage donne ses pièces. Un meuble calculé donne les mêmes objets, reconstruits depuis ses panneaux : id = « clé de l'élément#numéro ».
const partC_ = new WeakMap();
function partsC(f, B) {
  if (!f) return []; if (isA(f)) return f.parts; B ||= Bcache(f); if (!partC_.has(B)) { const N = {}; partC_.set(B, B.parts.filter(p => !p.deco && p.k).map(p => { const j = N[p.k] = (N[p.k] ?? -1) + 1, r = p.ref || Asm.fromB(p, p.k + '#' + j); return Object.assign(r, { k: p.k, j, cat: p.cat, or: p.or }) })) } return partC_.get(B);
}
const partC = id => partsC(F0()).find(p => p.id === id), kOf = id => id.slice(0, id.lastIndexOf('#'));
const cSel = () => { const f = F0(); if (!f) return null; if (isA(f)) return selA.length === 1 && f.parts.some(p => p.id === selA[0]) ? selA[0] : null; const k = selE?.f === f.id && selE.k, L = k ? partsC(f).filter(p => p.k === k) : []; return (L.find(p => p.id === cutP) || L[0])?.id || null };
const cPick = id => { if (isA(F0())) selA = [id]; else { cutP = id; El.pick(kOf(id), true) } if (cutId?.pid !== id) cutId = null };
const cutPart = () => cutId && partC(cutId.pid), theCut = () => cutPart()?.cuts?.find(c => c.id === cutId.id);
// remet à jour ce qui est affiché ; v : la vue seulement
const cRef = v => { const f = F0(); if (!f) return; if (mv === '3d') V3.marks(); else drawE(f, Bcache(f), !!msvgV); barA(f); if (!v) panelM(f, Bcache(f)) };
const volC = z => Asm.shape(z).S.reduce((a, s) => a + s.L.reduce((n, l) => n + area(l), 0) * (s.b - s.a), 0);
const cenC = c => { if (c.k !== 'forme') return c; const b = bb(c.p), x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2, r = v => Math.round(v * 1000) / 1000; if (c.op) return c; const M = L => L.map(q => [r(q[0] - x), r(q[1] - y)]); return { ...c, x: r((c.x || 0) + x), y: r((c.y || 0) + y), p: M(c.p), ...(c.nd ? { nd: M(c.nd) } : {}) } };
// enregistre les découpes d'une pièce. Assemblage : un panneau séparé donne plusieurs pièces. Meuble calculé : le plus grand morceau reste, les autres sont retirés.
function cPut(p, L, line) {
  const f = F0(); L = L.map(cenC); if (isA(f)) { if (L.length) p.cuts = L; else delete p.cuts; const R = Asm.split(f, p, line); if (R) { selA = R.map(p => p.id); cutId = null; return { n: R.length } } return line ? null : {} }
  const C = El.info(f, p.k), Ar = R => R.reduce((a, r) => a + area(r.o) + r.h.reduce((b, h) => b + area(h), 0), 0), off = r => L.push(cenC({ id: uid(), k: 'forme', x: 0, y: 0, p: r.o, d: 0, s: 1 })); let n = 0; if (!C) return null;
  if (line) { const H = Asm.halves(p, line).filter(R => Ar(R) > 1).sort((a, b) => Ar(a) - Ar(b)); if (H.length < 2) return null; H[0].forEach(off); n = 1 }
  const R = Asm.regions(Asm.shape({ ...p, cuts: L }).T).sort((a, b) => Ar([b]) - Ar([a])); if (R.length > 1) { R.slice(1).forEach(off); n = 1 }
  const h = El.slot(C), m = Asm.mat(p.r), cu = { ...h.cu }; if (L.length) cu[p.j] = { c: L, z: Asm.dims(p).slice(0, 2), a: Math.abs(m[0][2]) > .9 ? 's' : '' }; else delete cu[p.j]; if (Object.keys(cu).length) h.cu = cu; else delete h.cu; El.tidyPo(f); if (n) cutId = null; return { out: n };
}
const sayC = r => { if (r?.n) toast(`Le panneau est maintenant en ${r.n} pièces.`); if (r?.out) toast('Le petit morceau est retiré.', 7000, ['Garder les deux', () => { hist(H.u, H.r); clickA({ dataset: { ax: 'boom' } }) }]) };
function addCut(p, c) {
  const q = { ...p, cuts: [...(p.cuts || []), c] }, v = volC(q); if (Math.abs(v - volC(p)) < 1) return toast('Cette découpe ne touche pas de matière.'); if (v < 1) return toast('Il ne resterait rien du panneau.'); let r;
  edit(() => { cPick(p.id); cutId = { pid: p.id, id: c.id }; r = cPut(p, q.cuts) }); sayC(r);
}
const newC = (k, s, o) => ({ id: uid(), k, x: 0, y: 0, w: 0, h: 0, d: cutO.d || 0, s, ...(cutO.sy ? { sy: cutO.sy } : {}), ...o });
function snapC(p, v, i, thr, skip) {                                             // accroche aux bords, au milieu et aux autres découpes, sinon pas de 5 mm
  const b = bb(p.p), a = i ? b.y0 : b.x0, z = i ? b.y1 : b.x1; if (!guideOn) return { v: r1(a + Math.round(v - a)) }; const N = Asm.SN, T = [...(N.bo ? [a, z] : []), ...(N.mi ? [(a + z) / 2] : [])]; thr *= N.z; if (N.dc) for (const c of p.cuts || []) if (c.id !== skip) { const q = bb(Asm.cutPoly(p, c)), m = i ? [q.y0, q.y1] : [q.x0, q.x1]; T.push(...m, ...(N.mi ? [(m[0] + m[1]) / 2] : [])) }
  let o = null; for (const t of T) if (Math.abs(t - v) < thr && (!o || Math.abs(t - v) < Math.abs(o.v - v))) o = { v: r1(t), g: [i, t] }; const q = N.pa ? 5 : 1; return o || { v: r1(a + Math.round((v - a) / q) * q) };
}
const rdpC = (p, e) => { if (p.length < 3) return p; const a = p[0], z = p.at(-1), l = Math.hypot(z[0] - a[0], z[1] - a[1]); let m = 0, k = 0; p.forEach((q, i) => { const d = l < 1 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((z[0] - a[0]) * (q[1] - a[1]) - (z[1] - a[1]) * (q[0] - a[0])) / l; if (d > m) { m = d; k = i } }); return m < e ? [a, z] : [...rdpC(p.slice(0, k + 1), e).slice(0, -1), ...rdpC(p.slice(k), e)] };
const edgeL = (u, m, B, i) => { const s = i ? 1 : -1, t = Math.min(...[0, 1].map(k => { const e = s * m[k] > 0 ? (k ? B.y1 : B.x1) + 60 : (k ? B.y0 : B.x0) - 60; return Math.abs((e - u[k]) / m[k]) })); return [u[0] + s * m[0] * t, u[1] + s * m[1] * t] };
// découpe visée en q (repère du profil) : 0 dedans, sinon distance au bord
function cutDist(p, c, q) { const P = Asm.cutPoly(p, c); let k = false, d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i]; if ((b[1] > q[1]) !== (a[1] > q[1]) && q[0] < (a[0] - b[0]) * (q[1] - b[1]) / (a[1] - b[1]) + b[0]) k = !k; const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((q[0] - a[0]) * x + (q[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1); d = Math.min(d, Math.hypot(a[0] + x * t - q[0], a[1] + y * t - q[1])) } return k ? 0 : d }
// la plus proche dans la tolérance ; à l'intérieur de plusieurs, la plus petite ; la découpe déjà choisie passe devant
function cutNear(p, q, tol) { let o = null; for (const c of p.cuts || []) { const d = cutDist(p, c, q), z = bb(Asm.cutPoly(p, c)), a = (z.x1 - z.x0) * (z.y1 - z.y0) * (cutId?.id === c.id ? .01 : 1); if (d <= tol && (!o || d < o.d - .01 || Math.abs(d - o.d) < .01 && a < o.a)) o = { c, d, a } } return o }
// ---------- gestes, communs à la 3D et aux vues à plat ----------
// h : { id, q: { p: pièce }, s: face, xy, side: vue par la tranche, cut: découpe visée }
const EDC = {
  cutting: () => !!cutOn, cutTool: () => cutOn, cutSel: () => cutId, cSel,
  vp: B => partsC(B.f, B), dots: p => CX.dots(p), knob: i => CX.knob(i), pile: (L, m) => Pile.show(L, m),
  cutHandles(p, c) { const o = CX.handles(p, c); if (o) return o; const q = bb(Asm.cutPoly(p, c)); if (c.k === 'rond') return [[c.x, c.y], [c.x + c.w / 2, c.y]]; if (c.k === 'angle') { const X = c.q[0] > 0 ? q.x1 : q.x0, Y = c.q[1] > 0 ? q.y1 : q.y0; return [[(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2], [X - c.q[0] * c.w, Y], [X, Y - c.q[1] * c.h]] } return [[(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2], [q.x0, q.y0], [q.x1, q.y0], [q.x1, q.y1], [q.x0, q.y1]] },
  cutOpen(h) { cPick(h.id); cutId = { pid: h.id, id: h.cut }; openD.cuts = true; if (!cutOn) setCut('sel'); else cRef(); setHud('') },
  cutTap(h) {
    if (!h) return; const p = partC(h.id); if (!p) return; if (h.cut) return this.cutOpen(h); if (h.dot) return CX.tap(h, p); if (p.cyl) return toast('Une pièce ronde ne se découpe pas ici.');
    if (cSel() !== h.id || cutOn === 'sel') { const same = cSel() === h.id; cPick(h.id); cutId = null; cRef(); return same ? 0 : (setHud(cutOn === 'sel' ? 'Touchez une découpe pour la modifier, ou prenez un outil' : 'Dessinez la découpe, ou touchez l’endroit voulu'), mv === '3d' && V3.face(h.id)) }
    if (h.side) return this.side(p); if (CX.tap(h, p)) return; const b = bb(p.p), x = snapC(p, h.xy[0], 0, 12).v, y = snapC(p, h.xy[1], 1, 12).v; if (cutOn === 'scie' || cutOn === 'forme') return toast(cutOn === 'scie' ? 'Tracez le trait de coupe d’un bord à l’autre.' : 'Dessinez le contour à enlever.');
    if (h.xy[0] < b.x0 || h.xy[0] > b.x1 || h.xy[1] < b.y0 || h.xy[1] > b.y1) return; addCut(p, cutOn === 'rond' ? newC('rond', h.s, { x, y, w: 35 }) : cutOn === 'angle' ? newC('angle', h.s, { q: [h.xy[0] > (b.x0 + b.x1) / 2 ? 1 : -1, h.xy[1] > (b.y0 + b.y1) / 2 ? 1 : -1], w: 50, h: 50, f: cutO.f }) : newC('rect', h.s, { x, y, w: 100, h: cutOn === 'oblong' ? 30 : 60, ...(cutOn === 'oblong' ? { rd: 9999 } : {}) }));
  },
  side(p) { const ok = p.p.length === 4 || Asm.dims(p)[2] <= Math.min(...Asm.dims(p).slice(0, 2)) + .01; if (!ok) return toast('Cette pièce a un bord en biais : elle se découpe seulement sur sa face profilée.', 5000); if (mv === '3d' && V3.face(p.id)) return; toast('Cette pièce est vue par la tranche.', 6000, ['La voir à plat', () => { cPick(p.id); mv = 'plat'; drawM() }]) },
  cutDraw(h, a, b, thr, D) {
    const p = h.q.p, B = bb(p.p), S = (v, i) => snapC(p, v, i, thr, D.c0?.id), G = (...L) => L.map(q => q.g).filter(Boolean); if (p.cyl) { setHud('Une pièce ronde ne se découpe pas ici'); return null } const T = (c, g) => ({ c, g, t: Asm.cutText(p, c) });
    const n0 = CX.draw(h, a, b, thr, D, S); if (n0 !== undefined) return n0; if (D.i !== undefined) {                                                      // déplacer ou redimensionner la découpe choisie
      const c = clone(D.c0), q = bb(Asm.cutPoly(p, c)), dx = b[0] - a[0], dy = b[1] - a[1]; if (D.i === 0) { if (c.k === 'angle') return null; const L = [[0, q.x0, q.x1, dx], [1, q.y0, q.y1, dy]].map(([i, u, v, d]) => { let o = null; for (const t of [(u + v) / 2, u, v]) { const s = S(t + d, i); if (s.g && (!o || Math.abs(s.v - t - d) < Math.abs(o.d - d))) o = { d: s.v - t, g: s.g } } return o || { d: S(u + d, i).v - u } }); c.x = r1(c.x + L[0].d); c.y = r1(c.y + L[1].d); return T(c, G(...L)) }
      if (c.k === 'rond') { c.w = Math.max(2, guideOn ? Math.round(Math.hypot(b[0] - c.x, b[1] - c.y) * 2) : r1(Math.hypot(b[0] - c.x, b[1] - c.y) * 2)); return T(c, []) }
      if (c.k === 'angle') { const i = D.i - 1, s = S(b[i], i), e = i ? c.q[1] > 0 ? B.y1 : B.y0 : c.q[0] > 0 ? B.x1 : B.x0; c[i ? 'h' : 'w'] = Math.max(2, r1(Math.abs(s.v - e))); return T(c, G(s)) }
      const X = S(b[0], 0), Y = S(b[1], 1), fx = D.i === 1 || D.i === 4 ? q.x1 : q.x0, fy = D.i < 3 ? q.y1 : q.y0, w = Math.max(2, Math.abs(X.v - fx)), t = Math.max(2, Math.abs(Y.v - fy)), cx = (X.v + fx) / 2, cy = (Y.v + fy) / 2; if (c.k === 'forme') { const k = w / (q.x1 - q.x0), m = t / (q.y1 - q.y0), ox = (q.x0 + q.x1) / 2, oy = (q.y0 + q.y1) / 2; c.p = c.p.map(z => [r1((z[0] + c.x - ox) * k), r1((z[1] + c.y - oy) * m)]) } else { c.w = r1(w); c.h = r1(t) } c.x = r1(cx); c.y = r1(cy); return T(c, G(X, Y));
    }
    if (cutOn === 'forme') { const L = D.tr ||= [a]; if (Math.hypot(b[0] - L.at(-1)[0], b[1] - L.at(-1)[1]) > 3) L.push(b); if (L.length < 4) return null; const q = rdpC(L, Math.max(1, thr * .12)).map(q => q.map(r1)); if (q.length < 3 || Math.abs(area(q)) < 30) return null; return T(newC('forme', h.s, { p: q }), []) }
    const x0 = S(a[0], 0), y0 = S(a[1], 1); if (cutOn === 'scie') { let u = [x0.v, y0.v], X = S(b[0], 0), Y = S(b[1], 1), v = [X.v, Y.v]; const dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]); let t; if (guideOn && dx < dy * .12) { v[0] = u[0]; X = {}; Y = {}; t = `Coupe à ${fr(u[0] - B.x0, 1)} mm du bord gauche` } else if (guideOn && dy < dx * .12) { v[1] = u[1]; X = {}; Y = {}; t = `Coupe à ${fr(u[1] - B.y0, 1)} mm du bas` } else t = `Coupe en biais, ${fr(Math.atan2(dy, dx) * 180 / Math.PI, 1)}°`; if (Math.hypot(v[0] - u[0], v[1] - u[1]) < 10) return null; const l = Math.hypot(v[0] - u[0], v[1] - u[1]), k = 3000 / l, m = [(v[0] - u[0]) * k, (v[1] - u[1]) * k]; return { c: { scie: [u, v] }, line: [[u[0] - m[0], u[1] - m[1]], [u[0] + m[0], u[1] + m[1]]].map(q => [clamp(q[0], B.x0 - 60, B.x1 + 60), clamp(q[1], B.y0 - 60, B.y1 + 60)]).map((q, i, A) => dx && dy && m[0] && m[1] ? edgeL(u, m, B, i) : q), g: G(x0, y0, X, Y), t } }
    if (cutOn === 'rond') { const r = Math.hypot(b[0] - x0.v, b[1] - y0.v) * 2; return T(newC('rond', h.s, { x: x0.v, y: y0.v, w: Math.max(2, Math.round(guideOn ? Math.round(r / 5) * 5 || 5 : r)) }), G(x0, y0)) }
    const far = (i, o) => { const s = S(b[i], i), z = i ? B.y0 : B.x0; return Math.abs(s.v - o) < Math.max(4, thr * .6) ? { v: r1(z + Math.round((b[i] - z) / (guideOn ? 5 : 1)) * (guideOn ? 5 : 1)) } : s };      // les deux bords ne s'accrochent pas au même repère
    const X = cutOn === 'angle' ? S(b[0], 0) : far(0, x0.v), Y = cutOn === 'angle' ? S(b[1], 1) : far(1, y0.v); if (cutOn === 'angle') { const q = [a[0] > (B.x0 + B.x1) / 2 ? 1 : -1, a[1] > (B.y0 + B.y1) / 2 ? 1 : -1], w = Math.max(2, r1(Math.abs(X.v - (q[0] > 0 ? B.x1 : B.x0)))); let t = Math.max(2, r1(Math.abs(Y.v - (q[1] > 0 ? B.y1 : B.y0)))); if (guideOn && Math.abs(w - t) < thr * 1.5) t = w; return T(newC('angle', h.s, { q, w, h: t, f: cutO.f }), G(X, Y)) }
    return T(newC('rect', h.s, { x: r1((x0.v + X.v) / 2), y: r1((y0.v + Y.v) / 2), w: Math.max(2, r1(Math.abs(X.v - x0.v))), h: Math.max(2, r1(Math.abs(Y.v - y0.v))), ...(cutOn === 'oblong' ? { rd: 9999 } : {}) }), G(x0, y0, X, Y));
  },
  cutDone(h, c, old) {
    const p = partC(h.id); if (!p) return; let r; if (c.scie) { edit(() => { cPick(p.id); r = cPut(p, p.cuts || [], c.scie) }); if (r?.n) return toast(`Panneau coupé en ${r.n} pièces. Le trait de scie n’est pas retiré des cotes.`); return r ? sayC(r) : toast('Le trait ne traverse pas le panneau.') }
    if (!old) return addCut(p, c); const L = p.cuts.map(q => q.id === c.id ? c : q), rest = { ...p, cuts: L.filter(q => q !== c) }, v = volC({ ...p, cuts: L }); if (v < 1 || Math.abs(v - volC(rest)) < 1) { cRef(); return toast(v < 1 ? 'Il ne resterait rien du panneau.' : 'La découpe est sortie du panneau : elle reprend sa place.') }
    edit(() => { cPick(p.id); cutId = { pid: p.id, id: c.id }; r = cPut(p, L) }); sayC(r);
  }
};
const CUTH = { sel: 'Touchez une découpe pour la modifier', angle: 'Touchez un angle, ou tirez son point vers l’intérieur', arc: 'Touchez un bord, ou tirez son point pour le creuser', courbe: 'Tracez la courbe d’un bord à l’autre', rain: 'Tracez la rainure, ou touchez pour la faire d’un bord à l’autre' };
function setCut(k) {
  const f = F0(); if (!f) return; if (k && !cutOn && isA(f)) f.parts.forEach(p => Asm.orient(p)); const was = !!cutOn; cutOn = k; Pile.clear(); if (!k) cutId = null; else { mateA = null; stretchOn = false; multiA = false; traceOn = false; V3.ex = 0; if (isA(f) && selA.length > 1) selA = [] }
  if (was !== !!k) drawM(); else cRef(); setHud(!k || cutId ? '' : cSel() ? CUTH[k] || 'Dessinez la découpe sur la pièce choisie' : 'Touchez d’abord la pièce à découper'); if (k && !was && mv === '3d' && cSel()) setTimeout(() => cutOn && mv === '3d' && V3.face(cSel(), k === 'angle' || k === 'arc'), 80); if (!k && was) V3.back();
}
// ---------- panneau de réglages ----------
const isFx = c => c.k === 'angle' || c.k === 'coin' || c.k === 'arc' || !!c.op;      // découpes attachées au bord : elles ne se déplacent pas
function cutPanel(p) {
  if (!p || p.cyl) return ''; const C = p.cuts || [], c = cutId?.pid === p.id && theCut(); let h = '';
  if (C.length) { const b = bb(p.p), S = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 90; h += `<div class="flat">${Asm.dwgPart(p, S, c?.id).svg(3).replace(/ width="[^"]*mm" height="[^"]*mm"/, '')}</div><p class="hint">Panneau à plat, vu de la face A. Les cotes partent du bord gauche et du bas de ce dessin.</p><div class="plist">${C.map((q, i) => `<button data-ct="${esc(q.id)}" class="${c === q ? 'on' : ''}"><b>${i + 1}. ${esc(Asm.cutName(q))}</b><span>${esc(Asm.cutText(p, q).split(', ').slice(1).join(', ') || '')}</span></button>`).join('')}</div>` }
  if (c) { const n = Asm.near(p, c), Q = (k, t, v, o) => F('a.c.' + k, t, v, o), X = CX.fields(p, c, n, Q), fx = isFx(c); if (!X.add) h += `<div class="g2" style="margin-top:8px">${X.g}</div>${X.h ? `<p class="hint">${X.h}</p>` : ''}<div class="row">${X.b}${fx ? '' : '<button class="b" data-ax="cmx">Centrer en largeur</button><button class="b" data-ax="cmy">Centrer en hauteur</button><button class="b" data-ax="cdup">Dupliquer</button><button class="b" data-ax="csym">Copier en symétrie</button>'}<button class="b dan" data-ax="cdel">Supprimer la découpe</button></div>`; else h += `<div class="g2" style="margin-top:8px">${c.k === 'rond' ? Q('w', 'Diamètre', c.w) + '<span></span>' + Q('cx', 'Centre au bord gauche', r1(c.x - n.b.x0)) + Q('cy', 'Centre au bas', r1(c.y - n.b.y0)) : c.k === 'angle' ? Q('w', 'Largeur', c.w) + Q('h', 'Hauteur', c.h) + Sx('a.c.f', 'Forme', c.f || 0, [[0, 'Coupé droit'], [1, 'Arrondi'], [2, 'Creusé']]) : Q('w', 'Largeur', r1(n.q.x1 - n.q.x0)) + Q('h', 'Hauteur', r1(n.q.y1 - n.q.y0)) + Q('l', 'Au bord gauche', n.l) + Q('r', 'Au bord droit', n.r) + Q('u', 'Au bas', n.u) + Q('t', 'Au haut', n.t) + (c.k === 'rect' ? Q('rd', 'Rayon des coins', r1(Math.min(c.rd || 0, c.w / 2, c.h / 2))) : '')}${Q('d', 'Profondeur', c.d > 0 ? c.d : '', { ph: 'traversante' })}${c.d > 0 ? Sx('a.c.s', 'Creusé dans', c.s < 0 ? -1 : 1, [[1, 'Face A'], [-1, 'Face B']]) : ''}${X.g}</div><div class="row">${c.k === 'forme' ? '<button class="b" data-cx="pts">Modifier par points</button>' : ''}${c.k === 'angle' ? '' : '<button class="b" data-ax="cmx">Centrer en largeur</button><button class="b" data-ax="cmy">Centrer en hauteur</button><button class="b" data-ax="cdup">Dupliquer</button><button class="b" data-ax="csym">Copier en symétrie</button>'}<button class="b dan" data-ax="cdel">Supprimer la découpe</button></div>` }
  return D('cuts', `Découpes${C.length ? ` (${C.length})` : ''}`, h + `<div class="row"><button class="b${cutOn ? '' : ' pri'}" data-ax="cut">${ic('decoupe')}${cutOn ? 'Terminer les découpes' : 'Découper cette pièce'}</button>${cutOn === 'angle' ? '' : `<button class="b" data-cx="coin">${ic('ct_angle')}Arrondir un angle</button>`}${mv === 'plat' ? '' : '<button class="b" data-ax="plat">La voir à plat</button>'}</div>`);
}
// change une découpe : fn reçoit une copie et le voisinage
function chgCut(fn) { const c = theCut(), p = cutPart(); if (!c) return; const n = Asm.near(p, c), k = clone(c); fn(k, n, p); const L = p.cuts.map(q => q === c ? k : q), v = volC({ ...p, cuts: L }); if (v < 1) { cRef(); return toast('Il ne resterait rien du panneau.') } let r; edit(() => r = cPut(p, L)); sayC(r) }
function fieldC(k, val) {
  if (!theCut()) return; const v = num(val, NaN); if (!isFinite(v) && k !== 'd') return cRef();
  chgCut((c, n, p) => {
    if (CX.field(k, v, c, n, p)) return; if (k === 'd') c.d = v > 0 && v < p.t ? r1(v) : 0; else if (k === 's' || k === 'f') c[k] = v; else if (k === 'rd') c.rd = Math.max(0, r1(v)); else if (k === 'cx') c.x = r1(n.b.x0 + v); else if (k === 'cy') c.y = r1(n.b.y0 + v); else if (k === 'l') c.x = r1(c.x + v - n.l); else if (k === 'r') c.x = r1(c.x - v + n.r); else if (k === 'u') c.y = r1(c.y + v - n.u); else if (k === 't') c.y = r1(c.y - v + n.t);
    else if (v > 0) { if (c.k === 'forme') { const i = k === 'h' ? 1 : 0, m = v / (i ? n.q.y1 - n.q.y0 : n.q.x1 - n.q.x0), o = (i ? n.q.y0 + n.q.y1 : n.q.x0 + n.q.x1) / 2, a = i ? 'y' : 'x', e = c[a]; c.p = c.p.map(q => q.map((t, j) => j === i ? r1((t + e - o) * m) : t)); c[a] = r1(o) } else c[k] = Math.min(9000, r1(v)) }
  });
}
// boutons ; vrai si le bouton est traité
function clickC(d) {
  const f = F0(); if (d.pile !== undefined) { Pile.click(d.pile); return true } if (d.cx) { CX.click(d.cx); return true } if (d.cs) { if (d.cs !== 'sel') cutId = null; setCut(d.cs); return true } if (d.ct) { const id = cSel(); if (id) EDC.cutOpen({ id, cut: d.ct }); return true } const c = theCut(), p = cutPart();
  switch (d.ax) {
    case 'cut': openD.cuts = true; setCut(cutOn ? '' : 'rect'); return true; case 'cutf': cutO.f = (cutO.f + 1) % 3; barA(f); return true; case 'plat': mv = 'plat'; drawM(); return true; case 'face': cSel() ? V3.face(cSel(), 1) : toast('Touchez d’abord une pièce.'); return true;
    case 'pprev': case 'pnext': { const L = partsC(f).filter(p => !p.deco), i = L.findIndex(p => p.id === cSel()); if (L.length) { cPick(L[(i + (d.ax === 'pnext' ? 1 : -1) + L.length) % L.length].id); drawM() } return true }
    case 'cdel': if (c) edit(() => { cPut(p, p.cuts.filter(q => q !== c)); cutId = null }); return true; case 'cmx': chgCut((c, n) => c.x = r1(c.x + (n.r - n.l) / 2)); return true; case 'cmy': chgCut((c, n) => c.y = r1(c.y + (n.t - n.u) / 2)); return true;
    case 'cdup': if (c) { const n = Asm.near(p, c), w = n.q.x1 - n.q.x0 + 20; addCut(p, { ...clone(c), id: uid(), x: r1(c.x + (n.r > w ? w : -w)) }) } return true; case 'csym': if (c) { const n = Asm.near(p, c), m = Asm.mirC(n.b, c, Math.abs(n.l - n.r) >= Math.abs(n.u - n.t) ? 0 : 1); m.id = uid(); delete m.sy; addCut(p, m) } return true;
  } return false;
}
