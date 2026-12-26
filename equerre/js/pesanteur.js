// Pesanteur : câble ou corde qui pend sous son poids, et chute d'un mécanisme qu'on lâche. Partagé par les cordes (mecanismes.js) et les câbles électriques.
const Pes = (() => {
  const G = 9.81, len = P => P.slice(1).reduce((v, p, i) => v + Math.hypot(p[0] - P[i][0], p[1] - P[i][1], p[2] - P[i][2]), 0);
  // chaînette entre deux points [x, y, z] (y vers le haut), pour une longueur L : n + 1 points régulièrement espacés. sol : hauteur sous laquelle le câble repose.
  // L plus court que la distance : droite tendue.
  function cable(a, b, L, n = 16, sol = null) {
    const dx = b[0] - a[0], dz = b[2] - a[2], dy = b[1] - a[1], D = Math.hypot(dx, dz), D3 = Math.hypot(D, dy), at = (t, y) => [a[0] + dx * t, sol === null ? y : Math.max(sol, y), a[2] + dz * t], line = () => Array.from({ length: n + 1 }, (_, i) => at(i / n, a[1] + dy * i / n));
    if (L <= D3 * 1.0005 || L < 1) return line();
    if (D < L * .004) { const low = (L - Math.abs(dy)) / 2, y0 = Math.min(a[1], b[1]) - low, d1 = a[1] - y0; return Array.from({ length: n + 1 }, (_, i) => { const s = L * i / n; return at(i / n, s < d1 ? a[1] - s : y0 + s - d1) }) }     // presque à la verticale : une boucle
    const k = Math.sqrt(L * L - dy * dy) / D; let lo = 1e-6, hi = 40; for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2; Math.sinh(x) / x < k ? lo = x : hi = x } const c = D / (lo + hi), u0 = Math.atanh(clamp(dy / L, -.999999999, .999999999)) - D / (2 * c), s0 = Math.sinh(u0);
    return Array.from({ length: n + 1 }, (_, i) => { const u = Math.asinh(s0 + L * i / n / c); return at((u - u0) * c / D, a[1] + c * (Math.cosh(u) - Math.cosh(u0))) });
  }
  // un seul mouvement s de 0 à max. U(s) énergie en joules, M(s) masse ramenée à s (kg.m²), F frottement en joules par unité de s, D freinage qui grandit avec la vitesse (amortisseur). Rend la fonction qui avance de dt secondes.
  function fall({ s, U, M, F, D = 0, max = 1 }) {
    let v = 0, still = 0; const h = 1e-3, dU = x => (U(Math.min(max, x + h)) - U(Math.max(0, x - h))) / (Math.min(max, x + h) - Math.max(0, x - h));
    return dt => { const n = Math.max(1, Math.ceil(dt / .002)), e = dt / n; for (let i = 0; i < n; i++) { const q = -dU(s); if (!v && Math.abs(q) <= F) { still += e; continue } const f = v ? -Math.sign(v) * F : -Math.sign(q) * F, w = (v + (q + f) / Math.max(1e-6, M(s)) * e) / (1 + D / Math.max(1e-6, M(s)) * e); v = v && Math.sign(w) !== Math.sign(v) && Math.abs(q) <= F ? 0 : w; s += v * e; if (s <= 0 || s >= max) { s = clamp(s, 0, max); v = Math.abs(v) < .25 ? 0 : -v * .22; if (!v && (s <= 0 ? -dU(s) <= F : -dU(s) >= -F)) still += e } else if (v) still = 0 } return { s, v, end: still > .15 } };
  }
  return { G, len, cable, fall };
})();
