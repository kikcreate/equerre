// Meubles entiers dans la pièce : ils se collent aux murs et aux autres meubles, sans rentrer dedans
const Pose = (() => {
  const E = .5, rot = (x, y, r) => rotP(x, y, r, [0, 0]), SEAT = /^(assise|siege)$/;
  const cat = it => it.f ? '' : OBJ[it.o]?.cat || '', isT = (it, P) => { if (!it.f) return /table|bureau/i.test(cat(it) + ' ' + (OBJ[it.o]?.n || '') + ' ' + it.o); const f = P.furn.find(f => f.id === it.f); return !!f && f.kind !== 'caisson' };
  const loose = it => { const p = it.f ? '' : OBJ[it.o]?.pos; return isSoft(it) || ['sur', 'plaf', 'tapis'].includes(p) || !!it.on };
  // volumes d'un élément : un pavé, ou une boîte par pièce pour une table et un assemblage, dont on peut occuper le vide
  function vols(it, P) {
    const s = itSize(it, P), e = it.e || 0, f = it.f && P.furn.find(f => f.id === it.f), one = [{ x: 0, y: 0, w: s[0] / 2, d: s[1] / 2, a: e, b: e + s[2] }]; if (!f || f.kind === 'caisson') return one;
    const L = Bcache(f).parts.filter(p => !p.deco).map(p => { const b = bb(p.poly); return { x: (b.x0 + b.x1) / 2 - f.W / 2, y: (p.z0 + p.z1) / 2 - s[1] / 2, w: (b.x1 - b.x0) / 2, d: (p.z1 - p.z0) / 2, a: e + b.y0, b: e + b.y1 } }); return L.length && L.length < 80 ? L : one;
  }
  const place = (V, x, y, r) => V.map(v => { const c = rot(v.x, v.y, r); return { ...v, X: x + c[0], Y: y + c[1], r } });
  // recouvrement de deux rectangles tournés le long de chaque axe : { n: axe, k: recouvrement, s: côté où se trouvait a }
  function sat(a, b, p) {
    if (Math.min(a.b, b.b) - Math.max(a.a, b.a) < E) return null; const ax = r => { const t = r * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [[c, s], [-s, c]] }, A = ax(a.r), B = ax(b.r), R = (Z, q, n) => Math.abs(Z[0][0] * n[0] + Z[0][1] * n[1]) * q.w + Math.abs(Z[1][0] * n[0] + Z[1][1] * n[1]) * q.d; let o = null;
    for (const n of [...B, ...A]) { const h = R(A, a, n) + R(B, b, n), d = (a.X - b.X) * n[0] + (a.Y - b.Y) * n[1]; if (h - Math.abs(d) < E) return null; const q = (a.X + p[0] - b.X) * n[0] + (a.Y + p[1] - b.Y) * n[1], sep = Math.abs(q) - h > -E - .1, s = sep ? Math.sign(q) : 0; if (s) { const k = h - s * d; if (!o || k < o.k) o = { n: [n[0] * s, n[1] * s], k } } else o ||= null } return o || { in: 1 };
  }
  function obst(it, P) {
    const V = [], z0 = it.e || 0, h = itSize(it, P)[2]; for (const o of Ph.its(P.room)) { if (o.id === it.id || loose(o)) continue; if (SEAT.test(cat(it)) && isT(o, P) || SEAT.test(cat(o)) && isT(it, P)) continue; const s = itSize(o, P); if (!s || (o.e || 0) >= z0 + h || (o.e || 0) + s[2] <= z0) continue; V.push({ o, n: s[3], L: place(vols(o, P), o.x, o.y, o.r || 0) }) }
    for (const w of walls(P.room)) { const m = [w.a[0] + w.u[0] * w.l / 2 - w.n[0] * 1500, w.a[1] + w.u[1] * w.l / 2 - w.n[1] * 1500]; V.push({ n: 'le mur', w: 1, L: [{ X: m[0], Y: m[1], w: w.l / 2, d: 1500, r: Math.atan2(w.u[1], w.u[0]) * 180 / Math.PI, a: -1e4, b: 1e5 }] }) } return V;
  }
  // se colle au voisin tout proche, puis aligne les bords
  function stick(it, P, V, t) {
    const r = it.r || 0, s = itSize(it, P), u = [rot(1, 0, r), rot(0, 1, r)], H = [s[0] / 2, s[1] / 2], C = V.filter(q => q.o).map(q => { const c = corners(q.o, P).map(p => u.map(n => (p[0] - it.x) * n[0] + (p[1] - it.y) * n[1])); return { q, a: [0, 1].map(k => Math.min(...c.map(p => p[k]))), b: [0, 1].map(k => Math.max(...c.map(p => p[k]))), dr: Math.abs(((q.o.r || 0) - r) % 90) < .5 || Math.abs(Math.abs(((q.o.r || 0) - r) % 90) - 90) < .5 } }).filter(q => q.dr); let b = null;
    for (const q of C) for (const k of [0, 1]) { const j = 1 - k; if (q.a[j] > H[j] + t || q.b[j] < -H[j] - t) continue; for (const d of [q.a[k] - H[k], q.b[k] + H[k]]) if (Math.abs(d) < t && (!b || Math.abs(d) < Math.abs(b.d))) b = { q, k, d } }
    if (!b) return null; const j = 1 - b.k; let e = 0, m = t; for (const d of [b.q.a[j] + H[j], b.q.b[j] - H[j]]) if (Math.abs(d) < m) { m = Math.abs(d); e = d } it.x += u[b.k][0] * b.d + u[j][0] * e; it.y += u[b.k][1] * b.d + u[j][1] * e; return b.q.q.n;
  }
  // it est à la place voulue ; g.p : dernière place libre. Renvoie un texte pour l'utilisateur.
  function glide(it, P, vk, g) {
    const x0 = it.x, y0 = it.y; Plan.snap(it, vk); if (!Plan.snapOn && Rg.v.ct === 'libre' || loose(it)) return ''; const V = g.V ||= obst(it, P), W = g.W ||= vols(it, P), wall = Math.hypot(it.x - x0, it.y - y0) > 8; let t = ''; const near = Plan.snapOn && !wall && stick(it, P, V, 14 / vk); if (near) t = `Collé contre « ${near} »`; if (Rg.v.ct === 'libre') return t;
    const max = Rg.mag ? Rg.mag / vk : 1e9, hits = () => { const M = place(W, it.x, it.y, it.r || 0), p = [g.p[0] - it.x, g.p[1] - it.y]; let o = null, inn = 0; for (const q of V) for (const b of q.L) for (const a of M) { const h = sat(a, b, p); if (!h) continue; if (h.in) { inn = 1; continue } if (!o || h.k > o.h.k) o = { h, q } } return { o, inn } }, keep = [it.x, it.y]; let R;
    for (let i = 0; i < 8; i++) { R = hits(); if (!R.o) break; const { h, q } = R.o; if (h.k > max) { [it.x, it.y] = keep; g.th = q.n; return `Traverse ${q.w ? q.n : `« ${q.n} »`}` } it.x += h.n[0] * h.k; it.y += h.n[1] * h.k; t = Rg.mag ? `Collé contre ${q.w ? q.n : `« ${q.n} »`}` : `Arrêté contre ${q.w ? q.n : `« ${q.n} »`}` }
    if (R.o) { if (Rg.mag) [it.x, it.y] = keep; else [it.x, it.y] = g.p; return t } it.x = r1(it.x); it.y = r1(it.y); if (!R.inn) g.p = [it.x, it.y]; return t;
  }
  // meubles qui se rentrent dedans, pour les contrôles
  const over = (P, it) => { if (loose(it)) return []; const M = place(vols(it, P), it.x, it.y, it.r || 0); return obst(it, P).filter(q => q.L.some(b => M.some(a => sat({ ...a, w: a.w - 1, d: a.d - 1 }, b, [0, 0])))).map(q => q.n) };
  return { glide, over };
})();
