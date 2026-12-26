// Ce qui pend sous son poids : câbles, cordes, chaînes. Millimètres, y vers le haut, points [x, y, z].
const Pend = (() => {
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = P => Pes.len(P), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const curve = (A, B, L, n = 24) => Pes.cable(A, B, L, n);                       // la chaînette vient de pesanteur.js
  // panneaux prêts pour le calcul : repère propre et boîte. Une découpe traversante laisse passer.
  const boards = L => L.filter(r => r && !r.cyl && r.p?.length > 2).map(r => { const b = bb(r.p), M = Asm.mat(r.r); return { r, M, lo: [b.x0, b.y0, -r.t / 2], hi: [b.x1, b.y1, r.t / 2], R: Math.hypot(b.x1 - b.x0, b.y1 - b.y0, r.t) / 2, m: Asm.add(r.c, Asm.ap(M, [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 0])), sq: r.p.length === 4 && Math.abs(Math.abs(area(r.p)) - (b.x1 - b.x0) * (b.y1 - b.y0)) < 1 } });
  const loc = (b, w) => { const d = Asm.sub(w, b.r.c), M = b.M; return [0, 1, 2].map(j => M[0][j] * d[0] + M[1][j] * d[1] + M[2][j] * d[2]) }, out = (b, q) => Asm.add(b.r.c, Asm.ap(b.M, q));
  // endroit où le trajet droit de A à B traverse la matière d'un panneau, dans le plan de sa face ; null s'il ne le traverse pas
  function cross(b, A, B) {
    const p = loc(b, A), q = loc(b, B), h = b.hi[2]; if (p[2] > h && q[2] > h || p[2] < -h && q[2] < -h) return null; let t0 = 0, t1 = 1; for (let i = 0; i < 3; i++) { const d = q[i] - p[i]; if (Math.abs(d) < 1e-9) { if (p[i] < b.lo[i] || p[i] > b.hi[i]) return null; continue } const a = (b.lo[i] - p[i]) / d, c = (b.hi[i] - p[i]) / d; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)) } if (t1 - t0 < 1e-6) return null;
    const n = 12; let s = 0, k = 0; for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * (i + .5) / n; if (Asm.solidAt(b.r, mix(A, B, t))) { s += t; k++ } } if (!k || k / n * (t1 - t0) * D(A, B) < .8) return null; const w = mix(p, q, s / k); return { q: w, P: out(b, w), face: Math.abs(q[2] - p[2]) > .5 * Math.hypot(q[0] - p[0], q[1] - p[1]) };
  }
  // comme curve, mais posé sur le sol et les panneaux. o = { r rayon, floor hauteur du sol, boards, n }
  function hang(A, B, L, o = {}) {
    const n = o.n || Math.round(Math.min(70, Math.max(14, L / 22))), C = curve(A, B, L, n), r = o.r || 3, fl = o.floor ?? -1e9; if (!(L > D(A, B) * 1.0002)) return C; const mid = mix(A, B, .5), W = (o.boards || []).filter(b => D(b.m, mid) < b.R + L / 2 + r && !cross(b, A, B));
    // pousse un point hors d'un panneau, par le côté le plus proche ; vrai s'il touche
    const push = (b, p) => {
      const q = loc(b, p); for (let i = 0; i < 3; i++) if (q[i] <= b.lo[i] - r || q[i] >= b.hi[i] + r) return false; const c = q.map((v, i) => Math.min(b.hi[i] - .05, Math.max(b.lo[i] + .05, v))); if ((b.r.cuts?.length || !b.sq) && !Asm.solidAt(b.r, out(b, c))) return false;
      let e = 1e9, k = 2, s = 1; for (const i of b.sq ? [2, 0, 1] : [2]) for (const g of [1, -1]) { const d = g > 0 ? b.hi[i] + r - q[i] : q[i] - b.lo[i] + r; if (d < e - .01) { e = d; k = i; s = g } } q[k] = s > 0 ? b.hi[k] + r : b.lo[k] - r; const w = out(b, q); p[0] = w[0]; p[1] = w[1]; p[2] = w[2]; return true;
    };
    if (!C.some((p, i) => i && i < n && (p[1] < fl + r || W.some(b => push(b, [...p]))))) return C;
    const P = Array.from({ length: n + 1 }, (_, i) => mix(A, B, i / n)), Q = P.map(p => [...p]), l = L / n, N = Math.round(L / 5 + 260), on = new Array(n + 1).fill(false);
    const tie = (i, j) => { const a = P[i], b = P[j], d = D(a, b); if (d <= l) return; const wa = i && i < n ? 1 : 0, wb = j && j < n ? 1 : 0, w = wa + wb; if (!w) return; const e = (d - l) / d / w; for (let k = 0; k < 3; k++) { const v = (b[k] - a[k]) * e; a[k] += v * wa; b[k] -= v * wb } };
    for (let s = 0; s < N; s++) {
      let mv = 0; for (let i = 1; i < n; i++) { const p = P[i], q = Q[i], v = p.map((x, k) => (x - q[k]) * .94); v[1] -= .7; const m = Math.hypot(...v), g = m > 7 ? 7 / m : 1; Q[i] = [...p]; for (let k = 0; k < 3; k++) p[k] += v[k] * g; on[i] = false }
      for (let z = 0; z < 6; z++) { for (let i = 0; i < n; i++) tie(i, i + 1); for (let i = n; i > 0; i--) tie(i, i - 1) } for (let i = 1; i < n; i++) { const p = P[i]; for (const b of W) if (push(b, p)) on[i] = true; if (p[1] < fl + r) { p[1] = fl + r; on[i] = true } if (on[i]) for (const k of [0, 2]) Q[i][k] += (p[k] - Q[i][k]) * .5; mv = Math.max(mv, D(p, Q[i])) } if (s > 40 && mv < .06) break;
    }
    // longueur en trop, posée à plat : elle serpente
    const ex = L - len(P), I = []; for (let i = 1; i < n; i++) if (on[i]) I.push(i); if (ex > L * .02 && I.length > 4) { const a = I[0], z = I.at(-1), S = [0]; for (let i = a + 1; i <= z; i++) S.push(S.at(-1) + D(P[i - 1], P[i])); const T = S.at(-1) || 1, w = Math.max(1, Math.round(T / 220)), m = 40 * w, R_ = Array.from({ length: m + 1 }, (_, i) => { const s = T * i / m; let j = 0; while (j < S.length - 2 && S[j + 1] < s) j++; return mix(P[a + j], P[a + j + 1], (s - S[j]) / (S[j + 1] - S[j] || 1)) }), u = [P[z][0] - P[a][0], P[z][2] - P[a][2]], h = Math.hypot(...u) || 1, g = k => R_.map((p, i) => { const y = k * Math.sin(Math.PI * 2 * w * i / m) * Math.sin(Math.PI * i / m); return [p[0] - u[1] / h * y, p[1], p[2] + u[0] / h * y] }); let lo = 0, hi = 160; for (let i = 0; i < 16; i++) { const k = (lo + hi) / 2; if (len(g(k)) - T > ex) hi = k; else lo = k } const G = g(lo); for (const p of G) { for (const b of W) push(b, p); if (p[1] < fl + r) p[1] = fl + r } return [...P.slice(0, a), ...G, ...P.slice(z + 1)] }
    return P;
  }
  // maillage d'un câble ou d'une corde
  function tube(P, r, m, k = 8) { const V = P.filter((p, i) => !i || D(P[i - 1], p) > .4).map(p => new THREE.Vector3(...p)); if (V.length < 2) return new THREE.Group(); const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V, false, 'centripetal'), Math.min(240, Math.max(2, (V.length - 1) * (V.length > 40 ? 2 : 3))), r, k), m); t.castShadow = true; return t }
  return { curve, hang, boards, cross, tube, len, dist: D };
})();
