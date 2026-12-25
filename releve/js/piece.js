// Plan de pièce : murs, ouvertures, meubles et objets, en mm (x vers la droite, y vers le bas)
const OBJ = {
  lit140: ['Lit 140', 1400, 2000, 500], lit160: ['Lit 160', 1600, 2000, 500], lit90: ['Lit 90', 900, 1900, 500], canape: ['Canapé', 2100, 900, 800], fauteuil: ['Fauteuil', 850, 850, 800], tablebasse: ['Table basse', 1100, 600, 400], tabler: ['Table 6 places', 1600, 900, 750], ronde: ['Table ronde', 1100, 1100, 750], chaise: ['Chaise', 450, 500, 850], bureau: ['Bureau', 1200, 600, 750],
  frigo: ['Réfrigérateur', 600, 650, 1850], four: ['Cuisinière', 600, 600, 900], lv: ['Lave-vaisselle', 600, 600, 850], ll: ['Lave-linge', 600, 600, 850], evier: ['Évier', 800, 600, 900], wc: ['WC', 380, 680, 780], lavabo: ['Lavabo', 600, 480, 850], douche: ['Douche', 900, 900, 60], baignoire: ['Baignoire', 700, 1700, 560], radiateur: ['Radiateur', 1000, 110, 600], poteau: ['Poteau', 200, 200, 2500], plante: ['Plante', 400, 400, 1200]
};
const OPEN = { porte: ['Porte', 830, 2040, 0], porte2: ['Porte double', 1460, 2040, 0], coul: ['Porte à galandage', 830, 2040, 0], passage: ['Passage libre', 900, 2100, 0], fenetre: ['Fenêtre', 1200, 1150, 950], baie: ['Baie vitrée', 2100, 2150, 0] };
const room0 = (w = 4000, d = 3200) => ({ pts: [[0, 0], [w, 0], [w, d], [0, d]], h: 2500, th: 100, op: [], it: [] });
const area = p => p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1] }, 0) / 2;
function walls(r) { const s = area(r.pts) > 0 ? 1 : -1; return r.pts.map((a, i) => { const b = r.pts[(i + 1) % r.pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { a, b, l, u, n: [-u[1] * s, u[0] * s], i } }) }   // n : vers l'intérieur
function outer(r) { const w = walls(r), n = w.length; return w.map((c, i) => { const p = w[(i + n - 1) % n], t = r.th, A = [c.a[0] - p.n[0] * t, c.a[1] - p.n[1] * t], B = [c.a[0] - c.n[0] * t, c.a[1] - c.n[1] * t], cr = p.u[0] * c.u[1] - p.u[1] * c.u[0]; if (Math.abs(cr) < .02) return B; const k = ((B[0] - A[0]) * c.u[1] - (B[1] - A[1]) * c.u[0]) / cr; return [A[0] + p.u[0] * k, A[1] + p.u[1] * k] }) }
const itSize = (it, P) => { if (it.f) { const f = P.furn.find(q => q.id === it.f); return f ? [f.W, f.D + (f.wt ? +f.ov || 0 : 0), f.H, f.name] : null } const o = OBJ[it.o] || OBJ.chaise; return [it.w || o[1], it.d || o[2], it.h || o[3], it.n || o[0]] };
const rotP = (x, y, r, c) => { const C = Math.cos(r * Math.PI / 180), S = Math.sin(r * Math.PI / 180); return [c[0] + x * C - y * S, c[1] + x * S + y * C] };
const corners = (it, P) => { const s = itSize(it, P); return s ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => rotP(q[0] * s[0] / 2, q[1] * s[1] / 2, it.r || 0, [it.x, it.y])) : [] };

function dwgRoom(P, S, o = {}) {
  const r = P.room, d = new Dwg(S), W = walls(r), ink = '#2d3238';
  d.poly(outer(r), { f: ink, w: .1, c: ink }); d.poly(r.pts, { f: '#ffffff', w: .25, c: ink });
  for (const q of r.op) {
    const w = W[q.w]; if (!w) continue; const c = q.p, a = c - q.l / 2, b = c + q.l / 2, at = (s, n) => [w.a[0] + w.u[0] * s - w.n[0] * n, w.a[1] + w.u[1] * s - w.n[1] * n], t = r.th, sel = o.sel?.k === 'op' && o.sel.id === q.id, col = sel ? '#c4301c' : ink, L = (p, z, wd = .25, x = {}) => d.line(p[0], p[1], z[0], z[1], wd, { c: col, ...x });
    d.poly([at(a, -2), at(b, -2), at(b, t + 2), at(a, t + 2)], { f: '#ffffff', w: 0 }); L(at(a, 0), at(a, t)); L(at(b, 0), at(b, t));
    if (q.t === 'fenetre' || q.t === 'baie') { L(at(a, 0), at(b, 0), .13); L(at(a, t), at(b, t), .13); L(at(a, t * .42), at(b, t * .42), .2); L(at(a, t * .58), at(b, t * .58), .2) }
    else if (q.t === 'coul') { L(at(a, t / 2), at(b, t / 2), .35); L(at(b, t / 2), at(Math.min(w.l, b + q.l * .9), t / 2), .18, { dash: [1.5, 1], c: '#ffffff' }) }
    else if (q.t !== 'passage') {
      const leaf = (h, l, s) => { const n0 = q.ext ? t : 0, sg = q.ext ? 1 : -1; const p = [at(h, n0)]; for (let i = 0; i <= 12; i++) { const g = i / 12 * Math.PI / 2; p.push(at(h + s * Math.cos(g) * l, n0 + sg * Math.sin(g) * l)) } L(p[0], p.at(-1), .35); d.poly(p.slice(1), { open: 1, w: .13, c: col }) };
      if (q.t === 'porte2') { leaf(a, q.l / 2, 1); leaf(b, q.l / 2, -1) } else q.inv ? leaf(b, q.l, -1) : leaf(a, q.l, 1);
    }
  }
  for (const it of r.it) {
    const s = itSize(it, P); if (!s) continue; const c = corners(it, P), sel = o.sel?.k === 'it' && o.sel.id === it.id, col = sel ? '#c4301c' : it.f ? '#1d3a5f' : '#767c82', f = it.f && P.furn.find(q => q.id === it.f), pt = (x, y) => rotP(x * s[0] / 2, y * s[1] / 2, it.r || 0, [it.x, it.y]), L = (a, b, w = .18) => d.line(a[0], a[1], b[0], b[1], w, { c: col });
    if (it.o === 'ronde' || it.o === 'plante') d.poly(Array.from({ length: 36 }, (_, i) => pt(Math.cos(i / 18 * Math.PI), Math.sin(i / 18 * Math.PI))), { f: '#ffffff', c: col, w: .25 });
    else d.poly(c, { f: f ? shade(matC(f.kind === 'table' ? f.mat : f.kind === 'libre' ? f.parts[0]?.m : f.fm), 1.55) : '#f3f4f4', c: col, w: f ? .4 : .25 });
    if (f?.kind === 'libre') { const B = o.B?.(f) || build(f); for (const p of f.parts) { const q = Asm.outline(p, 0, 2, 1, B.off).map(q => pt(q[0] / f.W * 2 - 1, q[1] / f.D * 2 - 1)); d.poly(q, { c: col, w: .13 }) } }
    else if (f && f.kind !== 'table') { const k = 1 - 2 * Math.min(40 / s[1], .2); L(pt(-1, k), pt(1, k), .18); if (f.tree.s === 'c') { const B = o.B?.(f) || build(f); B.splits.filter(q => q.v && !q.path.length).forEach(q => { const x = q.pos / f.W * 2 - 1; L(pt(x, -1), pt(x, k), .13) }) } }
    else if (/^lit/.test(it.o)) { L(pt(-1, -.62), pt(1, -.62)); const n = it.o === 'lit90' ? 1 : 2; for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n + .1, b = -1 + 2 * (i + 1) / n - .1; d.poly([pt(a, -.94), pt(b, -.94), pt(b, -.68), pt(a, -.68)], { c: col, w: .18 }) } }
    else if (it.o === 'canape' || it.o === 'fauteuil') { L(pt(-1, -.5), pt(1, -.5)); const e = 1 - 2 * 180 / s[0]; L(pt(-e, -.5), pt(-e, 1)); L(pt(e, -.5), pt(e, 1)) } else if (it.o === 'chaise') L(pt(-1, -.8), pt(1, -.8));
    else if (it.o === 'frigo' || it.o === 'poteau') { L(c[0], c[2]); L(c[1], c[3]) } else if (['evier', 'lavabo', 'baignoire', 'douche', 'll', 'wc'].includes(it.o)) d.poly(Array.from({ length: 28 }, (_, i) => pt(.72 * Math.cos(i / 14 * Math.PI), .08 + .66 * Math.sin(i / 14 * Math.PI))), { c: col, w: .18 }); else if (it.o === 'four') for (const x of [-.45, .45]) for (const y of [-.4, .4]) d.poly(Array.from({ length: 20 }, (_, i) => pt(x + .3 * Math.cos(i / 10 * Math.PI), y + .3 * Math.sin(i / 10 * Math.PI))), { c: col, w: .18 });
    const wd = textW(s[3], 2.2 * S); if (o.names !== false && (wd < s[0] * 1.05 || f)) { let a = it.r || 0; a = ((a % 180) + 180) % 180; if (a > 90) a -= 180; d.text(it.x, it.y + .8 * S, s[3], Math.min(2.2, 2.2 * s[0] / wd), { r: a, c: col }) }
  }
  if (o.dims) {
    const s = area(r.pts) > 0 ? 1 : -1, t = r.th / S;
    for (const w of W) { const ops = r.op.filter(q => q.w === w.i).sort((a, b) => a.p - b.p), at = x => [w.a[0] + w.u[0] * x - w.n[0] * r.th, w.a[1] + w.u[1] * x - w.n[1] * r.th]; const D = (a, b, off) => { const p = at(a), q = at(b); d.dim(p[0], p[1], q[0], q[1], -off * s, fr(b - a) + (o.est?.[w.i] || '')) }; D(0, w.l, ops.length ? 13 : 7); if (ops.length) { let x = 0; for (const q of ops) { const a = q.p - q.l / 2; if (a - x > 1) D(x, a, 6); D(a, q.p + q.l / 2, 6); x = q.p + q.l / 2 } if (w.l - x > 1) D(x, w.l, 6) } }
    const c = r.pts.reduce((a, p) => [a[0] + p[0] / r.pts.length, a[1] + p[1] / r.pts.length], [0, 0]); d.text(c[0], c[1], `${fr(Math.abs(area(r.pts)) / 1e6, 2)} m²`, 3.2, { b: 1, c: '#767c82' });
  }
  if (o.sel?.k === 'it') { const it = r.it.find(q => q.id === o.sel.id), s = it && itSize(it, P); if (s) for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const p = rotP(dx * s[0] / 2, dy * s[1] / 2, it.r || 0, [it.x, it.y]), u = rotP(dx, dy, it.r || 0, [0, 0]); let b = 1e9; for (const w of W) { const den = u[0] * w.u[1] - u[1] * w.u[0]; if (Math.abs(den) < 1e-6) continue; const ex = w.a[0] - p[0], ey = w.a[1] - p[1], k = (ex * w.u[1] - ey * w.u[0]) / den, m = (ex * u[1] - ey * u[0]) / den; if (k > 1 && m >= -1 && m <= w.l + 1) b = Math.min(b, k) } if (b < 1e9 && b > 5) d.dim(p[0], p[1], p[0] + u[0] * b, p[1] + u[1] * b, 0, fr(b)) } }
  return d;
}

