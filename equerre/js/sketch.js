// Croquis : canevas infini vectoriel, unités en mm, calques, pinceaux sensibles à la pression
// t : moteur (grain, var, flat, nib, soft, wash, fill, pat, spl, tip, glow, smear) ; k : effet de la pression sur la taille
const BR = {
  crayon: { n: 'Crayon à papier', g: 'De base', w: 2.4, o: .85, t: 'grain', k: .5 }, stylo: { n: 'Crayon technique', g: 'De base', w: 2.4, o: 1, t: 'var', k: .35 }, plume: { n: 'Plume calligraphique', g: 'De base', w: 9, o: 1, t: 'nib', an: -45 }, pinceau: { n: 'Pinceau encre', g: 'De base', w: 14, o: 1, t: 'var', k: .92 }, feutre: { n: 'Feutre', g: 'De base', w: 22, o: .45, t: 'flat', m: 1 }, biseau: { n: 'Marqueur biseauté', g: 'De base', w: 24, o: .5, t: 'nib', an: -30, m: 1 }, aero: { n: 'Aérographe', g: 'De base', w: 60, o: .3, t: 'soft', k: .3 }, aquarelle: { n: 'Aquarelle', g: 'De base', w: 40, o: .35, t: 'wash', m: 1 }, gomme: { n: 'Gomme dure', g: 'De base', w: 24, o: 1, t: 'var', k: .3, e: 1 }, gommed: { n: 'Gomme douce', g: 'De base', w: 50, o: .6, t: 'soft', k: .3, e: 1 },
  tech1: { n: 'Trait fin 0,2', g: 'Concepteur', w: 1, o: 1, t: 'flat' }, tech2: { n: 'Trait moyen 0,5', g: 'Concepteur', w: 2, o: 1, t: 'flat' }, tech3: { n: 'Trait fort 0,8', g: 'Concepteur', w: 3.6, o: 1, t: 'flat' }, axe: { n: 'Trait d’axe', g: 'Concepteur', w: 1.4, o: 1, t: 'flat', da: [14, 4, 2, 4] }, cache: { n: 'Trait caché', g: 'Concepteur', w: 1.6, o: 1, t: 'flat', da: [6, 4] }, ombre: { n: 'Feutre d’ombre', g: 'Concepteur', w: 46, o: .16, t: 'flat', m: 1 }, aplat: { n: 'Aplat au lasso', g: 'Concepteur', w: 2, o: .6, t: 'fill' },
  fusain: { n: 'Fusain', g: 'Artiste', w: 18, o: .7, t: 'grain', k: .4, r: 1 }, pastel: { n: 'Pastel sec', g: 'Artiste', w: 34, o: .8, t: 'grain', k: .15, r: 1, sp: .1 }, sanguine: { n: 'Crayon gras', g: 'Artiste', w: 6, o: .9, t: 'grain', k: .6, r: 1 }, huile: { n: 'Brosse à poils', g: 'Artiste', w: 34, o: .9, t: 'tip', tip: 'poils', sp: .02, k: .3, fo: 1 }, eventail: { n: 'Éventail sec', g: 'Artiste', w: 60, o: .6, t: 'tip', tip: 'sec', sp: .02, k: .2, fo: 1 },
  tpoints: { n: 'Trame de points', g: 'Demi-teinte', w: 60, o: 1, t: 'pat', pt: 'points' }, tgros: { n: 'Gros points', g: 'Demi-teinte', w: 60, o: 1, t: 'pat', pt: 'gros' }, tcarre: { n: 'Quadrillage', g: 'Demi-teinte', w: 60, o: 1, t: 'pat', pt: 'carre' }, tcroix: { n: 'Hachures croisées', g: 'Demi-teinte', w: 60, o: 1, t: 'pat', pt: 'croix' }, thach: { n: 'Hachures', g: 'Demi-teinte', w: 60, o: 1, t: 'pat', pt: 'hach' }, tnid: { n: 'Nid d’abeille', g: 'Demi-teinte', w: 60, o: 1, t: 'pat', pt: 'nid' },
  bois: { n: 'Veinage bois', g: 'Texture', w: 70, o: .8, t: 'pat', pt: 'bois' }, beton: { n: 'Béton', g: 'Texture', w: 70, o: .7, t: 'pat', pt: 'beton' }, brique: { n: 'Brique', g: 'Texture', w: 90, o: .9, t: 'pat', pt: 'brique' }, tissu: { n: 'Tissage', g: 'Texture', w: 70, o: .8, t: 'pat', pt: 'tissu' }, eponge: { n: 'Éponge', g: 'Texture', w: 50, o: .7, t: 'tip', tip: 'eponge', sp: .3, k: .3, ra: 1 },
  feuille: { n: 'Feuillage', g: 'Forme', w: 34, o: .85, t: 'tip', tip: 'feuille', sp: .45, k: .4, ra: 1, sc: .6 }, herbe: { n: 'Herbe', g: 'Forme', w: 40, o: .9, t: 'tip', tip: 'herbe', sp: .3, k: .3, sc: .15 }, etoile: { n: 'Étoiles', g: 'Forme', w: 24, o: 1, t: 'tip', tip: 'etoile', sp: 1, k: .5, ra: 1, sc: .5 }, chaine: { n: 'Pointillé rond', g: 'Forme', w: 8, o: 1, t: 'tip', tip: 'rond', sp: 1.8, k: 0 },
  proj: { n: 'Projection fine', g: 'Projeter', w: 60, o: .9, t: 'spl', d: 5, z: .05 }, eclab: { n: 'Éclaboussure', g: 'Projeter', w: 90, o: 1, t: 'spl', d: 3, z: .16 }, spray: { n: 'Bombe', g: 'Projeter', w: 70, o: .5, t: 'spl', d: 16, z: .025 },
  neon: { n: 'Néon', g: 'Luisance', w: 6, o: 1, t: 'glow' }, halo: { n: 'Halo', g: 'Luisance', w: 70, o: .35, t: 'soft', bl: 'screen' },
  doigt: { n: 'Estompe', g: 'Étaler', w: 34, o: .7, t: 'smear' }, doigt2: { n: 'Estompe large', g: 'Étaler', w: 80, o: .5, t: 'smear' }
};
const BCAT = ['De base', 'Concepteur', 'Artiste', 'Demi-teinte', 'Texture', 'Forme', 'Projeter', 'Luisance', 'Étaler'];
const PALS = {
  'Bois et matières': ['#f4f3ef', '#e3cb9f', '#e2b879', '#d9ab7c', '#c99f6b', '#a97c4b', '#7a5236', '#4c3223', '#c9c8c3', '#8f9294', '#5b5f63', '#2b2b2d'],
  'Teintes murales': ['#f3ede2', '#e6d8c6', '#d9bfa6', '#b9593b', '#8f3f2c', '#8c9f86', '#56705c', '#c7d3d4', '#7d9aa5', '#27405f', '#e9c46a', '#3a3d42'],
  'Gris de feutre': ['#ffffff', '#eceded', '#d9dbdc', '#c2c5c7', '#a3a7aa', '#85898d', '#6b7074', '#54585c', '#3e4245', '#2a2d2f', '#1c1d1f', '#000000'],
  'Jaunes et oranges': ['#fff3b0', '#ffe45c', '#ffd500', '#f2b632', '#f59f00', '#e8772e', '#d9601a', '#b5490f', '#ffd9b0', '#c9a227', '#8a6d0b', '#5c4706'],
  'Rouges et roses': ['#ffd6dc', '#f7a1b0', '#e8657f', '#d6304c', '#c4301c', '#9c1c1c', '#6d1216', '#d98aa0', '#b0406e', '#7d2350', '#f2b8c6', '#ff5a4f'],
  'Bleus et violets': ['#d3e6f5', '#93c1e4', '#4f97d1', '#2f6fb3', '#1d4f91', '#1d3a5f', '#10233c', '#c9bfe6', '#9a86cc', '#6a4a8c', '#472c66', '#5ec5d6'],
  'Verts': ['#dcebc7', '#b3d18a', '#86b04e', '#5d8a3a', '#3f6b2c', '#26461d', '#bfe3d6', '#6fbfa5', '#1f7a72', '#13524d', '#a7b53c', '#6b7424']
};
const GUIDES = { non: 'Aucun', carreaux: 'Quadrillage', points: 'Points', iso: 'Isométrique', p1: 'Perspective, 1 point', p2: 'Perspective, 2 points' };

const Sketch = (() => {
  let cv, cx, W = 1, H = 1, dpr = 1, doc = null, caches = [], dirty = true, raf = 0, cur = null, onChange = () => { }, imgEl = {};
  const v = { x: 0, y: 0, k: 1, r: 0 };                                          // écran = R(r)·k·(monde - (x,y))
  const T = { tool: 'crayon', col: '#1c1d1f', set: {}, stab: .35, sym: '', sa: 65, sn: 6, sm: true, ruler: null, sel0: 'lasso', assist: false, finger: 'auto', penSeen: false, sc: null, sel: null };
  const S = t => T.set[t] ||= { w: BR[t]?.w || 2.4, o: BR[t]?.o ?? 1, x: {} };
  const hist = { u: [], r: [] };
  const snap = () => ({ a: doc.act, l: doc.layers.map(l => ({ ...l, o: l.o.slice() })) });
  const L = () => doc.layers[doc.act];
  function push() { hist.u.push(snap()); if (hist.u.length > 120) hist.u.shift(); hist.r = [] }
  function restore(from, to) { if (!from.length) return toast('Rien à ' + (from === hist.u ? 'annuler' : 'rétablir')); to.push(snap()); const s = from.pop(); doc.layers = s.l; doc.act = Math.min(s.a, s.l.length - 1); T.sel = null; all(); changed() }
  function changed() { onChange(); api.onStroke?.() }
  function all() { dirty = true; req() }
  function req() { raf ||= requestAnimationFrame(paint) }
  const toW = (sx, sy) => { const c = Math.cos(-v.r), s = Math.sin(-v.r); return [(sx * c - sy * s) / v.k + v.x, (sx * s + sy * c) / v.k + v.y] };
  const toS = (x, y) => { const c = Math.cos(v.r), s = Math.sin(v.r), a = (x - v.x) * v.k, b = (y - v.y) * v.k; return [a * c - b * s, a * s + b * c] };
  const setT = (g, q = dpr) => { const c = Math.cos(v.r) * v.k * q, s = Math.sin(v.r) * v.k * q; g.setTransform(c, s, -s, c, -(v.x * c - v.y * s), -(v.x * s + v.y * c)) };

  // ----- textures -----
  const grain = (() => { const m = {}; return (col, rough) => { const k = col + rough; if (m[k]) return m[k]; const n = 64, c = document.createElement('canvas'); c.width = c.height = n * 4; const g = c.getContext('2d'); g.fillStyle = col; let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let f = 0; f < 4; f++) for (let i = 0; i < (rough ? 420 : 620); i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * n * .47, z = rough ? 1 + rnd() * 3.4 : 1 + rnd() * 2; g.globalAlpha = (.25 + rnd() * .6) * (1 - (r / (n * .5)) ** 3); g.fillRect(f * n + n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r, z, z) } if (Object.keys(m).length > 40) for (const q in m) { delete m[q]; break } return m[k] = c } })();
  const soft = (() => { const m = {}; return col => { if (m[col]) return m[col]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, col); q.addColorStop(.5, col + '66'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return m[col] = c } })();

  // germe stable : un trait se redessine toujours pareil
  const seed = o => { let s = Math.abs(Math.round(o.p[0] * 131 + o.p[1] * 71 + o.p.length)) % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647 };
  const pats = {};
  function pattern(g, o) {
    const b = B_(o), k = b.pt + o.c; let c = pats[k];
    if (!c) {
      c = pats[k] = document.createElement('canvas'); const n = c.width = c.height = 48, q = c.getContext('2d'); q.fillStyle = q.strokeStyle = o.c; q.lineWidth = 2; const L = (...a) => { q.beginPath(); for (let i = 0; i < a.length; i += 4) { q.moveTo(a[i], a[i + 1]); q.lineTo(a[i + 2], a[i + 3]) } q.stroke() }, D = (x, y, r) => { q.beginPath(); q.arc(x, y, r, 0, 7); q.fill() }; let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
      ({
        points: () => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) D(x * 12 + (y % 2 ? 6 : 0) + 3, y * 12 + 6, 2.2) }, gros: () => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) D(x * 24 + (y ? 18 : 6), y * 24 + 12, 7) }, carre: () => { for (let i = 0; i < 4; i++) L(i * 12 + 1, 0, i * 12 + 1, n, 0, i * 12 + 1, n, i * 12 + 1) },
        croix: () => { for (let i = -4; i < 8; i++) L(i * 12, 0, i * 12 + n, n, i * 12 + n, 0, i * 12, n) }, hach: () => { for (let i = -4; i < 8; i++) L(i * 12, n, i * 12 + n, 0) }, nid: () => { for (const [x, y] of [[12, 12], [36, 36]]) { q.beginPath(); for (let i = 0; i < 7; i++) q.lineTo(x + 13 * Math.cos(i * Math.PI / 3), y + 12 * Math.sin(i * Math.PI / 3)); q.stroke() } },
        bois: () => { q.lineWidth = 1; for (let i = 0; i < 9; i++) { const y = i * 5.33 + 2, a = 1 + rnd() * 2; q.globalAlpha = .3 + rnd() * .6; q.beginPath(); q.moveTo(0, y); q.bezierCurveTo(16, y - a, 32, y + a, 48, y); q.stroke() } }, beton: () => { for (let i = 0; i < 260; i++) { q.globalAlpha = rnd() * .7; q.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 2, 1 + rnd() * 2) } },
        brique: () => L(0, 1, n, 1, 0, 25, n, 25, 12, 1, 12, 25, 36, 25, 36, 49), tissu: () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { q.globalAlpha = .85; (i + j) % 2 ? q.fillRect(i * 12 + 1, j * 12 + 3, 10, 6) : q.fillRect(i * 12 + 3, j * 12 + 1, 6, 10) } }
      })[b.pt]();
    }
    const p = g.createPattern(c, 'repeat'), z = o.w / 60 * .9; p.setTransform(new DOMMatrix([z, 0, 0, z, 0, 0])); return p;
  }
  const tipC = {};
  function tipOf(b, col) {
    const k = b.tip + col; if (tipC[k]) return tipC[k]; const c = tipC[k] = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.fillStyle = q.strokeStyle = col; let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    ({
      poils: () => { for (let i = 0; i < 46; i++) { q.globalAlpha = .2 + rnd() * .8; q.beginPath(); q.arc(32 + (rnd() - .5) * 8, 3 + i * 1.28, .7 + rnd() * 1.1, 0, 7); q.fill() } }, sec: () => { for (let i = 0; i < 22; i++) { q.globalAlpha = .2 + rnd() * .7; q.fillRect(31, 2 + rnd() * 60, 2, 1.4) } }, eponge: () => { for (let i = 0; i < 90; i++) { const a = rnd() * 7, r = Math.sqrt(rnd()) * 28; q.globalAlpha = rnd(); q.beginPath(); q.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 1 + rnd() * 3, 0, 7); q.fill() } },
      feuille: () => { q.beginPath(); q.moveTo(4, 32); q.quadraticCurveTo(30, 6, 60, 32); q.quadraticCurveTo(30, 58, 4, 32); q.fill() }, herbe: () => { for (let i = 0; i < 7; i++) { const x = 14 + i * 6, d = (i - 3) * 4; q.beginPath(); q.moveTo(x - 1.5, 62); q.quadraticCurveTo(x, 34, x + d, 4 + Math.abs(d)); q.quadraticCurveTo(x + 3, 36, x + 2, 62); q.fill() } }, etoile: () => { q.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 30, a = i * Math.PI / 5 - Math.PI / 2; q.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a)) } q.fill() }, rond: () => { q.beginPath(); q.arc(32, 32, 31, 0, 7); q.fill() }
    })[b.tip](); return c;
  }
  function along(o, sp, f) { const q = fine(o.p, Math.max(4 / v.k, o.w * .2)); let left = 0; if (q.length < 2) return f(...q[0], 0); for (let i = 0; i < q.length - 1; i++) { const A = q[i], B = q[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]); while (left <= l) { const t = l ? left / l : 0, p = A[2] + (B[2] - A[2]) * t; f(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, p, a); left += Math.max(wid(o, p) * sp, .5 / v.k) } left -= l } }
  function tips(g, o, b) { const im = tipOf(b, o.c), R0 = seed(o); along(o, b.sp || .3, (x, y, p, a) => { const w = wid(o, p) * (1 - (b.ra ? R0() * .4 : 0)), j = (b.sc || 0) * o.w; g.save(); g.translate(x + (R0() - .5) * 2 * j, y + (R0() - .5) * 2 * j); g.rotate(b.ra ? R0() * 6.28 : b.fo ? a : 0); if (b.ra) g.globalAlpha *= .6 + R0() * .4; g.drawImage(im, -w / 2, -w / 2, w, w); g.restore() }) }
  function splat(g, o, b) { const R0 = seed(o); g.beginPath(); along(o, .22, (x, y, p) => { for (let i = 0; i < b.d; i++) { const a = R0() * 6.283, r = R0() ** .7 * o.w / 2, z = o.w * b.z * (.25 + R0() ** 3 * 1.6) * (.5 + p / 100); const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; g.moveTo(X + z, Y); g.arc(X, Y, z, 0, 6.2832) } }); g.fill() }
  let smc; function smear(g, o) {                                                 // déplace les pixels déjà posés sur le calque
    const T0 = g.getTransform(), k = Math.hypot(T0.a, T0.b), d = Math.min(400, Math.ceil(o.w * k)); if (d < 2) return; smc ||= document.createElement('canvas'); if (smc.width !== d) smc.width = smc.height = d; const s = smc.getContext('2d'); let L = null;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = o.o; along(o, .1, (x, y) => { const q = T0.transformPoint({ x, y }); if (L) { s.globalCompositeOperation = 'copy'; s.drawImage(g.canvas, L.x - d / 2, L.y - d / 2, d, d, 0, 0, d, d); s.globalCompositeOperation = 'destination-in'; s.beginPath(); const h = s.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2); h.addColorStop(.4, '#000'); h.addColorStop(1, '#0000'); s.fillStyle = h; s.fillRect(0, 0, d, d); g.drawImage(smc, q.x - d / 2, q.y - d / 2) } L = q });
  }

  // ----- géométrie d'un trait -----
  function fine(p, step) {                                                       // Catmull-Rom sur [x,y,pression…]
    const n = p.length / 3, o = []; if (n < 3) { for (let i = 0; i < n; i++) o.push([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]); return o }
    const at = i => { i = clamp(i, 0, n - 1) * 3; return [p[i], p[i + 1], p[i + 2]] };
    for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), m = clamp(Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step), 1, 24); for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); o.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]) } }
    o.push(at(n - 1)); return o;
  }
  const B_ = o => o.x ? { ...BR[o.b], ...o.x } : BR[o.b];
  const wid = (o, p) => { const b = B_(o); return Math.max(.05, o.w * (1 - (b.k || 0) + (b.k || 0) * 1.35 * p / 100)) };
  function outline(o, step) {                                                    // liste de polygones (tous dans le même sens)
    const q = fine(o.p, step), out = []; const nib = B_(o).t === 'nib';
    if (nib) { const a = B_(o).an * Math.PI / 180, dx = Math.cos(a) * o.w / 2, dy = Math.sin(a) * o.w / 2; for (let i = 0; i < q.length - 1; i++) { const A = q[i], B = q[i + 1], f = 1; let P = [[A[0] - dx, A[1] - dy], [B[0] - dx, B[1] - dy], [B[0] + dx, B[1] + dy], [A[0] + dx, A[1] + dy]]; const ar = (B[0] - A[0]) * dy - (B[1] - A[1]) * dx; if (ar < 0) P.reverse(); out.push(P) } return out }
    q.forEach((A, i) => { const r = wid(o, A[2]) / 2; out.push({ x: A[0], y: A[1], r }); const B = q[i + 1]; if (B) { const l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l > .001) { const nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l, s = wid(o, B[2]) / 2; out.push([[A[0] - nx * r, A[1] - ny * r], [B[0] - nx * s, B[1] - ny * s], [B[0] + nx * s, B[1] + ny * s], [A[0] + nx * r, A[1] + ny * r]]) } } });
    return out;
  }
  function path(o, step) { const P = new Path2D(); for (const q of outline(o, step)) if (q.r) { P.moveTo(q.x + q.r, q.y); P.arc(q.x, q.y, q.r, 0, 6.2832) } else { P.moveTo(...q[0]); for (let i = 1; i < q.length; i++) P.lineTo(...q[i]); P.closePath() } return P }
  const mid = (o) => { const P = new Path2D(), p = o.p, n = p.length / 3; P.moveTo(p[0], p[1]); if (n === 1) P.lineTo(p[0] + .01, p[1]); for (let i = 1; i < n - 1; i++) P.quadraticCurveTo(p[i * 3], p[i * 3 + 1], (p[i * 3] + p[i * 3 + 3]) / 2, (p[i * 3 + 1] + p[i * 3 + 4]) / 2); if (n > 1) P.lineTo(p[n * 3 - 3], p[n * 3 - 2]); return P };
  function stamps(g, o, spr, sp, al, k) {
    const q = fine(o.p, Math.max(4 / v.k, o.w * .2)), n = 64; let left = 0, idx = 0;
    const put = (x, y, p) => { const w = wid(o, p) * k, f = spr.width > n ? (idx * 7 % 4) * n : 0; g.globalAlpha = Math.min(1, al * (.25 + .9 * p / 100)); g.drawImage(spr, f, 0, n, n, x - w / 2, y - w / 2, w, w); idx++ };
    if (q.length < 2) return put(...q[0]);
    for (let i = 0; i < q.length - 1; i++) { const A = q[i], B = q[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]); while (left <= l) { const t = l ? left / l : 0, p = A[2] + (B[2] - A[2]) * t; put(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, p); left += Math.max(wid(o, p) * sp, .35 / v.k) } left -= l }
  }
  const arrow = o => { const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), l = Math.max(o.w * 5, 6 / 1); return [[o.x2 - l * Math.cos(a - .45), o.y2 - l * Math.sin(a - .45)], [o.x2, o.y2], [o.x2 - l * Math.cos(a + .45), o.y2 - l * Math.sin(a + .45)]] };
  const len = o => fr(Math.hypot(o.x2 - o.x1, o.y2 - o.y1) * (doc.ech || 1)) + ' mm';
  function draw(g, o) {
    g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = o.c; g.globalAlpha = o.o ?? 1; g.lineWidth = o.w;
    if (o.t === 's') {
      const b = B_(o), st = Math.max(3 / v.k, o.w * .12); if (b.bl) g.globalCompositeOperation = b.bl; if (b.e) g.globalCompositeOperation = 'destination-out'; else if (b.m) g.globalCompositeOperation = 'multiply';
      if (b.t === 'var' || b.t === 'nib') g.fill(path(o, st)); else if (b.t === 'flat') { if (b.da) { g.lineCap = 'butt'; g.setLineDash(b.da.map(q => q * o.w * .8)) } g.stroke(mid(o)) } else if (b.t === 'fill') { const m = mid(o); m.closePath(); g.fill(m) }
      else if (b.t === 'wash') { const m = mid(o); g.globalAlpha *= .45; for (const k of [1, .86, .62]) { g.lineWidth = o.w * k; g.stroke(m) } }
      else if (b.t === 'grain') stamps(g, o, grain(o.c, b.r ? 1 : 0), b.sp || (b.r ? .16 : .22), o.o * (b.r ? .55 : .8), 1.25);
      else if (b.t === 'pat') { g.strokeStyle = pattern(g, o); g.stroke(mid(o)) } else if (b.t === 'spl') splat(g, o, b); else if (b.t === 'tip') tips(g, o, b); else if (b.t === 'smear') smear(g, o);
      else if (b.t === 'glow') { const m = mid(o); for (const [k, a] of [[6, .08], [4, .12], [2.4, .25], [1.3, .9]]) { g.lineWidth = o.w * k; g.globalAlpha = o.o * a; g.stroke(m) } g.strokeStyle = '#fff'; g.lineWidth = o.w * .55; g.globalAlpha = o.o; g.stroke(m) }
      else stamps(g, o, soft(o.c), b.sp || .12, o.o * .35, 1);
    } else if (o.t === 'line' || o.t === 'arr') { g.beginPath(); g.moveTo(o.x1, o.y1); g.lineTo(o.x2, o.y2); g.stroke(); if (o.t === 'arr') { g.beginPath(); arrow(o).forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke() } }
    else if (o.t === 'poly') { g.beginPath(); o.p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (o.z) g.closePath(); if (o.f) { g.globalAlpha *= .3; g.fill(); g.globalAlpha = o.o } g.stroke() }
    else if (o.t === 'reg') { g.beginPath(); o.g.forEach(r => { for (let i = 0; i < r.length; i += 2) i ? g.lineTo(r[i], r[i + 1]) : g.moveTo(r[0], r[1]); g.closePath() }); g.fill('evenodd'); if (o.o === 1) g.stroke() }
    else if (o.t === 'dim') { const s = o.s, a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1); g.lineWidth = s * .07; g.beginPath(); g.moveTo(o.x1, o.y1); g.lineTo(o.x2, o.y2); for (const [x, y] of [[o.x1, o.y1], [o.x2, o.y2]]) { g.moveTo(x - Math.sin(a) * s * .5, y + Math.cos(a) * s * .5); g.lineTo(x + Math.sin(a) * s * .5, y - Math.cos(a) * s * .5) } g.stroke(); let r = a; if (r > 1.5709) r -= Math.PI; if (r <= -1.5707) r += Math.PI; g.translate((o.x1 + o.x2) / 2, (o.y1 + o.y2) / 2); g.rotate(r); g.font = `600 ${s}px Barlow, Helvetica, sans-serif`; g.textAlign = 'center'; g.fillText(o.txt || len(o), 0, -s * .3) }
    else if (o.t === 'text') { g.translate(o.x, o.y); g.rotate(o.r || 0); g.font = `500 ${o.s}px Barlow, Helvetica, sans-serif`; o.txt.split('\n').forEach((l, i) => g.fillText(l, 0, i * o.s * 1.2)) }
    else if (o.t === 'img') { const e = image(o.i); g.translate(o.x, o.y); g.rotate(o.r || 0); if (e) g.drawImage(e, 0, 0, o.w, o.h); else { g.globalAlpha = .2; g.fillRect(0, 0, o.w, o.h) } }
    g.restore();
  }
  function image(id) { const d = doc.imgs?.[id]; if (!d) return null; let e = imgEl[id]; if (!e) { e = imgEl[id] = new Image(); e.onload = () => { e.ok = 1; all() }; e.src = d.src || '/_blob/' + d.as } return e.ok ? e : null }

  // ----- affichage -----
  const mk = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; return c };
  function cacheAll() { while (caches.length > doc.layers.length) caches.pop(); doc.layers.forEach((l, i) => { let c = caches[i]; if (!c || c.width !== cv.width || c.height !== cv.height) c = caches[i] = mk(); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); if (l.vis === false) return; setT(g); const vb = view(); for (const o of l.o) if (hit(bounds(o), vb)) draw(g, o) }); base = { ...v } }
  let base = { ...v };
  const view = () => { const q = [[0, 0], [W, 0], [W, H], [0, H]].map(p => toW(...p)); return bb(q) };
  const hit = (a, b) => a.x1 >= b.x0 && a.x0 <= b.x1 && a.y1 >= b.y0 && a.y0 <= b.y1;
  function bounds(o) { if (o._b) return o._b; let q; if (o.t === 's') { q = { x0: 1e12, y0: 1e12, x1: -1e12, y1: -1e12 }; for (let i = 0; i < o.p.length; i += 3) { q.x0 = Math.min(q.x0, o.p[i]); q.x1 = Math.max(q.x1, o.p[i]); q.y0 = Math.min(q.y0, o.p[i + 1]); q.y1 = Math.max(q.y1, o.p[i + 1]) } } else if (o.t === 'poly') q = bb(o.p); else if (o.t === 'reg') q = o.g.flat().reduce((q, z, i) => (i % 2 ? (q.y0 = Math.min(q.y0, z), q.y1 = Math.max(q.y1, z)) : (q.x0 = Math.min(q.x0, z), q.x1 = Math.max(q.x1, z)), q), { x0: 1e12, y0: 1e12, x1: -1e12, y1: -1e12 }); else if (o.x1 !== undefined) q = bb([[o.x1, o.y1], [o.x2, o.y2]]); else { const w = o.t === 'text' ? Math.max(...o.txt.split('\n').map(l => l.length)) * o.s * .55 : o.w, h = o.t === 'text' ? o.s * 1.2 * o.txt.split('\n').length : o.h, y = o.t === 'text' ? -o.s : 0, c = Math.cos(o.r || 0), s = Math.sin(o.r || 0); q = bb([[0, y], [w, y], [w, y + h], [0, y + h]].map(p => [o.x + p[0] * c - p[1] * s, o.y + p[0] * s + p[1] * c])) } const eb = o.t === 's' && B_(o), m = eb && (eb.sc || eb.t === 'glow') ? o.w * 3.5 : (o.t === 'text' || o.t === 'img' ? 0 : o.w || 0) + (o.t === 'dim' ? o.s * 1.5 : 0) + (o.t === 'arr' ? o.w * 5 : 0); q = { x0: q.x0 - m, y0: q.y0 - m, x1: q.x1 + m, y1: q.y1 + m }; Object.defineProperty(o, '_b', { value: q, enumerable: false, configurable: true }); return q }
  function gridStep() { let s = 1; while (s * v.k < 12) s *= s.toString()[0] === '2' ? 2.5 : 2; return s }
  function guides(g) {
    const t = doc.guide; if (!t || t === 'non') return; setT(g); const b = view(), s = gridStep(), M = s * (String(s)[0] === '5' ? 2 : String(s)[0] === '2' ? 5 : 10), px = 1 / v.k; g.lineWidth = px; const col = (a) => `rgba(47,111,179,${a})`;
    if (t === 'points') { g.fillStyle = col(.55); for (let x = Math.ceil(b.x0 / s) * s; x < b.x1; x += s) for (let y = Math.ceil(b.y0 / s) * s; y < b.y1; y += s) g.fillRect(x - px, y - px, 2 * px, 2 * px) }
    else if (t === 'carreaux') for (const [q, a] of [[s, .16], [M, .38]]) { g.strokeStyle = col(a); g.beginPath(); for (let x = Math.ceil(b.x0 / q) * q; x < b.x1; x += q) { g.moveTo(x, b.y0); g.lineTo(x, b.y1) } for (let y = Math.ceil(b.y0 / q) * q; y < b.y1; y += q) { g.moveTo(b.x0, y); g.lineTo(b.x1, y) } g.stroke() }
    else if (t === 'iso') { g.strokeStyle = col(.24); g.beginPath(); const q = s * 2, k = Math.tan(Math.PI / 6), dx = q * Math.cos(Math.PI / 6); for (let x = Math.ceil(b.x0 / dx) * dx; x < b.x1; x += dx) { g.moveTo(x, b.y0); g.lineTo(x, b.y1) } const w = b.x1 - b.x0; for (const m of [k, -k]) { const c0 = b.y0 - Math.max(m * b.x0, m * b.x1), c1 = b.y1 - Math.min(m * b.x0, m * b.x1); for (let c = Math.ceil(c0 / q) * q; c < c1; c += q) { g.moveTo(b.x0, m * b.x0 + c); g.lineTo(b.x1, m * b.x1 + c) } } g.stroke() }
    else { g.strokeStyle = col(.26); const R0 = (b.x1 - b.x0 + b.y1 - b.y0) * 6; for (const p of vps()) { g.beginPath(); for (let a = 0; a < 360; a += t === 'p1' ? 7.5 : 4) { g.moveTo(p[0], p[1]); g.lineTo(p[0] + Math.cos(a * Math.PI / 180) * R0, p[1] + Math.sin(a * Math.PI / 180) * R0) } g.stroke() } const y = vps()[0][1]; g.strokeStyle = col(.8); g.beginPath(); g.moveTo(b.x0, y); g.lineTo(b.x1, y); g.stroke() }
  }
  const vps = () => { const p = doc.vp; return doc.guide === 'p1' ? [[p.x, p.y]] : [[p.x - p.d, p.y], [p.x + p.d, p.y]] };
  let moving = false;
  function paint() {
    raf = 0; if (!doc || !cv.width) return; if (dirty && !moving) { cacheAll(); dirty = false }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.fillStyle = doc.bg || '#fff'; cx.fillRect(0, 0, cv.width, cv.height); guides(cx);
    doc.layers.forEach((l, i) => {
      if (l.vis === false || !caches[i]) return; cx.save();
      if (cur?.st && i === doc.act && !moving && (l.op ?? 1) === 1 && (!l.bm || l.bm === 'source-over')) {     // chemin rapide : trait en cours posé directement, avec un peu d'avance sur le stylet
        const B = B_(cur.st); if (!B.e && !B.m && !B.bl && B.t !== 'smear') { cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(caches[i], 0, 0); setT(cx); let L_ = cur.o || [cur.st]; if (cur.lead && !cur.shape && !cur.ru && cur.dir === undefined && L_.length === 1) L_ = [{ ...cur.st, p: cur.st.p.concat(cur.lead) }]; for (const o of L_) draw(cx, o); cx.restore(); return }
      } cx.globalAlpha = l.op ?? 1; cx.globalCompositeOperation = l.bm || 'source-over'; let src = caches[i];
      if (cur?.o && i === doc.act && !cur.sel) { src = scratch(); const g = src.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, src.width, src.height); g.drawImage(caches[i], 0, 0); setT(g); for (const o of cur.o) draw(g, o) }
      if (moving) { const a = v.r - base.r, k = v.k / base.k, c = Math.cos(a) * k, s = Math.sin(a) * k, o = toS(base.x, base.y); cx.setTransform(c, s, -s, c, o[0] * dpr, o[1] * dpr) } else cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.drawImage(src, 0, 0); cx.restore();
    });
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (T.sym && T.sc) {
      setT(cx); cx.strokeStyle = 'rgba(196,48,28,.6)'; cx.lineWidth = 1.2 / v.k; cx.setLineDash([8 / v.k, 6 / v.k]); cx.beginPath(); const z = 1e5; for (const a of axes()) { const c = Math.cos(a) * z, s = Math.sin(a) * z; cx.moveTo(T.sc[0] - c, T.sc[1] - s); cx.lineTo(T.sc[0] + c, T.sc[1] + s) } cx.stroke(); cx.setLineDash([]);
      knob(T.sc, '#c4301c'); if (T.sym === 'i') knob(symH(), '#c4301c');
    }
    if (T.ruler) drawRuler();
    if (cur?.lasso) { setT(cx); cx.strokeStyle = '#2f6fb3'; cx.lineWidth = 1.5 / v.k; cx.setLineDash([6 / v.k, 4 / v.k]); cx.beginPath(); cur.lasso.forEach((q, i) => i ? cx.lineTo(...q) : cx.moveTo(...q)); cx.stroke(); cx.setLineDash([]) }
    if (T.sel) selBox();
    if (cur?.tip) { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.font = '600 14px Barlow, sans-serif'; const w = cx.measureText(cur.tip[2]).width + 16; cx.fillStyle = '#17273a'; cx.fillRect(cur.tip[0] + 16, cur.tip[1] - 40, w, 26); cx.fillStyle = '#fff'; cx.fillText(cur.tip[2], cur.tip[0] + 24, cur.tip[1] - 22) }
    scaleBar();
  }
  let scr; const scratch = () => { if (!scr || scr.width !== cv.width || scr.height !== cv.height) scr = mk(); return scr };
  function scaleBar() { const e = $('#skscale'); if (!e) return; const s = gridStep() * 5, l = s * (doc.ech || 1); e.style.width = s * v.k + 'px'; const t = l >= 1000 ? fr(l / 1000, 2) + ' m' : l >= 10 ? fr(l / 10, 1) + ' cm' : fr(l, 1) + ' mm'; if (e.textContent !== t) e.textContent = t; const z = $('#skzoom'); if (z) z.textContent = Math.round(v.k * 100) + ' %' }

  const knob = (p, c) => { cx.beginPath(); cx.arc(p[0], p[1], 9 / v.k, 0, 6.3); cx.fillStyle = '#ffffffe6'; cx.strokeStyle = c; cx.lineWidth = 2 / v.k; cx.fill(); cx.stroke() };
  const axes = () => T.sym === 'v' ? [Math.PI / 2] : T.sym === 'h' ? [0] : T.sym === 'i' ? [T.sa * Math.PI / 180] : Array.from({ length: T.sn }, (_, i) => T.sm ? i * Math.PI / T.sn : i * 2 * Math.PI / T.sn);
  const symH = () => { const a = T.sa * Math.PI / 180, d = 130 / v.k; return [T.sc[0] + Math.cos(a) * d, T.sc[1] + Math.sin(a) * d] };

  // ----- règles : droite, courbe, ellipse -----
  function rulerPath(r = T.ruler) {
    const [a, b, c] = r.p, o = [];
    if (r.t === 'd') return [a, b];
    if (r.t === 'c') { const m = [2 * c[0] - (a[0] + b[0]) / 2, 2 * c[1] - (a[1] + b[1]) / 2]; for (let i = 0; i <= 120; i++) { const t = i / 120, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]) } return o }
    const an = Math.atan2(b[1] - a[1], b[0] - a[0]), rx = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.max(1 / v.k, Math.abs(-(c[0] - a[0]) * Math.sin(an) + (c[1] - a[1]) * Math.cos(an))); for (let i = 0; i <= 180; i++) { const t = i * Math.PI / 90, x = Math.cos(t) * rx, y = Math.sin(t) * ry; o.push([a[0] + x * Math.cos(an) - y * Math.sin(an), a[1] + x * Math.sin(an) + y * Math.cos(an)]) } return o;
  }
  function onRuler(w) { const q = rulerPath(); let best = null, bd = 1e18; for (let i = 0; i < q.length - 1; i++) { const A = q[i], B = q[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], l = dx * dx + dy * dy || 1; let t = ((w[0] - A[0]) * dx + (w[1] - A[1]) * dy) / l; if (T.ruler.t !== 'd') t = clamp(t, 0, 1); const P = [A[0] + dx * t, A[1] + dy * t], d = Math.hypot(P[0] - w[0], P[1] - w[1]); if (d < bd) { bd = d; best = P } } return best }
  const rulerMove = () => { const [a, b, c] = T.ruler.p; if (T.ruler.t === 'e') return a; const m = T.ruler.t === 'c' ? c : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = 46 / v.k; return [m[0] - (b[1] - a[1]) / l * d, m[1] + (b[0] - a[0]) / l * d] };
  function drawRuler() {
    const q = rulerPath(), r = T.ruler; setT(cx); cx.save(); cx.lineCap = 'butt'; cx.lineJoin = 'round'; cx.beginPath(); q.forEach((p, i) => i ? cx.lineTo(...p) : cx.moveTo(...p));
    if (r.t !== 'e') { cx.save(); cx.strokeStyle = 'rgba(29,58,95,.10)'; const l = Math.hypot(r.p[1][0] - r.p[0][0], r.p[1][1] - r.p[0][1]) || 1, n = [-(r.p[1][1] - r.p[0][1]) / l * 22 / v.k, (r.p[1][0] - r.p[0][0]) / l * 22 / v.k]; cx.translate(...n); cx.lineWidth = 44 / v.k; cx.stroke(); cx.restore() } else { cx.fillStyle = 'rgba(29,58,95,.06)'; cx.fill() }
    cx.beginPath(); q.forEach((p, i) => i ? cx.lineTo(...p) : cx.moveTo(...p)); cx.strokeStyle = '#1d4f91'; cx.lineWidth = 1.6 / v.k; cx.stroke();
    if (r.t === 'd') { const [a, b] = r.p, l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = gridStep(), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; cx.beginPath(); for (let i = 0, d = 0; d <= l && i < 900; i++, d = i * s) { const h = (i % 10 ? i % 5 ? 6 : 10 : 15) / v.k; cx.moveTo(a[0] + u[0] * d, a[1] + u[1] * d); cx.lineTo(a[0] + u[0] * d - u[1] * h, a[1] + u[1] * d + u[0] * h) } cx.lineWidth = 1 / v.k; cx.stroke(); const m = toS((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); let deg = -Math.atan2(u[1], u[0]) * 180 / Math.PI; if (deg < 0) deg += 180; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#1d3a5f'; cx.font = '600 13px Barlow, sans-serif'; cx.textAlign = 'center'; cx.fillText(`${fr(l * (doc.ech || 1))} mm · ${fr(deg, 1)}°`, m[0], m[1] - 10); setT(cx) }
    r.p.forEach((p, i) => { if (!(r.t === 'e' && !i)) knob(p, '#1d4f91') }); const M = rulerMove(); knob(M, '#1d4f91'); cx.beginPath(); const h = 4 / v.k; cx.moveTo(M[0] - h, M[1]); cx.lineTo(M[0] + h, M[1]); cx.moveTo(M[0], M[1] - h); cx.lineTo(M[0], M[1] + h); cx.stroke(); cx.restore();
  }

  // ----- pot de peinture : zone fermée -> région vectorielle -----
  function flood(p, w) {
    const k = Math.min(1, 1100 / Math.max(cv.width, cv.height)), c = document.createElement('canvas'), n = c.width = Math.round(cv.width * k), m = c.height = Math.round(cv.height * k), g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = doc.bg || '#fff'; g.fillRect(0, 0, n, m); doc.layers.forEach((l, i) => { if (l.vis === false) return; g.globalAlpha = l.op ?? 1; g.globalCompositeOperation = l.bm || 'source-over'; g.drawImage(caches[i], 0, 0, n, m) });
    const d = g.getImageData(0, 0, n, m).data, x0 = Math.floor(p[0] * dpr * k), y0 = Math.floor(p[1] * dpr * k), s = (y0 * n + x0) * 4, ref = [d[s], d[s + 1], d[s + 2]], M = new Uint8Array((n + 2) * (m + 2)), W2 = n + 2, ok = i => Math.abs(d[i * 4] - ref[0]) + Math.abs(d[i * 4 + 1] - ref[1]) + Math.abs(d[i * 4 + 2] - ref[2]) < 110; const st = [y0 * n + x0]; let cnt = 0;
    while (st.length) { const i = st.pop(), x = i % n, y = (i - x) / n, j = (y + 1) * W2 + x + 1; if (M[j] || !ok(i)) continue; M[j] = 1; cnt++; if (x) st.push(i - 1); if (x < n - 1) st.push(i + 1); if (y) st.push(i - n); if (y < m - 1) st.push(i + n) }
    if (cnt < 4) return null; const E = new Map(), V = (x, y) => y * W2 + x; const add = (a, b) => { const q = E.get(a); q ? q.push(b) : E.set(a, [b]) };   // arêtes orientées autour des pixels remplis
    for (let y = 1; y <= m; y++) for (let x = 1; x <= n; x++) if (M[y * W2 + x]) { if (!M[(y - 1) * W2 + x]) add(V(x, y), V(x + 1, y)); if (!M[y * W2 + x + 1]) add(V(x + 1, y), V(x + 1, y + 1)); if (!M[(y + 1) * W2 + x]) add(V(x + 1, y + 1), V(x, y + 1)); if (!M[y * W2 + x - 1]) add(V(x, y + 1), V(x, y)) }
    const R0 = []; for (const [a] of E) while (E.get(a)?.length) { const r = []; let q = a; while (E.get(q)?.length) { r.push(q); q = E.get(q).pop() } if (r.length < 12) continue; const pts = r.map(i => [i % W2 - 1, Math.floor(i / W2) - 1]), h = pts.length >> 1, sm = rdp(pts.slice(0, h + 1), .8).slice(0, -1).concat(rdp(pts.slice(h).concat([pts[0]]), .8).slice(0, -1)); if (sm.length > 2) R0.push(sm.flatMap(q => toW(q[0] / dpr / k, q[1] / dpr / k).map(z => Math.round(z * 100) / 100))) }
    return R0.length ? { t: 'reg', g: R0, c: T.col, o: S('pot').o, w: 2 / v.k } : null;
  }
  function rdp(p, e) { if (p.length < 3) return p; const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]]; while (st.length) { const [a, b] = st.pop(), A = p[a], B = p[b], l = Math.hypot(B[0] - A[0], B[1] - A[1]); let mx = e, k = 0; for (let i = a + 1; i < b; i++) { const d = l ? Math.abs((B[0] - A[0]) * (A[1] - p[i][1]) - (A[0] - p[i][0]) * (B[1] - A[1])) / l : Math.hypot(p[i][0] - A[0], p[i][1] - A[1]); if (d > mx) { mx = d; k = i } } if (k) { keep[k] = 1; st.push([a, k], [k, b]) } } return p.filter((_, i) => keep[i]) }

  // ----- sélection -----
  const selB = () => { const b = T.sel.map(i => bounds(L().o[i])); return { x0: Math.min(...b.map(q => q.x0)), y0: Math.min(...b.map(q => q.y0)), x1: Math.max(...b.map(q => q.x1)), y1: Math.max(...b.map(q => q.y1)) } };
  const handles = () => { const b = selB(), m = 10 / v.k, r = { x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m }; return { r, c: [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]], rot: [(r.x0 + r.x1) / 2, r.y0 - 34 / v.k] } };
  function selBox() { if (!T.sel.length) return; const h = handles(); setT(cx); cx.strokeStyle = '#2f6fb3'; cx.fillStyle = '#fff'; cx.lineWidth = 1.5 / v.k; cx.strokeRect(h.r.x0, h.r.y0, h.r.x1 - h.r.x0, h.r.y1 - h.r.y0); cx.beginPath(); cx.moveTo(h.rot[0], h.r.y0); cx.lineTo(...h.rot); cx.stroke(); for (const p of [...h.c, h.rot]) { cx.beginPath(); cx.arc(p[0], p[1], 7 / v.k, 0, 6.3); cx.fill(); cx.stroke() } }
  function xf(o, f, k, a) {                                                      // applique une similitude f, facteur k, angle a
    const n = { ...o }; const r = z => Math.round(z * 100) / 100;
    if (o.t === 's') { n.p = o.p.slice(); for (let i = 0; i < n.p.length; i += 3) { const q = f(n.p[i], n.p[i + 1]); n.p[i] = r(q[0]); n.p[i + 1] = r(q[1]) } n.w = o.w * k }
    else if (o.t === 'poly') { n.p = o.p.map(q => f(...q)); n.w = o.w * k } else if (o.t === 'reg') { n.g = o.g.map(h => { const c = []; for (let i = 0; i < h.length; i += 2) { const q = f(h[i], h[i + 1]); c.push(r(q[0]), r(q[1])) } return c }); n.w = o.w * k } else if (o.x1 !== undefined) { [n.x1, n.y1] = f(o.x1, o.y1);[n.x2, n.y2] = f(o.x2, o.y2); n.w = o.w * k }
    else { [n.x, n.y] = f(o.x, o.y); n.r = (o.r || 0) + a; if (o.t === 'text') n.s = o.s * k; else { n.w = o.w * k; n.h = o.h * k } } return n;
  }
  function selApply(f, k, a, from) { const l = L(); T.sel.forEach((i, j) => l.o[i] = xf(from[j], f, k, a)) }

  // ----- saisie -----
  const ptr = new Map(); let gest = null, tapInfo = null, penT = 0;
  const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
  const curve = p => Math.pow(clamp((p - (T.p0 || 0)) / Math.max(.05, (T.p1 || 1) - (T.p0 || 0)), .01, 1), T.pg || 1);      // pression mesurée -> épaisseur
  const press = e => e.pointerType === 'pen' ? clamp(Math.round(curve(e.pressure || .02) * 100), 2, 100) : null;
  function down(e) {
    T.er = e.pointerType === 'pen' && (e.button === 2 || e.button === 5 || !!(e.buttons & 34)); if (e.button > 1 && !T.er) return; const p = loc(e); hov(); if (e.pointerType === 'pen') { T.penSeen = true; penT = Date.now(); if (cur && cur.pt === 'touch') abort(); if (ptr.size) { if (gest?.v && Date.now() - (tapInfo?.t || 0) < 600) Object.assign(v, gest.v); ptr.clear(); gest = null; tapInfo = null; if (moving) { moving = false; dirty = true } } }
    if (e.pointerType === 'touch' && (cur?.pt === 'pen' || Date.now() - penT < 220)) return;              // paume pendant le tracé au stylet
    try { cv.setPointerCapture(e.pointerId) } catch { } ptr.set(e.pointerId, p); const n = ptr.size;
    if (e.pointerType === 'touch') { if (n === 1) tapInfo = { t: Date.now(), n: 1, m: 0 }; else if (tapInfo) tapInfo.n = Math.max(tapInfo.n, n) }
    if (n === 2) { abort(); return gestStart() } if (n > 2) return;
    const pan = T.tool === 'main' || e.button === 1 || spaced || (e.pointerType === 'touch' && (T.finger === 'pan' || (T.finger === 'auto' && T.penSeen)));
    if (pan) { gest = { pan: 1, p, v: { ...v } }; moving = true; return }
    start(p, e);
  }
  function hov(p) {                                                              // rond du pinceau au survol du stylet ou de la souris
    const h = hovE ||= document.getElementById('hov'); if (!h) return; const d = p && BR[T.tool] ? clamp(S(T.tool).w, 4, 600) : 0; h.hidden = !d; if (d) { h.style.width = h.style.height = d + 'px'; h.style.transform = `translate(${p[0] - d / 2}px,${p[1] - d / 2}px)` }
  } let hovE;
  function gestStart() { const [a, b] = [...ptr.values()]; gest = { a, b, v: { ...v } }; moving = true }
  function abort() { if (cur) { cur.undo?.(); api.onDraw?.(false) } cur = null; clearTimeout(holdT); req() }
  function move(e) {
    if (!ptr.has(e.pointerId)) { if (e.pointerType !== 'touch' && !e.buttons) { hov(loc(e)); if (e.pointerType === 'pen') penT = Date.now() } return } const p = loc(e), o = ptr.get(e.pointerId); if (tapInfo && Math.hypot(p[0] - o[0], p[1] - o[1]) > 0) tapInfo.m += Math.hypot(p[0] - o[0], p[1] - o[1]); ptr.set(e.pointerId, p);
    if (gest?.pan) { const c = Math.cos(-v.r), s = Math.sin(-v.r), dx = p[0] - gest.p[0], dy = p[1] - gest.p[1]; v.x = gest.v.x - (dx * c - dy * s) / v.k; v.y = gest.v.y - (dx * s + dy * c) / v.k; return req() }
    if (gest) {
      if (ptr.size < 2) return; const [a, b] = [...ptr.values()], g = gest, d0 = [g.b[0] - g.a[0], g.b[1] - g.a[1]], d1 = [b[0] - a[0], b[1] - a[1]];
      let k = clamp(g.v.k * Math.hypot(...d1) / Math.max(1, Math.hypot(...d0)), .005, 60), r = g.v.r + Math.atan2(d1[1], d1[0]) - Math.atan2(d0[1], d0[0]); if (T.norot) r = g.v.r; const near = Math.round(r / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(r - near) < .1) r = near;
      const m0 = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2], m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], keep = { ...v }; Object.assign(v, g.v); const w = toW(...m0); v.k = k; v.r = r; v.x = v.y = 0; const w2 = toW(...m1); v.x = w[0] - w2[0]; v.y = w[1] - w2[1]; return req();
    }
    if (!cur) return; const ev = e.getCoalescedEvents?.() || []; for (const q of ev.length ? ev : [e]) cont(loc(q), q); if (cur?.pt === 'pen') penT = Date.now(); if (cur?.st) lead(e); req();
  }
  function lead(e) {                                                             // rattrape le retard du lissage et prolonge vers la position prévue
    const q = cur.raw, p = cur.lp | 0; if (!q) return; cur.lead = [+q[0].toFixed(2), +q[1].toFixed(2), p]; if (e.pointerType === 'pen' && T.stab < .6) for (const z of (e.getPredictedEvents?.() || []).slice(0, [0, 2, 4][T.pred ?? 1])) { const w = toW(...loc(z)); if (Math.hypot(w[0] - q[0], w[1] - q[1]) * v.k < [0, 40, 70][T.pred ?? 1]) cur.lead.push(+w[0].toFixed(2), +w[1].toFixed(2), Math.round(p * .8)) }
  }
  function up(e) {
    if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId);
    if (gest) { if (!ptr.size) { gest = null; moving = false; all() } else if (ptr.size === 1) { gest = { pan: 1, p: [...ptr.values()][0], v: { ...v } } } else gestStart(); if (!ptr.size && tapInfo && tapInfo.n > 1 && Date.now() - tapInfo.t < 350 && tapInfo.m < 26) tapInfo.n === 2 ? api.undo() : tapInfo.n === 3 ? api.redo() : api.onBars?.(); return }
    if (cur) end(); api.onDraw?.(false);
  }
  let spaced = false, holdT;
  function symm(o) {                                                             // copies symétriques
    if (!T.sym || !T.sc) return [o]; const [a, b] = T.sc, tr = (an, m) => (x, y) => { let X = x - a, Y = y - b; const c = Math.cos(an), s = Math.sin(an); return m ? [a + X * c + Y * s, b + X * s - Y * c] : [a + X * c - Y * s, b + X * s + Y * c] };
    const fs = []; if (T.sym !== 'r') fs.push(tr(2 * axes()[0], 1)); else for (let i = 0; i < T.sn; i++) { const t = i * 2 * Math.PI / T.sn; if (i) fs.push(tr(t)); if (T.sm) fs.push(tr(t, 1)) }
    return [o, ...fs.map(f => xf(o, f, 1, 0))];
  }
  function start(p, e) {
    let w = toW(...p); const t = T.er ? 'gomme' : T.tool, cl = (q, r = 24) => q && Math.hypot(q[0] - w[0], q[1] - w[1]) < r / v.k;
    if (T.ruler) { const r = T.ruler, i = r.p.findIndex((q, j) => !(r.t === 'e' && !j) && cl(q)); if (i >= 0) { cur = { pt: e.pointerType, rh: i }; return } if (cl(rulerMove())) { cur = { pt: e.pointerType, rm: w, p0: r.p.map(q => [...q]) }; return } }
    if (T.sym && !T.slock) { if (T.sym === 'i' && cl(symH())) { cur = { pt: e.pointerType, sr: 1 }; return } if (cl(T.sc, 18)) { cur = { pt: e.pointerType, sm0: 1 }; return } }
    if (L()?.lock || L()?.vis === false) { if (!['lasso', 'pipette', 'main'].includes(t)) return toast(L().lock ? 'Ce calque est verrouillé.' : 'Ce calque est masqué.') }
    if (t === 'pipette') { const d = cx.getImageData(p[0] * dpr, p[1] * dpr, 1, 1).data; api.color('#' + [...d].slice(0, 3).map(q => q.toString(16).padStart(2, '0')).join('')); return }
    if (t === 'pot') { const o = flood(p, w); if (!o) return toast('Touchez une zone fermée ou un espace vide.'); push(); L().o.push(o); all(); changed(); return }
    if (t === 'texte') { cur = null; ptr.clear(); return ask('Texte', 'Votre texte', '', s => { if (!s.trim()) return; push(); L().o.push({ t: 'text', x: w[0], y: w[1], s: Math.max(8, 20 / v.k), txt: s, c: T.col, o: 1 }); all(); changed() }) }
    if (t === 'lasso') {
      if (T.sel?.length) {
        const h = handles(), nr = q => Math.hypot(q[0] - w[0], q[1] - w[1]) < 20 / v.k, from = T.sel.map(i => L().o[i]), c = [(h.r.x0 + h.r.x1) / 2, (h.r.y0 + h.r.y1) / 2], ci = h.c.findIndex(nr);
        const md = nr(h.rot) ? 'r' : ci >= 0 ? 's' : w[0] > h.r.x0 && w[0] < h.r.x1 && w[1] > h.r.y0 && w[1] < h.r.y1 ? 'm' : null;
        if (md) { push(); const an = ci >= 0 ? h.c[(ci + 2) % 4] : c; cur = { pt: e.pointerType, sel: md, w0: w, from, c: an, undo: () => { api.undoQuiet() } }; return }
      } T.sel = null; api.ui?.(); cur = { pt: e.pointerType, lasso: [w], box: T.sel0 === 'rect' && w }; return req();
    }
    if (t === 'gommeT') { push(); cur = { pt: e.pointerType, del: 0, undo: () => api.undoQuiet() }; return cont(p, e) }
    const s = S(t), z = v.k; api.onDraw?.(true);
    if (BR[t]) { const q = press(e) ?? 55, ru = T.ruler && BR[t].t !== 'fill'; if (ru) w = onRuler(w); cur = { ru, pt: e.pointerType, raw: w, sm: w, last: p, lp: q, t: performance.now(), o: null, st: { t: 's', b: t, c: T.col, w: +(s.w / z).toFixed(3), o: s.o, ...(Object.keys(s.x || {}).length ? { x: { ...s.x } } : {}), p: [w[0], w[1], q] } }; cur.o = symm(cur.st); if (!ru) hold(); return req() }
    const base = { c: T.col, w: s.w / z, o: s.o }; cur = { pt: e.pointerType, sh: t, w0: snapP(w), base, o: [] };
  }
  const snapP = w => { if (!T.assist || !['carreaux', 'points'].includes(doc.guide)) return w; const s = gridStep(); return [Math.round(w[0] / s) * s, Math.round(w[1] / s) * s] };
  function dirs(w) { const g = doc.guide; if (g === 'iso') return [30, 150, 90].map(a => a * Math.PI / 180); if (g === 'p1') { const p = vps()[0]; return [0, Math.PI / 2, Math.atan2(p[1] - w[1], p[0] - w[0])] } if (g === 'p2') return [Math.PI / 2, ...vps().map(p => Math.atan2(p[1] - w[1], p[0] - w[0]))]; return [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4] }
  const proj = (a, w, d) => { const c = Math.cos(d), s = Math.sin(d), l = (w[0] - a[0]) * c + (w[1] - a[1]) * s; return [a[0] + c * l, a[1] + s * l] };
  const bestDir = (a, w) => { const m = Math.atan2(w[1] - a[1], w[0] - a[0]); return dirs(a).sort((p, q) => Math.abs(Math.sin(p - m)) - Math.abs(Math.sin(q - m)))[0] };
  function hold() { clearTimeout(holdT); holdT = setTimeout(straighten, 550) }
  function straighten() {                                                        // rester appuyé en fin de trait : forme nette
    if (!cur?.st || cur.st.p.length < 18 || cur.shape) return; const p = cur.st.p, n = p.length / 3, A = [p[0], p[1]], B = [p[n * 3 - 3], p[n * 3 - 2]], d = Math.hypot(B[0] - A[0], B[1] - A[1]); let l = 0; const b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1]; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); if (i) l += Math.hypot(x - p[i * 3 - 3], y - p[i * 3 - 2]) }
    let pr = 0; for (let i = 0; i < n; i++) pr += p[i * 3 + 2]; pr = Math.round(pr / n); const w = b.x1 - b.x0, h = b.y1 - b.y0;
    if (l < 24 / v.k) return;
    if (d < l * .22) {                                                          // fermé : rectangle ou ellipse selon l'aire couverte
      let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += p[i * 3] * p[j * 3 + 1] - p[j * 3] * p[i * 3 + 1] } ar = Math.abs(ar / 2) / (w * h); const q = [];
      if (ar > .88) { const c = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1], [b.x0, b.y0]]; for (let i = 0; i < 4; i++) for (let k = 0; k <= 12; k++) q.push(c[i][0] + (c[i + 1][0] - c[i][0]) * k / 12, c[i][1] + (c[i + 1][1] - c[i][1]) * k / 12, pr) }
      else for (let i = 0; i <= 72; i++) q.push((b.x0 + b.x1) / 2 + Math.cos(i / 36 * Math.PI) * w / 2, (b.y0 + b.y1) / 2 + Math.sin(i / 36 * Math.PI) * h / 2, pr); cur.st.p = q; cur.shape = 'z';
    } else if (d > l * .8) { cur.st.p = line(A, B, pr); cur.shape = 'l'; cur.A = A; cur.pr = pr } else return;
    cur.o = symm(cur.st); req();
  }
  const line = (A, B, pr) => { const q = []; for (let k = 0; k <= 8; k++) q.push(A[0] + (B[0] - A[0]) * k / 8, A[1] + (B[1] - A[1]) * k / 8, pr); return q };
  function cont(p, e) {
    let w = toW(...p);
    if (cur.lasso) { if (cur.box) { const a = cur.box; cur.lasso = [a, [w[0], a[1]], w, [a[0], w[1]], a] } else cur.lasso.push(w); return }
    if (cur.rh !== undefined) { const r = T.ruler, i = cur.rh; if (r.t === 'd') { const o = r.p[1 - i], a = Math.atan2(w[1] - o[1], w[0] - o[0]), n = Math.round(a / (Math.PI / 12)) * Math.PI / 12; if (Math.abs(a - n) < .025) { const l = Math.hypot(w[0] - o[0], w[1] - o[1]); w = [o[0] + Math.cos(n) * l, o[1] + Math.sin(n) * l] } } if (r.t === 'e' && i === 1) { const a = r.p[0], o = r.p[1], A = Math.atan2(w[1] - a[1], w[0] - a[0]) - Math.atan2(o[1] - a[1], o[0] - a[0]), q = r.p[2], X = q[0] - a[0], Y = q[1] - a[1]; r.p[2] = [a[0] + X * Math.cos(A) - Y * Math.sin(A), a[1] + X * Math.sin(A) + Y * Math.cos(A)] } r.p[i] = w; return }
    if (cur.rm) { T.ruler.p = cur.p0.map(q => [q[0] + w[0] - cur.rm[0], q[1] + w[1] - cur.rm[1]]); return }
    if (cur.sr) { let a = Math.atan2(w[1] - T.sc[1], w[0] - T.sc[0]) * 180 / Math.PI; const n = Math.round(a / 15) * 15; T.sa = Math.abs(a - n) < 2 ? n : a; return } if (cur.sm0) { T.sc = w; return }
    if (cur.sel) { const { c, w0, from, sel } = cur; if (sel === 'm') { const d = [w[0] - w0[0], w[1] - w0[1]]; selApply((x, y) => [x + d[0], y + d[1]], 1, 0, from) } else { const a = sel === 'r' ? Math.atan2(w[1] - c[1], w[0] - c[0]) - Math.atan2(w0[1] - c[1], w0[0] - c[0]) : 0, k = sel === 's' ? Math.max(.02, Math.hypot(w[0] - c[0], w[1] - c[1]) / Math.hypot(w0[0] - c[0], w0[1] - c[1])) : 1, C = Math.cos(a) * k, s = Math.sin(a) * k; selApply((x, y) => [c[0] + (x - c[0]) * C - (y - c[1]) * s, c[1] + (x - c[0]) * s + (y - c[1]) * C], k, a, from) } dirty = true; return }
    if ('del' in cur) { const l = L(), n = l.o.length, r = 9 / v.k; l.o = l.o.filter(o => !near(o, w, r)); if (l.o.length !== n) { cur.del++; dirty = true } return }
    if (cur.st) {
      if (Math.hypot(p[0] - cur.last[0], p[1] - cur.last[1]) > 2.5) { if (!cur.ru) hold(); cur.last = p }
      if (cur.shape) { if (cur.shape === 'l') { cur.st.p = line(cur.A, w, cur.pr); cur.o = symm(cur.st); cur.tip = [...p, fr(Math.hypot(w[0] - cur.A[0], w[1] - cur.A[1]) * (doc.ech || 1)) + ' mm'] } return }
      const q = cur.st.p; if (cur.ru) { w = onRuler(w); cur.sm = w; if (T.ruler.t === 'd') cur.tip = [...p, fr(Math.hypot(w[0] - q[0], w[1] - q[1]) * (doc.ech || 1)) + ' mm'] } else if (T.assist && doc.guide && doc.guide !== 'non' && !BR[cur.st.b].e && cur.st.b !== 'aplat') { const A = [q[0], q[1]]; if (cur.dir === undefined && Math.hypot(w[0] - A[0], w[1] - A[1]) > 9 / v.k) cur.dir = bestDir(A, w); if (cur.dir === undefined) return; w = proj(A, w, cur.dir); q.length = 3 }
      const a = 1 - T.stab * .93; cur.sm = [cur.sm[0] + (w[0] - cur.sm[0]) * a, cur.sm[1] + (w[1] - cur.sm[1]) * a]; cur.raw = w;
      const n = q.length, d = Math.hypot(cur.sm[0] - q[n - 3], cur.sm[1] - q[n - 2]); if (d * v.k < 1.4) return;
      let pr = press(e); if (pr === null) { const t = performance.now(), sp = d * v.k / Math.max(1, t - cur.t); cur.t = t; pr = clamp(78 - sp * 16, 28, 80) } cur.lp += (pr - cur.lp) * .35;
      q.push(+cur.sm[0].toFixed(2), +cur.sm[1].toFixed(2), Math.round(cur.lp)); cur.o = symm(cur.st); return;
    }
    if (cur.sh) {
      const A = cur.w0; w = snapP(w); if (T.assist && ['ligne', 'cote', 'fleche'].includes(cur.sh)) w = snapP(proj(A, w, bestDir(A, w))); const b = cur.base; let o; const m = doc.ech || 1;
      if (cur.sh === 'rect' || cur.sh === 'ell') { let [x, y] = w; if (e.shiftKey) { const s = Math.max(Math.abs(x - A[0]), Math.abs(y - A[1])); x = A[0] + Math.sign(x - A[0]) * s; y = A[1] + Math.sign(y - A[1]) * s } const pts = cur.sh === 'rect' ? [[A[0], A[1]], [x, A[1]], [x, y], [A[0], y]] : Array.from({ length: 64 }, (_, i) => [(A[0] + x) / 2 + Math.cos(i / 32 * Math.PI) * (x - A[0]) / 2, (A[1] + y) / 2 + Math.sin(i / 32 * Math.PI) * (y - A[1]) / 2]); o = { t: 'poly', p: pts, z: 1, f: T.fill ? 1 : 0, ...b }; cur.tip = [...p, `${fr(Math.abs(x - A[0]) * m)} × ${fr(Math.abs(y - A[1]) * m)} mm`] }
      else { o = { t: { ligne: 'line', fleche: 'arr', cote: 'dim' }[cur.sh], x1: A[0], y1: A[1], x2: w[0], y2: w[1], ...b }; if (cur.sh === 'cote') { o.s = 15 / v.k; o.c = '#c4301c'; o.o = 1 } cur.tip = [...p, fr(Math.hypot(w[0] - A[0], w[1] - A[1]) * m) + ' mm'] }
      cur.o = symm(o);
    }
  }
  function near(o, w, r) { const b = bounds(o); if (w[0] < b.x0 - r || w[0] > b.x1 + r || w[1] < b.y0 - r || w[1] > b.y1 + r) return false; const sg = (a, b, x, y) => { const dx = x - a, dy = y - b, l = dx * dx + dy * dy, t = l ? clamp(((w[0] - a) * dx + (w[1] - b) * dy) / l, 0, 1) : 0; return Math.hypot(a + dx * t - w[0], b + dy * t - w[1]) < r + (o.w || 0) / 2 }; if (o.t === 's') { const p = o.p; if (p.length === 3) return sg(p[0], p[1], p[0], p[1]); for (let i = 0; i < p.length - 3; i += 3) if (sg(p[i], p[i + 1], p[i + 3], p[i + 4])) return true; return false } if (o.t === 'reg') { let c = false; for (const h of o.g) { const P = []; for (let i = 0; i < h.length; i += 2) P.push([h[i], h[i + 1]]); if (inP(w, P)) c = !c } return c } if (o.t === 'poly') return (o.f && inP(w, o.p)) || o.p.some((q, i) => { const n = o.p[(i + 1) % o.p.length]; return sg(q[0], q[1], n[0], n[1]) }); if (o.x1 !== undefined) return sg(o.x1, o.y1, o.x2, o.y2); return true }
  const inP = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c };
  function end() {
    clearTimeout(holdT); const c = cur; cur = null;
    if (c.st && c.raw && !c.shape && !c.ru && c.dir === undefined) { const p = c.st.p, n = p.length, d = Math.hypot(c.raw[0] - p[n - 3], c.raw[1] - p[n - 2]); if (d * v.k > 1.5) { p.push(+c.raw[0].toFixed(2), +c.raw[1].toFixed(2), Math.round(c.lp * .7)); c.o = symm(c.st) } }
    if (c.lasso) { const P = c.lasso, b = bb(P); const tap = (b.x1 - b.x0) * v.k < 8 && (b.y1 - b.y0) * v.k < 8; T.sel = []; const o = L().o; if (tap) { for (let i = o.length - 1; i >= 0; i--) if (near(o[i], P[0], 10 / v.k)) { T.sel = [i]; break } } else o.forEach((q, i) => { const B = bounds(q); let pts = q.t === 's' ? Array.from({ length: Math.min(24, q.p.length / 3) }, (_, j) => { const m = Math.floor(j * (q.p.length / 3 - 1) / Math.max(1, Math.min(24, q.p.length / 3) - 1)) * 3; return [q.p[m], q.p[m + 1]] }) : q.t === 'poly' ? q.p : [[(B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2]]; if (pts.filter(p => inP(p, P)).length >= pts.length * .6) T.sel.push(i) }); if (!T.sel.length) T.sel = null; api.ui?.(); return req() }
    if (c.rh !== undefined || c.rm || c.sr || c.sm0) return req();
    if (c.sel) { all(); return changed() }
    if ('del' in c) { if (!c.del) hist.u.pop(); all(); return changed() }
    if (!c.o?.length) return req(); if (c.sh && c.tip == null) return req();
    push(); doc.q = (doc.q || 0) + 1; for (const o of c.o) { o.q = doc.q; L().o.push(o); const g = caches[doc.act]?.getContext('2d'); if (g && !dirty) { setT(g); draw(g, o) } } req(); changed();
  }

  // ----- export -----
  const extent = () => { const b = doc.layers.filter(l => l.vis !== false).flatMap(l => l.o.filter(o => !BR[o.b]?.e).map(bounds)); return b.length ? { x0: Math.min(...b.map(q => q.x0)), y0: Math.min(...b.map(q => q.y0)), x1: Math.max(...b.map(q => q.x1)), y1: Math.max(...b.map(q => q.y1)) } : null };
  function raster(max = 2400, bg = true, D = doc) {
    const keepD = doc, kv = { ...v }; doc = D; const b = extent(); if (!b) { doc = keepD; return null } const m = Math.max(b.x1 - b.x0, b.y1 - b.y0) * .03, w = b.x1 - b.x0 + 2 * m, h = b.y1 - b.y0 + 2 * m, k = Math.min(max / Math.max(w, h), 40), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); if (bg) { g.fillStyle = doc.bg || '#fff'; g.fillRect(0, 0, c.width, c.height) }
    v.k = k; v.r = 0; v.x = b.x0 - m; v.y = b.y0 - m; for (const l of doc.layers) { if (l.vis === false) continue; const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const G = q.getContext('2d'); setT(G, 1); l.o.forEach(o => draw(G, o)); g.globalAlpha = l.op ?? 1; g.globalCompositeOperation = l.bm || 'source-over'; g.drawImage(q, 0, 0) } Object.assign(v, kv); doc = keepD; c.mm = w; return c;
  }
  function svg() {
    const b = extent(); if (!b) return null; const n = q => +q.toFixed(2), m = 10; let id = 0;
    const one = o => { const a = `opacity="${o.o ?? 1}"`; if (o.t === 's' && B_(o).t === 'smear') return ''; if (o.t === 'reg') return `<path fill-rule="evenodd" d="${o.g.map(h => { let d = ''; for (let i = 0; i < h.length; i += 2) d += (i ? 'L' : 'M') + n(h[i]) + ' ' + n(h[i + 1]); return d + 'Z' }).join('')}" fill="${o.c}" ${a}/>`; if (o.t === 's') { const B = B_(o), mx = B.m ? ' style="mix-blend-mode:multiply"' : ''; if (B.t === 'flat' || B.t === 'fill' || ['wash', 'soft', 'pat', 'spl', 'tip', 'glow'].includes(B.t)) { let d = ''; for (let i = 0; i < o.p.length; i += 3) d += (i ? 'L' : 'M') + n(o.p[i]) + ' ' + n(o.p[i + 1]); return `<path d="${d}${B.t === 'fill' ? 'Z' : ''}" ${B.t === 'fill' ? `fill="${o.c}"` : `fill="none" stroke="${o.c}" stroke-width="${n(o.w)}" stroke-linecap="round" stroke-linejoin="round"`} ${a}${mx}/>` } const d = outline(o, Math.max(o.w * .4, .5)).map(q => q.r ? `M${n(q.x - q.r)} ${n(q.y)}a${n(q.r)} ${n(q.r)} 0 1 1 ${n(2 * q.r)} 0a${n(q.r)} ${n(q.r)} 0 1 1 ${n(-2 * q.r)} 0` : 'M' + q.map(z => n(z[0]) + ' ' + n(z[1])).join('L') + 'Z').join(''); return `<path d="${d}" fill="${B.e ? '#000' : o.c}" ${B.e ? '' : a}/>` } const st = `stroke="${o.c}" stroke-width="${n(o.w || 1)}" stroke-linecap="round" stroke-linejoin="round"`; if (o.t === 'poly') return `<path d="M${o.p.map(q => n(q[0]) + ' ' + n(q[1])).join('L')}${o.z ? 'Z' : ''}" fill="${o.f ? o.c : 'none'}" fill-opacity=".3" ${st} ${a}/>`; if (o.t === 'text') return `<text transform="translate(${n(o.x)} ${n(o.y)}) rotate(${n((o.r || 0) * 57.2958)})" font-family="Barlow,Helvetica,sans-serif" font-size="${n(o.s)}" fill="${o.c}">${esc(o.txt)}</text>`; if (o.t === 'img') { const d = doc.imgs?.[o.i]; return d?.src ? `<image transform="translate(${n(o.x)} ${n(o.y)}) rotate(${n((o.r || 0) * 57.2958)})" width="${n(o.w)}" height="${n(o.h)}" href="${d.src}"/>` : '' } if (o.t === 'dim') { const D = new Dwg(o.s / 2.5); D.dim(o.x1, o.y1, o.x2, o.y2, 0, len(o)); return D.svgInner() } return `<path d="M${n(o.x1)} ${n(o.y1)}L${n(o.x2)} ${n(o.y2)}${o.t === 'arr' ? 'M' + arrow(o).map(q => n(q[0]) + ' ' + n(q[1])).join('L') : ''}" fill="none" ${st} ${a}/>` };
    const lay = l => { let acc = ''; for (const o of l.o) { if (BR[o.b]?.e) { const k = 'g' + id++; acc = `<mask id="${k}" maskUnits="userSpaceOnUse" x="${n(b.x0 - m)}" y="${n(b.y0 - m)}" width="${n(b.x1 - b.x0 + 2 * m)}" height="${n(b.y1 - b.y0 + 2 * m)}"><rect x="${n(b.x0 - m)}" y="${n(b.y0 - m)}" width="100%" height="100%" fill="#fff"/>${one(o)}</mask><g mask="url(#${k})">${acc}</g>` } else acc += one(o) } return `<g opacity="${l.op ?? 1}"${l.bm === 'multiply' ? ' style="mix-blend-mode:multiply"' : ''}>${acc}</g>` };
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(b.x0 - m)} ${n(b.y0 - m)} ${n(b.x1 - b.x0 + 2 * m)} ${n(b.y1 - b.y0 + 2 * m)}">${doc.layers.filter(l => l.vis !== false).map(lay).join('')}</svg>`;
  }
  const api = { curve,
    T, v, S, get doc() { return doc }, hist, toW,
    init(c, ch) {
      cv = c; cx = c.getContext('2d', { alpha: false, desynchronized: true }); onChange = ch; c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); if (!ptr.size) { gest = null; moving = false; abort(); all() } });
      c.addEventListener('wheel', e => { e.preventDefault(); const p = loc(e); if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) api.zoom(Math.exp(-e.deltaY * .0016), p); else { v.x += (e.shiftKey ? e.deltaY : e.deltaX) / v.k; all() } }, { passive: false }); c.addEventListener('pointerleave', () => hov()); c.addEventListener('contextmenu', e => e.preventDefault());
      addEventListener('keydown', e => { if (e.code === 'Space' && !/INPUT|TEXTAREA|BUTTON|SELECT/.test(e.target.tagName)) spaced = true }); addEventListener('keyup', e => { if (e.code === 'Space') spaced = false });
      new ResizeObserver(() => api.size()).observe(c.parentElement);
    },
    size() { const r = cv.parentElement.getBoundingClientRect(); if (r.width < 2) return; const first = W < 2; W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (first && doc) api.fit(); all() },
    load(d, keep) { if (!keep) imgEl = {}; doc = d; doc.layers.length || doc.layers.push({ id: uid(), n: 'Calque 1', o: [] }); caches = []; hist.u = []; hist.r = []; T.sel = null; T.sym = ''; if (W > 2) api.fit(); else all() },
    fit() { const b = extent(); v.r = 0; if (!b) { v.k = 1; v.x = -W / 2; v.y = -H / 2 } else { const w = b.x1 - b.x0, h = b.y1 - b.y0, m = innerWidth > 800 ? 90 : 30; v.k = clamp(Math.min((W - 2 * m) / w, (H - 2 * m) / h), .005, 8); v.x = (b.x0 + b.x1) / 2 - W / 2 / v.k; v.y = (b.y0 + b.y1) / 2 - H / 2 / v.k } all() },
    zoom(f, p = [W / 2, H / 2]) { const w = toW(...p); v.k = clamp(v.k * f, .005, 60); const q = toW(...p); v.x += w[0] - q[0]; v.y += w[1] - q[1]; all() },
    straight() { const w = toW(W / 2, H / 2); v.r = 0; const q = toW(W / 2, H / 2); v.x += w[0] - q[0]; v.y += w[1] - q[1]; all() },
    undo() { restore(hist.u, hist.r); api.ui?.() }, redo() { restore(hist.r, hist.u); api.ui?.() }, undoQuiet() { const s = hist.u.pop(); if (s) { doc.layers = s.l; all() } },
    color(c) { T.col = c; T.rec = [c, ...(T.rec || []).filter(q => q !== c)].slice(0, 8); if (T.sel?.length) { push(); T.sel.forEach(i => { const o = L().o[i]; if (o.c) L().o[i] = { ...o, c } }); all(); changed() } api.ui?.() },
    sym(m) { if (m && !T.sc) T.sc = toW(W / 2, H / 2); T.sym = m; if (!m) T.sc = null; req() },
    ruler(t) { if (!t) T.ruler = null; else { const P = (x, y) => toW(W * x, H * y); T.ruler = { t, p: t === 'd' ? [P(.3, .6), P(.7, .6)] : t === 'c' ? [P(.3, .62), P(.7, .62), P(.5, .42)] : [P(.5, .5), P(.68, .5), P(.5, .72)] } } req() },
    preview(c, b, x = {}, col = '#1c1d1f', w0) { const kv = { ...v }, g = c.getContext('2d'), W1 = c.width, H1 = c.height, D = BR[b]; Object.assign(v, { x: 0, y: 0, k: 1, r: 0 }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W1, H1); const w = Math.min(w0 || (D.w < 5 ? D.w * 1.4 : 6 + Math.sqrt(D.w) * 1.9) * W1 / 100, H1 * .8), p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(W1 * (.12 + .76 * t), H1 * (.5 - .2 * Math.sin(t * 6.28)), Math.round(12 + 88 * Math.sin(t * Math.PI))) } if (D.e || D.t === 'smear') { g.fillStyle = '#8f9294'; g.fillRect(W1 * .1, H1 * .3, W1 * .8, H1 * .4) } draw(g, { t: 's', b, c: col, w: D.t === 'glow' ? w * .5 : D.sc ? w * .7 : w, o: D.o, x, p }); Object.assign(v, kv) },
    thumb(c, i) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const s = caches[i]; if (!s || doc.layers[i]?.vis === false) return; const k = Math.min(c.width / s.width, c.height / s.height); g.drawImage(s, (c.width - s.width * k) / 2, (c.height - s.height * k) / 2, s.width * k, s.height * k) },
    guide(g) { doc.guide = g; if (g[0] === 'p') { const c = toW(W / 2, H * .45); doc.vp = { x: c[0], y: c[1], d: W * .75 / v.k } } req(); changed() },
    mutate(f) { push(); f(doc); T.sel = null; all(); changed(); api.ui?.() }, redraw: all, repaint: req,
    selOp(k) { if (!T.sel?.length) return; push(); const l = L(), it = T.sel.map(i => l.o[i]); if (k === 'del') { l.o = l.o.filter((_, i) => !T.sel.includes(i)); T.sel = null } else if (k === 'dup') { const d = 20 / v.k, n = l.o.length; it.forEach(o => l.o.push(xf(o, (x, y) => [x + d, y + d], 1, 0))); T.sel = it.map((_, i) => n + i) } else if (k === 'up') { l.o = l.o.filter((_, i) => !T.sel.includes(i)).concat(it); T.sel = it.map((_, i) => l.o.length - it.length + i) } else if (k === 'flip') { const b = selB(), c = b.x0 + b.x1; T.sel.forEach(i => { if (l.o[i].t !== 'img' && l.o[i].t !== 'text') l.o[i] = xf(l.o[i], (x, y) => [c - x, y], 1, 0) }) } all(); changed(); api.ui?.() },
    setTool(t) { T.tool = t; if (t !== 'lasso') T.sel = null; req(); api.ui?.() },
    addImage(src, w, h, name) { const id = uid(); (doc.imgs ||= {})[id] = { src, w, h }; const s = Math.min(W * .7 / w, H * .7 / h) / v.k, c = toW(W / 2, H / 2); push(); doc.layers.splice(doc.act, 0, { id: uid(), n: name || 'Image', o: [{ t: 'img', i: id, x: c[0] - w * s / 2, y: c[1] - h * s / 2, w: w * s, h: h * s, r: 0, o: 1 }] }); doc.act++; all(); changed(); api.ui?.() },
    shot() { if (dirty) { cacheAll(); dirty = false } const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.fillStyle = doc.bg || '#fff'; g.fillRect(0, 0, c.width, c.height); doc.layers.forEach((l, i) => { if (l.vis === false || !caches[i]) return; g.globalAlpha = l.op ?? 1; g.globalCompositeOperation = l.bm || 'source-over'; g.drawImage(caches[i], 0, 0) }); return c },
    selShapes() { return (T.sel || []).map(i => L().o[i]).map(o => { let p = o.t === 'poly' ? o.p : o.t === 'reg' ? o.g[0].reduce((a, q, i, h) => (i % 2 || a.push([q, h[i + 1]]), a), []) : o.t === 's' ? o.p.reduce((a, q, i, h) => (i % 3 || a.push([q, h[i + 1]]), a), []) : null; if (!p || p.length < 3) return null; const b = bounds(o), z = Math.max(b.x1 - b.x0, b.y1 - b.y0); if (o.t !== 'poly') p = rdp(p, z * .004); const a = p[0], c = p.at(-1); if (Math.hypot(a[0] - c[0], a[1] - c[1]) < z * .02) p = p.slice(0, -1); return p.length > 2 && Math.abs(area(p)) > z * z * .002 ? p : null }).filter(Boolean) },
    async ready(D = doc) { const k = D.layers.flatMap(l => l.o.filter(o => o.t === 'img').map(o => o.i)), kd = doc; doc = D; k.forEach(image); doc = kd; await Promise.all(k.map(i => imgEl[i] && !imgEl[i].ok && imgEl[i].decode().then(() => imgEl[i].ok = 1).catch(() => { }))) },
    // rejoue le dessin trait par trait sur un canevas, en « secs » secondes
    async replay(c, D, secs, title = '', on = () => { }) {
      await api.ready(D); const kd = doc; doc = D; const b = extent(); doc = kd; if (!b) return null; const g = c.getContext('2d'), m = 24, k = Math.min((c.width - 2 * m) / (b.x1 - b.x0 || 1), (c.height - 2 * m) / (b.y1 - b.y0 || 1)), V = { k, r: 0, x: (b.x0 + b.x1) / 2 - c.width / 2 / k, y: (b.y0 + b.y1) / 2 - c.height / 2 / k };
      let n = 0; const S_ = D.layers.flatMap((l, i) => l.vis === false ? [] : l.o.map(o => ({ o, i, n: n++ }))); S_.sort((a, b) => (a.o.t === 'img' ? -1e9 : a.o.q || 0) - (b.o.t === 'img' ? -1e9 : b.o.q || 0) || a.n - b.n); let tot = 0; for (const s of S_) { const o = s.o; let l = 0; if (o.t === 's') for (let i = 3; i < o.p.length; i += 3) l += Math.hypot(o.p[i] - o.p[i - 3], o.p[i + 1] - o.p[i - 2]); s.d = o.t === 'img' ? 0 : 8 + Math.sqrt(l * k) * (o.t === 's' ? 1 : .5); s.a = tot; tot += s.d }
      const cs = D.layers.map(() => { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; return q }), tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; let i = 0, stop = false, t0 = performance.now(), pct = 0;
      const frame = t => { const T0 = t * tot, kv = { ...v }, kd = doc; doc = D; Object.assign(v, V); while (i < S_.length && S_[i].a + S_[i].d <= T0 + 1e-6) { const s = S_[i++], G = cs[s.i].getContext('2d'); setT(G, 1); draw(G, s.o) } const s = S_[i]; let li = -1; if (s && s.o.t === 's' && T0 > s.a) { li = s.i; const G = tmp.getContext('2d'); G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, c.width, c.height); G.drawImage(cs[li], 0, 0); setT(G, 1); const e = Math.max(2, Math.ceil(s.o.p.length / 3 * (T0 - s.a) / s.d)) * 3; draw(G, { ...s.o, _b: undefined, p: s.o.p.slice(0, e) }) }
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = D.bg || '#fff'; g.fillRect(0, 0, c.width, c.height); D.layers.forEach((l, j) => { if (l.vis === false) return; g.globalAlpha = l.op ?? 1; g.globalCompositeOperation = l.bm || 'source-over'; g.drawImage(j === li ? tmp : cs[j], 0, 0) }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; Object.assign(v, kv); doc = kd };
      // titre pendant deux secondes, puis le dessin, puis l'image finie gardée à l'écran
      const TI = title ? 1.8 : 0, card = a => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1d3a5f'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = Math.round(Math.min(c.width, c.height) * .085), L; do { g.font = `600 ${z}px "Barlow Semi Condensed",Barlow,Arial,sans-serif`; L = title.split(' ').reduce((o, m) => { const n = o.at(-1) ? o.at(-1) + ' ' + m : m; g.measureText(n).width > c.width * .86 && o.at(-1) ? o.push(m) : o[o.length - 1] = n; return o }, ['']); z -= 4 } while (z > 18 && (L.length > 4 || L.some(l => g.measureText(l).width > c.width * .94))); L.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + (i - (L.length - 1) / 2) * z * 1.25)); g.globalAlpha = 1; g.textAlign = 'start'; g.textBaseline = 'alphabetic' };
      frame(0); if (TI) card(1); const done = new Promise(r => { const tick = () => { if (stop) return r(false); const s = (performance.now() - t0) / 1000 - TI; pct = clamp(s / secs, 0, 1); frame(pct); if (s < .35 && TI) card(clamp(1 - s / .35, 0, 1)); on(pct); s < secs + 1.6 ? requestAnimationFrame(tick) : r(true) }; requestAnimationFrame(tick) }); return { done, stop() { stop = true } };
    },
    changed: () => changed(), raster, svg, extent, get size0() { return [W, H] }
  };
  return api;
})();
