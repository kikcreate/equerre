// Contact entre pièces : une pièce s'arrête contre les autres au lieu de les traverser
// Chaque pièce devient une liste de volumes convexes { V: sommets, N: normales, E: arêtes, a, b: boîte }, découpes et entailles comprises.
let solidOn = true;                                                              // réglage « Contact » : coupé, on peut emboîter à la main
const Ct = (() => {
  const EPS = .15, { add, sub, dot, mat, ap } = Asm, I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], len = v => Math.hypot(...v), mulV = (v, k) => v.map(x => x * k), crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const convex = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length], k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(k) < 1e-6) continue; if (s && Math.sign(k) !== s) return false; s = Math.sign(k) } return true };
  // contours avec trous -> trapèzes entre deux hauteurs de sommets
  function traps(L) {
    const E = L.flatMap(l => l.map((a, i) => [a, l[(i + 1) % l.length]])).filter(([a, b]) => Math.abs(a[1] - b[1]) > 1e-6), Y = [...new Set(L.flat().map(q => q[1]))].sort((a, b) => a - b), o = [], at = ([a, b], y) => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
    for (let i = 0; i < Y.length - 1; i++) { const u = Y[i], v = Y[i + 1]; if (v - u < .01) continue; const m = (u + v) / 2, C = E.filter(([a, b]) => Math.min(a[1], b[1]) < m && Math.max(a[1], b[1]) > m).sort((a, b) => at(a, m) - at(b, m)); for (let j = 0; j + 1 < C.length; j += 2) { const [l, r] = [C[j], C[j + 1]], q = [[at(l, u), u], [at(r, u), u], [at(r, v), v], [at(l, v), v]], p = o.find(p => Math.abs(p[2][1] - u) < 1e-6 && Math.abs(p[3][0] - p[0][0]) + Math.abs(p[2][0] - p[1][0]) + Math.abs(q[3][0] - q[0][0]) + Math.abs(q[2][0] - q[1][0]) + Math.abs(p[3][0] - q[0][0]) + Math.abs(p[2][0] - q[1][0]) < 1e-3); if (p) { p[2] = q[2]; p[3] = q[3] } else o.push(q) } } return o;
  }
  function prism(poly, z0, z1, m, c) {
    poly = poly.filter((q, i) => { const b = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - b[0], q[1] - b[1]) > .01 }); const V = poly.flatMap(q => [z0, z1].map(z => add(c, ap(m, [q[0], q[1], z])))), z = m.map(r => r[2]), N = [z], E = [z], uniq = (L, v) => { if (!L.some(q => Math.abs(dot(q, v)) > .999999)) L.push(v) };
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l; uniq(N, ap(m, [y, -x, 0])); uniq(E, ap(m, [x, y, 0])) });
    return { V, N, E, a: [0, 1, 2].map(i => Math.min(...V.map(v => v[i]))), b: [0, 1, 2].map(i => Math.max(...V.map(v => v[i]))), sq: poly.length === 4 && [...N].every(n => n.some(v => Math.abs(v) > .999999)) };
  }
  function solid(p) {                                                            // pièce libre
    const m = mat(p.r), S = p.cuts?.length ? Asm.shape(p).S : [{ a: -p.t / 2, b: p.t / 2, L: [p.p] }]; return S.flatMap(s => (s.L.length === 1 && convex(s.L[0]) ? [s.L[0]] : traps(s.L)).map(q => prism(q, s.a, s.b, m, p.c)));
  }
  const solidB = p => p.ref?.cuts ? solid(p.ref) : (convex(p.poly) ? [p.poly] : traps([p.poly])).map(q => prism(q, p.z0, p.z1, I3, [0, 0, 0]));     // pièce d'un meuble calculé
  const boxH = (a, b) => prism([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], a[2], b[2], I3, [0, 0, 0]);
  const axesOf = (A, B) => { const o = [], put = v => { const l = len(v); if (l < 1e-4) return; v = mulV(v, 1 / l); if (!o.some(q => Math.abs(dot(q, v)) > .9999999)) o.push(v) }; A.N.forEach(put); B.N.forEach(put); if (!(A.sq && B.sq)) for (const e of A.E) for (const f of B.E) put(crs(e, f)); return o };
  const span = (V, n) => { let a = 1e12, b = -1e12; for (const v of V) { const k = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; if (k < a) a = k; if (k > b) b = k } return [a, b] };
  const boxes = (A, B, o, d = [0, 0, 0]) => [0, 1, 2].every(i => A.b[i] + o[i] + Math.max(0, d[i]) > B.a[i] + EPS && A.a[i] + o[i] + Math.min(0, d[i]) < B.b[i] - EPS);
  // A, décalé de o puis poussé de d : instants d'entrée et de sortie dans B, et face touchée
  function sweep(A, B, o, d) {
    if (!boxes(A, B, o, d)) return null; let t0 = -1e12, t1 = 1e12, n0 = null, tc = 0;
    for (const n of axesOf(A, B)) { const a = span(A.V, n), b = span(B.V, n), k = dot(n, o), v = dot(n, d), g0 = b[0] + EPS - a[1] - k, g1 = b[1] - EPS - a[0] - k; if (g0 >= g1) return null; if (Math.abs(v) < 1e-9) { if (g0 >= 0 || g1 <= 0) return null; continue } const u = v > 0 ? g0 / v : g1 / v, w = v > 0 ? g1 / v : g0 / v; if (u > t0) { t0 = u; n0 = mulV(n, v > 0 ? 1 : -1); tc = v > 0 ? (g0 - EPS) / v : (g1 + EPS) / v } if (w < t1) t1 = w; if (t0 >= t1) return null }
    return { t0, t1, n: n0, tc: Math.max(0, tc) };
  }
  // quantité de matière commune, 0 si les deux pièces se touchent seulement
  function common(A, B, o = [0, 0, 0]) {
    let s = 0; for (const a of A) for (const b of B) { if (!boxes(a, b, o)) continue; let m = 1e12, ok = true; for (const n of axesOf(a, b)) { const p = span(a.V, n), q = span(b.V, n), k = dot(n, o), e = Math.min(p[1] + k, q[1]) - Math.max(p[0] + k, q[0]); if (e <= EPS) { ok = false; break } m = Math.min(m, e) } if (ok) s += a.sq && b.sq ? [0, 1, 2].reduce((v, i) => v * (Math.min(a.b[i] + o[i], b.b[i]) - Math.max(a.a[i] + o[i], b.a[i])), 1) : m * 1000 } return s;
  }
  const MORE = (n, b) => n > b * 1.0005 + 1;
  // déplacement continu : glisse le long de ce qui bloque. H : { mv, ob: [{ n, H, c }] }, c = matière déjà commune
  const load = (mv, ob) => { for (const q of ob) q.c = common(mv, q.H); return { mv, ob } };
  function go(H, from, to, slide = true) {
    let pos = [...from], rem = sub(to, from), hit = []; const lock = rem.map(v => Math.abs(v) < 1e-9);
    for (let it = 0; it < 5 && len(rem) > .005; it++) {
      let t = 1, n = null, who = null; for (const q of H.ob) {
        if (q.c) continue; for (const a of H.mv) for (const b of q.H) { const s = sweep(a, b, pos, rem); if (s && s.t0 < t && s.t1 > 0 && s.t0 > -1e-6 && s.tc < t) { t = s.tc; n = s.n; who = q } }
      }
      for (const q of H.ob) if (q.c) { const N = Math.min(80, Math.ceil(len(rem) * t / 4) + 1); let last = common(H.mv, q.H, pos), k0 = 0; for (let i = 1; i <= N; i++) { const k = t * i / N, c = common(H.mv, q.H, add(pos, mulV(rem, k))); if (MORE(c, last)) { let a = k0, b = k; for (let j = 0; j < 14; j++) { const m = (a + b) / 2; MORE(common(H.mv, q.H, add(pos, mulV(rem, m))), last) ? b = m : a = m } t = a; n = null; who = q; break } last = Math.min(last, c); k0 = k } }
      pos = add(pos, mulV(rem, t)); if (!who) break; if (!hit.includes(who)) hit.push(who); rem = mulV(rem, 1 - t); if (!slide) break;
      if (n) { const k = dot(rem, n); if (k > 0) rem = sub(rem, mulV(n, k)); rem = rem.map((v, i) => lock[i] ? 0 : v) } else { let b = null; for (let i = 0; i < 3; i++) if (Math.abs(rem[i]) > .01) { const e = [0, 0, 0]; e[i] = rem[i]; const st = e.map(v => Math.sign(v) * Math.min(1, Math.abs(v))); if (!MORE(common(H.mv, who.H, add(pos, st)), common(H.mv, who.H, pos)) && (!b || Math.abs(rem[i]) > len(b))) b = e } if (!b) break; rem = b }
    }
    for (const q of H.ob) if (q.c) q.c = common(H.mv, q.H, pos); return { d: pos.map(v => Math.round(v * 100) / 100), hit: hit.map(q => q.n) };
  }
  // plus grande part d'un changement (0 à 1) sans entrer davantage dans une autre pièce ; mk(k) -> volumes
  function most(ob, mk) {
    const h0 = mk(0); for (const q of ob) q.c = common(h0, q.H); let who = null; const bad = k => { const h = mk(k); who = ob.find(q => MORE(common(h, q.H), q.c)) || who; return ob.some(q => MORE(common(h, q.H), q.c)) }; if (!bad(1)) return { k: 1 }; let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; bad(m) ? b = m : a = m } return { k: a, n: who?.n };
  }
  // ----- assemblage libre -----
  const others = (f, ids) => f.parts.filter(p => !ids.includes(p.id) && !p.deco && !(Ep.on(f) && f.parts.every(q => !ids.includes(q.id) || Ep.apart(f, p, q)))).map(p => ({ n: p.n, id: p.id, H: solid(p) }));
  const start = (f, ids) => load(f.parts.filter(p => ids.includes(p.id) && !p.deco).flatMap(solid), others(f, ids));
  const linked = (p, q) => !!(p.g && p.g === q.g || p.dm && q.dm || p.deco || q.deco);         // groupe, ou meuble décomposé : rainures et emboîtements d'origine
  function pairs(f) { const L = f.parts.map(p => ({ p, H: null })), o = [], bx = f.parts.map(p => Asm.bbx([p])); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i].p, q = L[j].p; if (linked(p, q) || Ep.apart(f, p, q) || [0, 1, 2].some(k => Math.min(bx[i].b[k], bx[j].b[k]) - Math.max(bx[i].a[k], bx[j].a[k]) <= .5)) continue; if (common(L[i].H ||= solid(p), L[j].H ||= solid(q)) > 0 && depth(L[i].H, L[j].H) > .5) o.push([p, q]) } return o }
  const depth = (A, B) => Math.max(0, ...A.flatMap(a => B.map(b => { let m = 1e12; for (const n of axesOf(a, b)) { const p = span(a.V, n), q = span(b.V, n); m = Math.min(m, Math.min(p[1], q[1]) - Math.max(p[0], q[0])) } return m })));
  // plus court décalage qui libère les pièces ; old : contacts déjà traversés avant, à ignorer
  const free = (f, ids, old = [], pref) => { const mv = f.parts.filter(p => ids.includes(p.id)); return out(mv.filter(p => !p.deco).flatMap(solid), others(f, ids).filter(q => !old.includes(q.id)), -Asm.bbx(mv).a[1], pref) };
  function out(mv, ob, low, pref) {                                              // low : descente permise avant le sol (négatif)
    const H = load(mv, ob); if (!ob.some(q => q.c)) return null; let best = null;
    for (const [i, s] of pref || [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const d = [0, 0, 0]; d[i] = s; let x = 0, ok = false; for (let it = 0; it < 60; it++) { let e = 0; for (const q of ob) for (const a of H.mv) for (const b of q.H) { const o = d.map(v => v * x), w = sweep(a, b, o, d.map(v => v * .001)); if (w && w.t0 < 0 && w.t1 > 0) e = Math.max(e, w.t1 * .001 + EPS) } if (!e) { ok = true; break } x += e } if (!ok || i === 1 && s < 0 && x > Math.max(0, -low) + .5) continue; x = Math.ceil(x * 100 - .5) / 100; if (!best || x < best.x) best = { x, d: d.map(v => v * x) } } return best;
  }
  const inside = (f, ids) => start(f, ids).ob.filter(q => q.c).map(q => q.id);         // pièces déjà traversées
  // creuse dans A la place de B : rainure, feuillure ou entaille selon la position
  function notch(A, B) {
    if (!Asm.orient(A)) return null; const m = mat(A.r), inv = [0, 1, 2].map(j => m.map(r => r[j])), V = Asm.verts(B).map(v => ap(inv, sub(v, A.c))), lo = [0, 1, 2].map(i => Math.min(...V.map(v => v[i]))), hi = [0, 1, 2].map(i => Math.max(...V.map(v => v[i]))), M = inv.map(r => ap(mat(B.r).map((_, i) => [0, 1, 2].map(j => mat(B.r)[j][i])), r)); if (B.cyl || B.p.length !== 4 || !M.every(r => r.some(v => Math.abs(v) > .9999)) || Math.abs(Math.abs(area(B.p)) - (Asm.dims(B)[0] * Asm.dims(B)[1])) > 1) return null;
    const b = bb(A.p), t = A.t / 2, x0 = Math.max(lo[0], b.x0), x1 = Math.min(hi[0], b.x1), y0 = Math.max(lo[1], b.y0), y1 = Math.min(hi[1], b.y1), top = hi[2] >= t - .05, bot = lo[2] <= -t + .05; if (x1 - x0 < .05 || y1 - y0 < .05 || !top && !bot) return null; const r = v => Math.round(v * 100) / 100;
    return { id: uid(), k: 'rect', x: r((x0 + x1) / 2), y: r((y0 + y1) / 2), w: r(x1 - x0), h: r(y1 - y0), d: top && bot ? 0 : r(top ? t - lo[2] : hi[2] + t), s: top ? 1 : -1 };
  }
  return { solid, solidB, boxH, common, load, go, most, others, start, pairs, free, out, inside, notch, linked };
})();
