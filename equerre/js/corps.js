// Personnages : corps, vêtements, visage et cheveux en surfaces lisses, dessinés à partir de la posture (Gens, dans catalog.js).
// Mesures en fraction de la taille t. Chaque volume est une primitive « m » (maillage), comme le feuillage des plantes.
const Corps = (() => {
  const V = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, mix = (a, b, k) => a + (b - a) * k, st = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
  // anneaux -> surface fermée ; un anneau est une liste de points, un seul point ferme le bout
  function skin(R) {
    const p = [], ix = [], n = Math.max(...R.map(r => r.length)), at = R.map(r => { const i = p.length; p.push(...r); return i });
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = R[i].length > 1, b = R[i + 1].length > 1, A = at[i] + (a ? j : 0), B = at[i] + (a ? k : 0), C = at[i + 1] + (b ? j : 0), D = at[i + 1] + (b ? k : 0); if (a) ix.push(A, B, C); if (b) ix.push(B, D, C) }
    return { p, ix };
  }
  // courbe douce entre les lignes d'un tableau de nombres
  const soft = (P, m) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < m; k++) { const t = k / m; o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))) } } o.push(P.at(-1)); return o };
  const ell = (c, U, W, a, b, n, e = 2) => Array.from({ length: n }, (_, i) => { const t = i / n * PI2, x = Math.cos(t), y = Math.sin(t), s = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / e); return V(V(c, U, a * s(x)), W, b * s(y)) });
  // tube le long d'un membre plié : A, B, C les articulations ; F lignes [place 0 à 2, demi-largeur, demi-épaisseur, décalage vers l'arrière]
  function limb(A, B, C, F, n = 14, e = 2, side = [1, 0, 0], q = .22) {
    const at = s => { if (Math.abs(s - 1) >= q) return s < 1 ? A.map((v, i) => mix(v, B[i], s)) : B.map((v, i) => mix(v, C[i], s - 1)); const a = A.map((v, i) => mix(v, B[i], 1 - q)), c = B.map((v, i) => mix(v, C[i], q)), t = (s - 1 + q) / (2 * q); return a.map((v, i) => (1 - t) * (1 - t) * v + 2 * t * (1 - t) * B[i] + t * t * c[i]) }, G = soft(F, 2), R = [];
    G.forEach(([s, a, b, k = 0], i) => { const T = nrm(V(at(s + .02), at(s - .02), -1)), d = T[0] * side[0] + T[1] * side[1] + T[2] * side[2], U = nrm(V(side, T, -d)), W = cross(T, U); R.push(ell(V(at(s), W, k), U, W, a, b, n, e)) });
    const cap = (r, s, d) => { const c = at(s), T = nrm(V(at(s + .02), at(s - .02), -1)), h = Math.hypot(...V(r[0], c, -1)) * .5; return [r.map(q => V(V(c, V(q, c, -1), .72), T, d * h * .7)), [V(c, T, d * h)]] }, a = cap(R[0], G[0][0], -1), z = cap(R.at(-1), G.at(-1)[0], 1); return skin([a[1], a[0], ...R, ...z]);
  }
  // pile d'anneaux horizontaux : [y, demi-largeur, demi-profondeur, z]
  const pile = (F, n = 20, e = 2.3, m = 2, up = 0) => { const G = soft(F, m), R = G.map(([y, a, b, z]) => ell([0, y, z], [1, 0, 0], [0, 0, -1], a, b, n, e)); return skin([[[0, G[0][0] + up, G[0][3]]], ...R, [[0, G.at(-1)[0], G.at(-1)[3]]]]) };
  const ball = (c, a, b, d, n = 10, r = 6) => skin([[V(c, [0, -b, 0])], ...Array.from({ length: r - 1 }, (_, i) => { const t = -Math.PI / 2 + (i + 1) / r * Math.PI; return ell(V(c, [0, b * Math.sin(t), 0]), [1, 0, 0], [0, 0, -1], a * Math.cos(t), d * Math.cos(t), n) }), [V(c, [0, b, 0])]]);
  const join = (...M) => { const p = [], ix = []; for (const m of M) { const i = p.length; p.push(...m.p); ix.push(...m.ix.map(v => v + i)) } return { p, ix } };
  // tête, repère centré : f tour (0 = devant), u du sommet (0) au menton (PI)
  const HW = .0445, HH = .0655, HD = .056;
  function head(f, u, fem) {
    const y = Math.cos(u), r = Math.pow(Math.max(0, Math.sin(u)), y > 0 ? .86 : 1), k = Math.max(0, -y), c = Math.cos(f), s = Math.sin(f), j = 1 - (fem ? .36 : .27) * Math.pow(k, 1.7);
    let x = HW * r * s * j * (1 - .05 * st(.1, .5, y) * Math.abs(s)), z = HD * r * c * (c > 0 ? .93 : 1 - .5 * k + .05 * Math.max(0, y)); z += HD * .36 * k * k * (1 - .1 * r); return [x, HH * y * (1 - .02 * k), z];
  }
  const CO = [[0, 'Courts'], [1, 'Très courts'], [2, 'Bouclés'], [3, 'Au carré'], [4, 'Longs'], [5, 'Queue de cheval'], [6, 'Chignon'], [7, 'Sans cheveux']];
  function hair(k, fem) {
    if (k === 7) return []; const n = 48, m = k > 2 && k < 5 ? 16 : 12, fall = k === 3 || k === 4, tight = k > 4, T = [.0105, .0042, .017, .0085, .0085, .0048, .0048][k], rnd = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v) }, R = [];
    // jusqu'où descend chaque mèche : front, tempe, patte, nuque
    const end = f => { const a = Math.abs(f), t = mix(fall || tight ? .9 : 1, 1.13, st(0, .8, Math.abs(f - (fall ? .3 : 0)))) + (k === 0 ? .025 * Math.sin(f * 9) : 0), side = mix(t, fem || tight ? 1.5 : 1.78, st(.72, 1.2, a)), ear = mix(side, 1.36, st(1.3, 1.5, a) * (fall ? 0 : 1) * (1 - st(1.75, 1.95, a))), back = mix(ear, 2.2, st(1.7, 2.35, a)); if (!fall) return back; return mix(t, k === 3 ? 2.85 : mix(3.35, 4.5, st(1.3, 2.2, a)) + .12 * Math.sin(f * 7) + .07 * Math.sin(f * 17), st(.62, 1.02, a)) };
    for (let i = 0; i <= m; i++) {
      const v = i / m, ring = []; for (let j = 0; j < n; j++) {
        const f = -Math.PI + (j + .5) / n * PI2, a = Math.abs(f), E = end(f), u = Math.max(.02, v * E), uh = fall ? Math.min(u, Math.PI / 2 + .15) : u, q = head(f, uh, fem), g = nrm([q[0] / HW / HW, q[1] / HH / HH, q[2] / HD / HD]); if (u > uh) q[1] -= (u - uh) * .062;
        // volume : plus épais dessus, fondu sur le bord ; raie sur le côté, mèches en relief
        const edge = fall && a > .8 ? 1 : 1 - Math.pow(v, 7), part = tight || k === 1 || k === 2 ? 0 : Math.exp(-Math.pow((q[0] - .017) / .0042, 2)) * st(.25, .5, q[2] / HD + .55) * st(1.35, .8, u), top = k === 0 ? 1 + .75 * Math.exp(-Math.pow((f + .3) / .75, 2)) * st(.35, .85, u) + .2 * st(.7, 0, u) : 1;
        let h = T * top * (1 - .55 * part) * edge, w = Math.sin(j * 2.62 + Math.sin(v * 3 + j) * .7); if (k === 0) w = Math.sin((f * 8 + v * 5) * 1.7); h *= 1 + (k === 1 ? 0 : tight ? .3 : .26) * w * st(.05, .3, v); if (k === 0) h *= 1 - .3 * st(1.15, 1.9, u); if (k === 2) h = T * edge * (.78 + .5 * Math.abs(Math.sin(f * 4.5 + i * 1.57) * Math.sin(u * 6.5 + (j % 2))) + .2 * rnd(i * 53 + j));
        let p = V(q, g, h + .0012);
        if (fall) { const d = Math.max(0, u - Math.PI / 2), z = k === 3 ? st(.75, 1.25, d) : 0; p[0] *= 1 + (k === 3 ? .16 : .1) * st(0, .7, d) - .2 * z - (k === 4 ? .1 * st(.9, 2.6, d) : 0); if (k === 4) p[2] -= .02 * st(.7, 1.6, d) * st(1, 1.8, a); p[2] *= 1 - .1 * z; if (a < 1.5) p[2] -= .012 * st(.1, .9, d) }
        ring.push(p);
      } R.push(i ? ring : [ring.reduce((s, q) => V(s, q, 1 / n), [0, 0, 0])]);
    }
    const L = [{ ...skin(R), n: 'cap' }];
    if (k === 5) L.push(limb([0, .03, -.05], [0, .036, -.1], [0, -.13, -.074], [[.1, .008, .008], [.4, .0115, .011], [.7, .016, .015], [1, .02, .017], [1.3, .021, .017], [1.65, .015, .012], [1.97, .004, .004]], 14, 2, [1, 0, 0], .6));
    if (k === 6) { const c = [0, .046, -.052], b = ball(c, .027, .025, .025, 18, 10); b.p = b.p.map(q => { const d = V(q, c, -1), a = Math.atan2(d[0], d[1]), r = Math.hypot(d[0], d[1]); return V(c, d, 1 + .07 * Math.sin(a * 3 + r * 260)) }); L.push(b) }
    return L;
  }
  // mesures communes : o = { t taille, fem, hair, sl manches longues, beard }. Repère du bassin pour le buste et la tête.
  function mes({ t, fem, hair: hk }) { const kid = clamp((1650 - t) / 700, 0, 1), HS = 1 + .3 * kid, hc = [0, .468 - HH * HS - (hk === 2 ? .019 : hk === 0 ? .013 : .008) * HS, .012], ky = (hc[1] - HH * HS) / .333; return { kid, HS, hc, ky, wd: (fem ? .94 : 1) * mix(1, .97, kid), cu: 1 - .12 * kid, sh: .25 * ky } }
  function tronc(o, ass = 0, cut = 0) {
    const { fem } = o, { ky, wd } = mes(o), Y = v => v * ky, L = [], put = (m, c) => L.push({ m, c });
    put(pile((fem ? [[-.035, .094, .066, -.003], [.0, .1, .071, -.004], [.05, .088, .061, -.001], [.1, .073, .053, .003], [.15, .08, .06, .006], [.195, .088, .071, .01], [.235, .099, .06, .004], [.262, .101, .05, -.002], [.281, .085, .042, -.004], [.296, .05, .036, -.004], [.312, .0325, .032, -.002]] : [[-.035, .095, .065, 0], [.0, .099, .07, 0], [.05, .091, .063, .002], [.1, .088, .061, .003], [.15, .096, .066, .005], [.2, .105, .071, .007], [.236, .112, .064, .002], [.264, .112, .053, -.002], [.283, .094, .045, -.004], [.299, .056, .04, -.004], [.316, .037, .036, -.002]]).map((r, i, L) => ass && i < 2 ? r.map((v, j) => mix(v, L[2][j] - (j ? 0 : (2 - i) * .004), ass)) : r).filter((r, i) => !cut || i > 1).map(([y, a, b, z]) => [Y(y), a * wd, b, z]), 24, 2.35, 2, .05), 'a');
    put(pile([[-.075, .06, .058], [-.045, .086, .062], [-.01, .09, .064], [.03, .086, .058]].map(([y, a, b]) => [Y(y), a, b, -.002]), 18, 2.3), 'b');
    put(pile([[.27, .034, .034, -.004], [.3, .0285, .03, -.003], [.33, .0265, .028, .001], [.36, .027, .028, .003]].map(([y, a, b, z]) => [Y(y), a * (fem ? .88 : 1.04), b * (fem ? .9 : 1.04), z]), 16, 2), 'p');
    return L;
  }
  function tete(o) {
    const { t, fem, hair: hk, beard } = o, { hc, HS } = mes(o), L = [], put = (m, c) => L.push({ m, c }), H = m => ({ ix: m.ix, p: m.p.map(a => V(hc, a, HS)) });
    const hd = []; for (let i = 0; i <= 14; i++) { const u = i / 14 * Math.PI; hd.push(i % 14 ? Array.from({ length: 24 }, (_, j) => head(-Math.PI + (j + .5) / 24 * PI2, u, fem)) : [head(0, u, fem)]) }
    const nose = skin([[[0, .004, .0475]], ...[[-.002, .0028, .052], [-.011, .0036, .0555], [-.0195, .0056, .0592], [-.0235, .0062, .0578]].map(([y, r, z]) => [[-r, y, z - .009], [-r * .55, y, z - .001], [0, y, z], [r * .55, y, z - .001], [r, y, z - .009], [0, y, z - .014]]), [[0, -.0262, .05]]]), ear = s => ball([s * (HW - .0005), -.008, -.004], .0042, .0135, .008, 8, 6);
    put(H(join(skin(hd), nose, ear(-1), ear(1))), 'p');
    const zf = (x, y) => { const u = Math.acos(clamp(y / HH, -1, 1)); let f = 0; for (let i = 0; i < 6; i++) f = Math.asin(clamp(x / (HW * Math.pow(Math.sin(u), y > 0 ? .86 : 1) * (1 - .3 * Math.pow(Math.max(0, -y / HH), 1.7))), -1, 1)); return head(f, u, fem)[2] }, brow = s => skin([...[[.0095, .0122], [.016, .0142], [.0225, .0138], [.0285, .0108]].map(([x, y], i) => { const z = zf(x, y) + .0004, r = [.0016, .0021, .0018, .0008][i] * (fem ? .75 : 1.1); return [[s * x, y - r, z], [s * x, y, z + .0018], [s * x, y + r, z], [s * x, y, z - .002]] })]), eye = s => ball([s * .0168, -.0015, zf(.0168, -.0015) - .0004], .0046, .0036, .0018, 10, 6);
    put(H(join(brow(-1), brow(1))), hk === 7 ? 'brun' : 'c'); put(H(join(eye(-1), eye(1))), '#2b2320'); { const m = ball([0, -.0365, zf(0, -.0365) - .0008], .0102, .0022, .0024, 12, 6); m.p = m.p.map(a => [a[0], a[1] + a[0] * a[0] * 22, a[2] - a[0] * a[0] * 9]); put(H(m), '#b0685a') };
    if (beard) { const R = []; for (let i = 0; i <= 7; i++) R.push(Array.from({ length: 24 }, (_, j) => { const f = -2 + j / 23 * 4, a = Math.abs(f), u0 = mix(2.18, 1.62, st(.35, 1.25, a)), u = mix(u0, 2.95, i / 7), g = head(f, u, fem), e = Math.min(1, i * .5, (7 - i) * .6 + .3) * (1 - st(1.6, 2, a)); return V(g, nrm([g[0] / HW / HW, g[1] / HH / HH, g[2] / HD / HD]), .0008 + .004 * e) })); const m = { p: R.flat(), ix: [] }; for (let i = 0; i < 7; i++) for (let j = 0; j < 23; j++) { const a = i * 24 + j; m.ix.push(a, a + 24, a + 1, a + 1, a + 24, a + 25) } put(H(m), 'c') }
    for (const m of hair(hk, fem)) put(H(m), 'c');
    return L;
  }
  // bras et jambes d'après les articulations J = [gauche, droite] : hanche, genou K, cheville A, épaule S, coude E, poignet W, sd sens de la manche, N0 dos de la main, fp bascule du pied
  function membres(o, J) {
    const { fem, sl } = o, { cu } = mes(o), L = [], put = (m, c) => L.push({ m, c });
    for (const s of [-1, 1]) {
      const { hip, K, A, S, E, W, sd, fp: FP = 0, N0, th = s } = J[s < 0 ? 0 : 1], G = fem ? .95 : 1;
      put(limb(hip, K, A, [[.02, .045, .058], [.25, .0495, .056], [.6, .045, .049], [.95, .038, .042], [1.25, .036, .042, -.004], [1.6, .031, .034, -.002], [1.93, .0305, .034]].map(([a, b, c, d]) => [a, b * G, c * G, d || 0]), 18, 2.1), 'b');
      // chaussure : semelle claire, dessus coloré
      const F = (y0, y1, g, m = 0) => { const R = [[-.033, .014, .5], [-.03, .021, .85], [-.012, .0245, 1], [.02, .025, .92], [.05, .029, .66], [.075, .0275, .52], [.094, .02, .42], [.102, .01, .3]].map(([z, w, h]) => { const cy = (y0 + y0 + (y1 - y0) * (m || h)) / 2, hh = (y1 - y0) * (m || h) / 2; return ell([A[0] + s * .004 * (z > .03 ? 1 : 0), cy, A[2] + z * cu], [1, 0, 0], [0, -1, 0], (w + g) * cu, hh, 14, 2.6) }); return skin([[R[0].reduce((a, b) => V(a, b, 1 / 14), [0, 0, 0])], ...R, [R.at(-1).reduce((a, b) => V(a, b, 1 / 14), [0, 0, 0])]]) }, y0 = A[1] - .05;
      for (const [m, c] of [[F(y0 + .006, y0 + .056, 0), 'd'], [F(y0, y0 + .011, .0015, 1), 'blc']]) { if (FP) { const k = Math.cos(FP), n = Math.sin(FP); m.p = m.p.map(a => { const y = a[1] - A[1], z = a[2] - A[2]; return [a[0], A[1] + y * k - z * n, A[2] + y * n + z * k] }) } put(m, c) }
      // bras : manche, avant-bras, main
      const g = fem ? .86 : 1, M = [[.0, .031, .031], [.13, .0345, .0355], [.35, .0325, .0335], [.62, .0305, .031], [.95, .0265, .027], [1.2, .027, .026], [1.5, .0235, .0225], [1.86, .0195, .019]];
      put(limb(S, E, W, (sl ? M : M.slice(0, 4).map((r, i) => i === 3 ? [.6, .0325, .033] : r)).map(([a, b, c]) => [a, b * g, c * g]), 14, 2, sd), 'a');
      put(limb(S, E, W, [...(sl ? [[1.7, .016, .015]] : [[.45, .0255, .026], [.8, .0235, .024], [1.02, .022, .023], [1.25, .0235, .0225], [1.6, .0185, .017]]), [1.95, .0142, .0125], [2.02, .014, .012]].map(([a, b, c]) => [a, b * g, c * g]), 12, 2, sd), 'p');
      const w = W, D = nrm(V(w, E, -1)), N = nrm(V(N0, D, -(D[0] * N0[0] + D[1] * N0[1] + D[2] * N0[2]))), B = cross(D, N), hs = (fem ? .9 : 1) * cu;
      const at = (a, b, c) => V(V(V(w, D, a * hs), B, b * hs), N, c * hs), R = [[-.004, .0135, .011], [.01, .017, .0115], [.03, .0215, .0115], [.047, .0215, .0105], [.066, .019, .009], [.084, .0155, .0075], [.097, .009, .005]].map(([a, b, c], i) => ell(at(a, 0, -.0045 * Math.pow(i / 6, 2) * 2), B, N, b * hs, c * hs, 12, 2.3)), Z = [[.008, .012, .008], [.026, .0225, .0078], [.042, .029, .0068], [.054, .031, .0045]].map(([a, b, r]) => ell(at(a, th * b, -.002), B, N, r * hs, r * hs, 8));
      put(join(skin([[at(-.006, 0, 0)], ...R, [at(.1, 0, -.009)]]), skin([[at(.004, th * .008, 0)], ...Z, [at(.058, th * .031, -.002)]])), 'p');
    }
    return L;
  }
  // articulations d'une posture fixe, repère du sol
  function fixe(o, p, hy, hz) {
    const { fem, t } = o, { cu, wd, sh: s0 } = mes(o), sh = hy + s0; return [-1, 1].map(s => { const X = a => [s * a[0], a[1], a[2]], up = p === 2 && s === 1, wy = hy + .72 - .1 * (fem ? .9 : 1) * cu - sh;
      const [E, W] = up ? [[.135, sh + wy * .507, hz + .012], [.128, sh + wy, hz + .025]] : p === 1 ? [[.142, sh - .165, hz + .025], [.088, hy + .083, hz + .175]] : p === 3 ? [[.14, sh - .15, hz + .085], [.105, sh - .185, hz + .245]] : p === 4 ? [[.135, sh - .13, hz + .1], [.095, sh - .135, hz + .245]] : [[.137, sh - .172, hz - .012], [.147, sh - .325, hz + .022]];
      return { hip: X([.046, hy - .005, hz]), K: X(p === 1 ? [.068, hy - .003, hz + .25] : p === 4 ? [.09, .3, hz + .2] : [.055, .285, hz + .006]), A: X(p === 1 ? [.068, Math.max(.05, hy - .26), hz + .25] : p === 4 ? [.075, .05, hz + .06] : [.055, .05, hz - .004]), S: X([.098 * wd, sh, hz - .002]), E: X(E), W: X(W), sd: p === 0 || p === 2 ? [0, 0, 1] : [1, 0, 0], N0: p === 1 || p > 2 ? [0, 1, 0] : [s, 0, 0], th: up ? -s : s } });
  }
  function draw(q, { p, t, hy, hz, fem, hair, sl, beard }) {
    const o = { t, fem, hair, sl, beard }, put = (m, c) => { const P = m.p.map(a => a.map(v => v * t)); q.M({ p: P, ix: m.ix, o: [P], ge: 1 }, c) }, O = [0, hy, hz];
    for (const { m, c } of [...tronc(o, 0, p === 1 || p === 4), ...tete(o)]) put({ ix: m.ix, p: m.p.map(a => V(a, O)) }, c); for (const { m, c } of membres(o, fixe(o, p, hy, hz))) put(m, c);
  }
  return { draw, CO, mes, tronc, tete, membres, fixe };
})();
