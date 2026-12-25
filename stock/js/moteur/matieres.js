// Extrait de catalog.js d'Équerre par maj-moteur.sh : matières ajoutées au catalogue
const MOTEUR = 11;
Object.assign(MATS, {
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
  function strips(l, W, H, D, B) {
    const o = [], f = B?.f, add = (x, y, z, L, ax, n) => { if (L > 60) o.push({ x, y, z, L, ax, n }) }, has = k => l.p.includes(k), bas = f && f.kind !== 'libre' && f.base && f.base !== 'sol' ? +f.bh || 0 : 0; if (has('sous')) bas > 30 ? add(W / 2, bas - 8, D - 8, W - 20, 0, [0, -.8, .6]) : add(W / 2, -4, D * .75, W - 40, 0, [0, -1, 0]);
    if (has('dessus')) add(W / 2, H + 4, Math.min(60, D / 3), W - 40, 0, [0, 1, 0]);
    if (has('halo')) { const z = Math.min(20, D / 4); add(W / 2, H + 3, z, W - 40, 0, [0, .75, -.66]); if (!bas || H < 900) add(W / 2, bas ? bas - 4 : -3, z, W - 40, 0, [0, -.75, -.66]); for (const s of [0, 1]) add(s ? W + 3 : -3, (H + bas) / 2, z, H - bas - 40, 1, [s ? .75 : -.75, 0, -.66]) }
    if (f?.kind === 'caisson' && (has('niches') || has('montants'))) {
      let C = B.cells.filter(c => c.leaf && !['tiroirs', 'app', 'libre'].includes(c.node.c)); const op = C.filter(c => !c.cov && !c.node.f); if (op.length) C = op; const sl = slopes(f); for (const c of C) {
        const y1 = Math.min(c.y1, ceilY(sl, c.x0), ceilY(sl, c.x1)), w = c.x1 - c.x0, h = y1 - c.y0; if (h < 80) continue; const n = c.node.c === 'etageres' ? c.node.n || 0 : 0, k = (h - n * f.th) / (n + 1), z = f.D - 45; if (has('niches') && k > 60) for (let i = 0; i <= n; i++) add((c.x0 + c.x1) / 2, c.y0 + (i + 1) * k + i * f.th - 4, z, w - 16, 0, [0, -.8, -.6]);
        if (has('montants')) for (const s of [0, 1]) add(s ? c.x1 - 4 : c.x0 + 4, c.y0 + h / 2, z, h - 16, 1, [s ? -.8 : .8, 0, -.6]);
      }
    } else if (has('montants')) for (const s of [0, 1]) add(s ? W + 3 : -3, H / 2, D - 20, H - 40, 1, [s ? .8 : -.8, 0, .6]);
    return o;
  }
  const hw = Bs => { let m = 0, n = 0; for (const { f, B, q } of Bs) if (f.led?.p?.length) { const l = strips(f.led, f.W, f.H, f.D, B).reduce((a, s) => a + s.L, 0); if (l > 0) { m += l * q; n += q } } return m ? [['Ruban LED', m / 1000, 'm'], ['Alimentation et interrupteur LED', n, 'jeu']] : [] };
  const h0 = Jt.hw; Jt.hw = Bs => [...h0(Bs), ...hw(Bs)];
})();
