// Extrait de catalog.js d'Équerre par maj-moteur.sh : matières ajoutées au catalogue
const MOTEUR = 23;
Object.assign(MATS, {
  peupl: { n: 'Contreplaqué peuplier', c: '#ead9b8', g: 1 },
  cachem: { n: 'Mélaminé cachemire', c: '#d8cbbb', g: 0 }, chgris: { n: 'Chêne gris plaqué', c: '#a99a86', g: 1 }, frene: { n: 'Frêne plaqué', c: '#e0cba6', g: 1 }, merisier: { n: 'Merisier plaqué', c: '#b06f45', g: 1 }, teck: { n: 'Teck', c: '#a8733f', g: 1 },
  mdfbc: { n: 'MDF laqué blanc', c: '#fafaf8', g: 0 }, mdfgr: { n: 'MDF laqué gris', c: '#8b9296', g: 0 }, mdfno: { n: 'MDF laqué noir', c: '#1f2022', g: 0 }, mdfro: { n: 'MDF laqué rose poudré', c: '#d9b0a6', g: 0 }, mdfmo: { n: 'MDF laqué moutarde', c: '#cf9d38', g: 0 }, mdfsa: { n: 'MDF laqué vert sapin', c: '#2f5144', g: 0 }, beton: { n: 'Stratifié béton', c: '#a3a19c', g: 0 }, marbre: { n: 'Stratifié marbre blanc', c: '#e9e7e3', g: 0 }
});
// surface d'un contour, de plan.js : les découpes de panneaux s'en servent
const area = p => p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1] }, 0) / 2;
// laqué de couleur libre, de motifs.js
Object.setPrototypeOf(MATS, new Proxy({}, { get: (_, k) => typeof k === 'string' && /^#[0-9a-f]{6}$/i.test(k) ? { n: 'Laqué ' + k.toUpperCase(), c: k, g: 0 } : undefined }));
// meubles présents seulement dans le calque « Avant », de phases.js
const Ph = (() => {
  const oldQ = (r, q) => !!(r.ph?.av && q.ph?.length === 1 && q.ph[0] === r.ph.av), old = (P, f) => { const L = P.room.it.filter(q => q.f === f.id); return !!L.length && L.every(q => oldQ(P.room, q)) };
  return { old };
})();
// rubans LED des meubles, de decor.js
(() => {
  const CAB = { led: ['Câble LED, 2 fils', 'Câble pour LED, 2 fils', 5, 10], rgb: ['Câble LED couleur, 4 fils', 'Câble pour LED couleur, 4 fils', 6, 12], sec: ['Câble secteur, 3 fils', 'Câble secteur 3 × 1,5 mm²', 9, 16], ali: ['Cordon de l’appareil', '', 7, 60], res: ['Câble réseau ou HDMI', 'Câble réseau ou HDMI', 7, 40], aut: ['Autre câble', 'Câble', 6, 16] };
  function strips(l, W, H, D, B) {
    const o = [], f = B?.f, add = (x, y, z, L, ax, n) => { if (L > 60) o.push({ x, y, z, L, ax, n, pf: l.pf }) }, has = k => l.p.includes(k), bas = f && f.kind !== 'libre' && f.base && f.base !== 'sol' ? +f.bh || 0 : 0; if (has('sous')) bas > 30 ? add(W / 2, bas - 8, D - 8, W - 20, 0, [0, -.8, .6]) : add(W / 2, -4, D * .75, W - 40, 0, [0, -1, 0]);
    if (has('dessus')) add(W / 2, H + 4, Math.min(60, D / 3), W - 40, 0, [0, 1, 0]);
    if (has('halo')) { const z = Math.min(20, D / 4); add(W / 2, H + 3, z, W - 40, 0, [0, .75, -.66]); if (!bas || H < 900) add(W / 2, bas ? bas - 4 : -3, z, W - 40, 0, [0, -.75, -.66]); for (const s of [0, 1]) add(s ? W + 3 : -3, (H + bas) / 2, z, H - bas - 40, 1, [s ? .75 : -.75, 0, -.66]) }
    const sp = (x0, x1, y, z) => { const n = Math.max(1, Math.round((x1 - x0) / 600)); for (let i = 0; i < n; i++) o.push({ x: x0 + (x1 - x0) * (i + .5) / n, y, z, L: 0, ax: 0, n: [0, -1, 0], sp: 1 }) }; if (has('sps')) sp(20, W - 20, bas > 30 ? bas - 3 : -3, D * .6);
    if (f?.kind === 'caisson' && (has('niches') || has('montants') || has('spn'))) {
      let C = B.cells.filter(c => c.leaf && !['tiroirs', 'app', 'libre'].includes(c.node.c)); const op = C.filter(c => !c.cov && !c.node.f); if (op.length) C = op; const sl = slopes(f); for (const c of C) {
        const y1 = Math.min(c.y1, ceilY(sl, c.x0), ceilY(sl, c.x1)), w = c.x1 - c.x0, h = y1 - c.y0; if (h < 80) continue; if (has('spn')) sp(c.x0, c.x1, y1 - 3, f.D * .55); const n = c.node.c === 'etageres' ? c.node.n || 0 : 0, k = (h - n * f.th) / (n + 1), z = f.D - 45; if (has('niches') && k > 60) for (let i = 0; i <= n; i++) add((c.x0 + c.x1) / 2, c.y0 + (i + 1) * k + i * f.th - 4, z, w - 16, 0, [0, -.8, -.6]);
        if (has('montants')) for (const s of [0, 1]) add(s ? c.x1 - 4 : c.x0 + 4, c.y0 + h / 2, z, h - 16, 1, [s ? -.8 : .8, 0, -.6]);
      }
    } else if (has('montants')) for (const s of [0, 1]) add(s ? W + 3 : -3, H / 2, D - 20, H - 40, 1, [s ? .8 : -.8, 0, .6]);
    return o;
  }
  function lamps(f, B) {
    const o = []; if (!f.eli?.length) return o; const Z = zones(f, B); for (const q of f.eli) {
      const r = Z.find(z => z.id === q.p)?.r; if (!r) continue; const b = bb(r.p), lo = [b.x0, b.y0, -r.t / 2], hi = [b.x1, b.y1, r.t / 2], M = Asm.mat(r.r), S = lo.map((v, i) => hi[i] - v), i = q.s >> 1, sg = q.s % 2 ? 1 : -1, w = [0, 1, 2].filter(j => j !== i), a = (S[w[0]] >= S[w[1]] ? 0 : 1) ^ (q.v ? 1 : 0), u = w[a], v = w[1 - a], col = j => M.map(r => r[j]), V = col(v), up = V[2] * 1.01 + V[1] + V[0] * .1 > 0 ? 1 : -1, m = Math.min(+q.m >= 0 ? +q.m : 20, S[u] / 2 - 5), L = S[u] - 2 * m;
      const at = t => { const p = [0, 0, 0]; p[i] = sg > 0 ? hi[i] : lo[i]; p[u] = lo[u] + m + L * t; p[v] = q.d >= 0 && q.d !== null ? clamp(up > 0 ? hi[v] - q.d : lo[v] + +q.d, lo[v], hi[v]) : (lo[v] + hi[v]) / 2; return p }, W = t => Asm.add(r.c, Asm.ap(M, at(t))), e = { id: q.id, u: col(u), n: col(i).map(x => x * sg), v: V.map(x => x * up), t: q.t || 'c', i: q.i || 2, pf: q.k !== 's' && PROF[q.pf] ? q.pf : undefined, fl: q.o }; if (e.pf === 'ang') { const x = e.n; e.nb = x; e.n = x.map((c, j) => (c + (q.o ? 1 : -1) * e.v[j]) / Math.SQRT2) }
      if (q.k === 's') { const n = q.n > 0 ? +q.n : Math.max(1, Math.round(L / 600)); for (let j = 0; j < n; j++) o.push({ ...e, sp: 1, L: 0, P: W((j + .5) / n) }) } else if (L > 20) o.push({ ...e, L, P: W(.5), lo: { i, sg, u, L, p: at(.5), t: r.t } });
    } return o;
  }
  function jack(f, B, j, Z, A) {
    if (j.k === 'l') { const S = A.filter(s => s.id === j.i); if (!S.length) return null; const s = S[S[0].sp ? Math.min(j.e || 0, S.length - 1) : 0], n = s.nb || s.n; return Asm.add(s.P, s.u.map((v, i) => v * (s.sp ? 0 : (j.e ? 1 : -1) * s.L / 2) + n[i] * 3)) }
    if (j.k === 'r') { const r = Z.find(z => z.id === j.p)?.r, c = r?.cuts?.find(c => c.id === j.i), q = c && Asm.twins(r, c.fl ? Asm.bake(r, c) : c)[j.t || 0]; if (!q) return null; const t = (q.a || 0) * Math.PI / 180, l = q.w / 2 * (j.e ? 1 : -1), z = q.d > 0 && q.d < r.t ? (q.s < 0 ? -1 : 1) * (r.t / 2 - Math.max(q.d - 3, q.d / 2)) : 0; return Asm.add(r.c, Asm.ap(Asm.mat(r.r), [q.x + Math.cos(t) * l, q.y + Math.sin(t) * l, z])) }
    if (j.k === 'o') { const it = f.ob?.find(q => q.id === j.i), o = it && typeof OBJ !== 'undefined' && OBJ[it.o]; if (!o) return null; const d = (it.d || o[2]) / 2 + 2, h = it.h || o[3], t = (it.r || 0) * Math.PI / 180; return [it.x + Math.sin(t) * d, (it.e || 0) + Math.min(90, h * .25), it.y - Math.cos(t) * d] }
    if (j.k === 'e') { const c = B.cells?.find(c => c.leaf && c.k === j.i && c.node.c === 'app'); return c ? [(c.x0 + c.x1) / 2, c.y0 + 60, Math.max(25, f.D - 580)] : null }
    if (j.k === 'x' && typeof Fil !== 'undefined') return Fil.ext.flatMap(g => g(f, B) || []).find(q => q.i === j.i)?.P || null; return null;
  }
  function wires(f, B) {
    if (!f.fil?.l?.length) return []; const Z = zones(f, B), A = lamps(f, B), at = (q, n = 0) => {
      if (q.j?.k === 'w') { const w = n < 6 && f.fil.l.find(w => w.id === q.j.i); if (w) return at(w.pts[0], n + 1) } else if (q.j) { const p = jack(f, B, q.j, Z, A); if (p) return p }
      const r = Z.find(z => z.id === q.p)?.r; if (!r || !q.u) return q.a; const b = bb(r.p), lo = [b.x0, b.y0, -r.t / 2], hi = [b.x1, b.y1, r.t / 2]; return Asm.add(r.c, Asm.ap(Asm.mat(r.r), q.u.map((v, i) => lo[i] + (hi[i] - lo[i]) * v))) };
    return f.fil.l.map(w => { const P = w.pts.map(q => at(q)), S = P.slice(1).map((p, i) => { const q = w.pts[i + 1], d = Math.hypot(...p.map((v, j) => v - P[i][j])); return { l: q.l, d, L: q.l ? q.L > d ? q.L : d * (1 + (w.sl ?? 8) / 100) : d } }); return { id: w.id, b: w.b, w, P, S, L: S.reduce((s, q) => s + q.L, 0) } });
  }
  function zones(f, B) { if (f.kind === 'libre') return f.parts.map(r => ({ id: r.id, r })); const N = {}; return B.parts.filter(p => !p.deco && p.k).map(p => { const id = p.k + '#' + (N[p.k] = (N[p.k] ?? -1) + 1); return { id, r: p.ref || Asm.fromB(p, id) } }) }
  const hw = Bs => { let m = 0, n = 0, s = 0, at = 0; const F_ = {}, W_ = {}, X_ = {}; for (const { f, B, q } of Bs) { const A = [...(f.led?.p?.length ? strips(f.led, f.W, f.H, f.D, B) : []), ...lamps(f, B)], l = A.reduce((a, s) => a + s.L, 0), k = A.filter(s => s.sp).length; if (l > 0 || k) { m += l * q; s += k * q; n += q } for (const s of A) if (s.pf && s.L && !s.sp) { const x = F_[s.pf] ||= [0, 0, 0]; x[0] += s.L * q; x[1] += q; x[2] += Math.max(2, Math.ceil(s.L / 500) + 1) * q } for (const { w: c, L, S } of wires(f, B)) { const k = (CAB[c.ty] || CAB.led)[1]; if (k) W_[k] = (W_[k] || 0) + L * q; if (c.v !== 2) continue; at += (c.pts.slice(1, -1).filter(p => !p.j && p.p).length + S.reduce((a, s) => a + (s.l ? 0 : Math.floor(s.d / 300)), 0)) * q; for (const p of [c.pts[0], c.pts.at(-1)]) { const k = !p.j && { mul: 'Multiprise', int: 'Interrupteur sur câble' }[p.bx]; if (k) X_[k] = (X_[k] || 0) + q } } } return [...(m ? [['Ruban LED', m / 1000, 'm']] : []), ...Object.entries(F_).flatMap(([k, v]) => [[profN(k), v[0] / 1000, 'm'], ['Embouts pour profilé LED', v[1] * 2, 'pce'], ...(k === 'app' || k === 'ang' ? [['Clips de fixation pour profilé LED', v[2], 'pce']] : [])]), ...(s ? [['Spots LED à encastrer', s, 'pce']] : []), ...(n ? [['Alimentation et interrupteur LED', n, 'jeu']] : []), ...Object.entries(W_).filter(([, w]) => w > 0).map(([k, w]) => [k, w / 1000, 'm']), ...(at ? [['Attaches de câble adhésives', at, 'pce']] : []), ...Object.entries(X_).map(([k, v]) => [k, v, 'pce'])] };
  const h0 = Jt.hw; Jt.hw = Bs => [...h0(Bs), ...hw(Bs)];
})();
