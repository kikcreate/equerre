// Modifier la pièce directement dans la vue 3D : choisir, déplacer, tourner, étirer, taper une cote
// En : ce qui change selon l'endroit, la pièce (P3) ou l'intérieur d'un meuble (Tem.H, dans temoins.js)
IC.fleches = 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3'; IC.vtaille = 'M3 8V3h5M16 21h5v-5M3 3l5 5M21 21l-4-4M9 12h7v5H9zM10.500 12v-2a2 2 0 014 0v2';
let axOn = true;                                                                // flèches de déplacement, sinon poignées pour étirer
const mk3 = En => {
  const T = V3.room3; let G = null, hands = [], pills = [], raf = 0, hud = () => { };
  const item = En.item, AX = ['#d2341c', '#2f8a3a', '#1f5fc4'], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const plaf = it => !it.f && OBJ[it.o]?.pos === 'plaf', haut = it => !it.on && !plaf(it) && ((it.e || 0) > 0 || OBJ[it.o]?.pos === 'mur');
  const at = (it, x, y, z) => { const p = rotP(x, z, it.r || 0, [it.x, it.y]); return [p[0], (it.e || 0) + y, p[1]] }, dir = (it, x, y, z) => { const p = rotP(x, z, it.r || 0, [0, 0]); return [p[0], y, p[1]] };
  // position de la souris ou du doigt le long d'un axe
  function along(e, p, a) { const { o, d } = T.ray(e), w = [0, 1, 2].map(i => p[i] - o[i]), b = dot(a, d), n = 1 - b * b; return n < .004 ? null : (b * dot(d, w) - dot(a, w)) / n }
  function plane(e, p, n) { const { o, d } = T.ray(e), k = dot(d, n); if (Math.abs(k) < .02) return null; const t = dot([0, 1, 2].map(i => p[i] - o[i]), n) / k; return t > 0 ? [0, 1, 2].map(i => o[i] + d[i] * t) : null }
  function handles(it, s) {
    const mm = T.mm(at(it, 0, s[2] / 2, 0)), k = v => Math.max(12, 34 - v / 2 / mm) * mm, H = [], put = (t, x, y, z, a, o = {}) => {
      const v = dir(it, ...a), p0 = at(it, x, y, z); for (let i = 0; i < (t === 'rot' ? 1 : 5); i++) {                           // deux poignées ne se recouvrent jamais : la suivante s'écarte
        const p = p0.map((c, j) => c + v[j] * i * 16 * mm), q = T.proj(p), r = T.proj(p.map((c, i) => c + v[i] * 40 * mm)); if (!q || !r) return; const l = Math.hypot(r[0] - q[0], r[1] - q[1]); if (t !== 'rot' && l < 9) return; if (H.some(h => Math.hypot(h.q[0] - q[0], h.q[1] - q[1]) < 27)) continue;
        return H.push({ t, p, a: v, q, an: Math.atan2(r[1] - q[1], r[0] - q[0]), ...o });
      }
    };
    const go = axOn || !canSize(it, P); put('rot', ...(go ? [-s[0] / 2 - 26 * mm, 0, s[1] / 2 + 26 * mm] : [0, 0, s[1] / 2 + 62 * mm]), [1, 0, 0]);
    if (go) {                                                                   // une flèche par axe, du côté où on la voit le mieux
      const eye = T.eye(), c = at(it, 0, s[2] / 2, 0), arr = (i, w, x, y, z) => { const v = dir(it, ...w), b = at(it, x, y, z), a = T.proj(b), t = T.proj(b.map((q, j) => q + v[j] * 66 * mm)), g = T.proj(b.map((q, j) => q + v[j] * 42 * mm)); if (!a || !t || !g || Math.hypot(t[0] - a[0], t[1] - a[1]) < 14) return; H.push({ t: 'm', i, p: b.map((q, j) => q + v[j] * 42 * mm), a: v, q: g, A: a, B: t }) };
      const sg = w => Math.sign(dot(dir(it, ...w), [0, 1, 2].map(j => eye[j] - c[j]))) || 1, x = sg([1, 0, 0]), z = sg([0, 0, 1]); arr(0, [x, 0, 0], x * (s[0] / 2 + 4 * mm), s[2] / 2, 0); arr(2, [0, 0, z], 0, s[2] / 2, z * (s[1] / 2 + 4 * mm)); if (!plaf(it)) { arr(1, [0, 1, 0], 0, s[2] + 4 * mm, 0); if (H.at(-1)?.i === 1 && H.at(-1).B[1] < 70) { H.pop(); arr(1, [0, 1, 0], 0, s[2] * .62, 0) } } return H;
    }
    if (canSize(it, P)) { put('w', s[0] / 2 + k(s[0]), s[2] / 2, 0, [1, 0, 0], { h: [1, 0] }); put('w', -s[0] / 2 - k(s[0]), s[2] / 2, 0, [-1, 0, 0], { h: [-1, 0] }); put('d', 0, s[2] / 2, s[1] / 2 + k(s[1]), [0, 0, 1], { h: [0, 1] }); plaf(it) ? put('h', 0, -k(s[2]), 0, [0, -1, 0]) : put('h', 0, s[2] + k(s[2]), 0, [0, 1, 0]); if (!En.back(it)) put('d', 0, s[2] / 2, -s[1] / 2 - k(s[1]), [0, 0, -1], { h: [0, -1] }) }
    if (haut(it)) put('e', s[0] / 2 + 30 * mm, 0, s[1] / 2, [0, 1, 0]); return H;
  }
  const inP = (q, l) => l[0] > q.x && l[0] < q.x + q.w && l[1] > q.y - 5 && l[1] < q.y + q.h + 5;
  function paint(g, W, H) {
    hands = []; pills = []; const pad = (x, y) => { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#5b6b7d'; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = '#1d3a5f'; g.lineWidth = 1.8; g.beginPath(); g.rect(x - 5, y - 1, 10, 7); g.moveTo(x - 3, y - 1); g.lineTo(x - 3, y - 3.5); g.arc(x, y - 3.5, 3, Math.PI, 0); g.lineTo(x + 3, y - 1); g.stroke() };
    const it = item(), s = it && itSize(it, P); if (!En.lkAll()) for (const q of En.all()) if (q.lk && q !== it) { const z = itSize(q, P), p = z && T.proj(at(q, 0, z[2], 0)); if (p) pad(...p) } if (!s) return;
    const lk = En.lock(it), C = [0, 1, 2, 3, 4, 5, 6, 7].map(i => T.proj(at(it, (i & 1 ? 1 : -1) * s[0] / 2, i & 2 ? s[2] : 0, (i & 4 ? 1 : -1) * s[1] / 2))); if (C.some(c => !c)) return;
    g.lineWidth = 1.8; g.strokeStyle = lk ? '#5b6b7d' : '#1f6fe0'; g.setLineDash(lk ? [5, 4] : []); g.beginPath(); for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) { g.moveTo(...C[a]); g.lineTo(...C[b]) } g.stroke(); g.setLineDash([]);
    if (!lk) hands = handles(it, s); g.font = '600 15px Barlow, Helvetica, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    // tailles, chacune se touche pour taper la mesure
    const ed = !lk && canSize(it, P), tx = [['w', 'L ', s[0]], ['h', 'H ', s[2]], ['d', 'P ', s[1]]].map(([k, l, v]) => ({ k, v: fr(v, 1), s: l + fr(v, 1), w: g.measureText(l + fr(v, 1)).width + 22 })), sw = tx.reduce((a, t) => a + t.w, 0) + (lk ? 28 : 0), X = C.map(c => c[0]), Y = [...C, ...hands.map(h => h.B && h.B[1] < h.q[1] ? h.B : h.q)].map(c => c[1]), y1 = Math.min(...Y) - 54, y2 = Math.max(...Y) + 20;
    let x = clamp((Math.min(...X) + Math.max(...X)) / 2 - sw / 2, 8, Math.max(8, W - sw - 8)), y = y1 >= 62 ? y1 : y2 <= H - 40 ? y2 : clamp(y1, 62, H - 40); const S = { x, y, w: sw, h: 34 }; g.beginPath(); g.rect(x, y, sw, 34); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = lk ? '#5b6b7d' : '#1d4f91'; g.stroke(); if (lk) { pad(x + 16, y + 17); x += 28 }
    tx.forEach((t, i) => { if (i) { g.beginPath(); g.moveTo(x, y + 7); g.lineTo(x, y + 27); g.strokeStyle = '#c3ccd6'; g.stroke() } g.fillStyle = ed ? '#1d4f91' : '#3a434c'; g.fillText(t.s, x + t.w / 2, y + 18); if (ed) pills.push({ x, y, w: t.w, h: 34, v: t.v, set: v => En.field(t.k, v) }); x += t.w });
    // distances libres au sol, jusqu'aux murs
    if (!lk && !Vu.noc && !(G?.m && G.h && G.h.t !== 'rot')) for (const { j, p, u, b } of En.free(it)) { const e = it.e || 0, A = T.proj([p[0], e, p[1]]), B = T.proj([p[0] + u[0] * b, e, p[1] + u[1] * b]); if (!A || !B) continue; g.strokeStyle = '#c4301c'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); const v = fr(b), w = g.measureText(v).width + 16, q = { x: (A[0] + B[0]) / 2 - w / 2, y: (A[1] + B[1]) / 2 - 13, w, h: 26, v, set: n => En.fr(j, b, n) }; if (Math.hypot(A[0] - B[0], A[1] - B[1]) < w + 6 || q.x < 2 || q.x + w > W - 2 || q.y < 58 || q.y > H - 28 || [S, ...pills].some(o => o.x < q.x + w && o.x + o.w > q.x && o.y < q.y + 26 && o.y + o.h > q.y) || hands.some(h => h.q[0] > q.x - 14 && h.q[0] < q.x + w + 14 && h.q[1] > q.y - 14 && h.q[1] < q.y + 40)) continue; g.beginPath(); g.rect(q.x, q.y, w, 26); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.fillStyle = '#c4301c'; g.fillText(v, q.x + w / 2, q.y + 14); pills.push(q) }
    const F = T.proj(at(it, 0, 0, s[1] / 2)); for (const h of hands) {
      const [a, b] = h.q; if (h.t === 'm') {
        const [x0, y0] = h.A, [x1, y1] = h.B, l = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / l, v = (y1 - y0) / l, k = Math.min(17, l * .5), on = G?.h?.i === h.i && G?.h?.t === 'm'; g.lineCap = 'round'; for (const [c, w] of [['#fff', on ? 11 : 9], [AX[h.i], on ? 6 : 4.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - u * k * .7, y1 - v * k * .7); g.stroke() }
        g.beginPath(); g.moveTo(x1 + u * 3, y1 + v * 3); g.lineTo(x1 - u * k - v * 9.500, y1 - v * k + u * 9.500); g.lineTo(x1 - u * k + v * 9.500, y1 - v * k - u * 9.500); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.fillStyle = AX[h.i]; g.fill(); g.lineCap = 'butt'; g.lineJoin = 'miter'; continue;
      } if (h.t === 'rot' && F) { g.beginPath(); g.moveTo(...F); g.lineTo(a, b); g.strokeStyle = '#c4301c'; g.lineWidth = 1.8; g.stroke() }
      g.save(); g.translate(a, b); g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fillStyle = h.t === 'rot' ? '#fff' : h.t === 'e' ? '#23713a' : '#1d4f91'; g.fill(); g.strokeStyle = h.t === 'rot' ? '#c4301c' : '#fff'; g.lineWidth = 2; g.stroke(); g.beginPath(); if (h.t === 'rot') { g.arc(0, 0, 5.5, -.4, 4.6); g.moveTo(5.5, -6.5); g.lineTo(5.2, -2); g.lineTo(.8, -2.8) } else { g.rotate(h.an); g.moveTo(-6.5, 0); g.lineTo(6.5, 0); for (const k of [-1, 1]) { g.moveTo(k * 3, -3.5); g.lineTo(k * 6.5, 0); g.lineTo(k * 3, 3.5) } } g.lineWidth = 1.8; g.stroke(); g.restore();
    }
  }
  function down(e) {
    if (En.busy()) return false;
    const it = item(), l = T.loc(e); G = null; if (!it || En.lock(it)) return false; let b = null; for (const h of hands) { const d = h.t === 'm' ? segD(l, h.A, h.B) : Math.hypot(h.q[0] - l[0], h.q[1] - l[1]); if (d < 25 && (!b || d < b.d)) b = { d, h } } if (b?.d > 15 && En.hit(e)?.id === it.id) b = null;                // le centre d'un petit élément sert à le déplacer
    const s = itSize(it, P), o = { l, m: 0, s, c: [it.x, it.y], e: it.e || 0 }; if (b) { G = { ...o, h: b.h, k0: b.h.t === 'rot' ? 0 : along(e, b.h.p, b.h.a) }; return true }
    const q = pills.find(q => inP(q, l)); if (q) { G = { ...o, q }; return true }
    const h = En.hit(e, 10); if (h?.id !== it.id) return false; const v = T.ray(e).d, n = Math.abs(v[1]) > .16 ? [0, 1, 0] : (k => [v[0] / k, 0, v[2] / k])(Math.hypot(v[0], v[2])), p0 = plane(e, h.p, n); if (!p0) return false; G = { ...o, mv: 1, p: h.p, p0, n }; return true;
  }
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) }, frame = f => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { raf = 0; f() }) };
  function move(e) {
    const g = G, l = T.loc(e), it = item(); if (!g || g.q || !it) return; if (!g.m) { if (Math.hypot(l[0] - g.l[0], l[1] - g.l[1]) < Vue.jeu(e, 6)) return; begin(); g.m = 1; g.ride = En.riders(it.id) }
    const h = g.h, vk = 1 / T.mm(at(it, 0, g.s[2] / 2, 0)); let mk = 0;
    if (g.mv) { const p = plane(e, g.p, g.n); if (!p) return; const tx = En.move(it, g, vk, g.c[0] + p[0] - g.p0[0], g.c[1] + p[2] - g.p0[2], g.n[1] ? null : g.e + p[1] - g.p0[1]), F = En.free(it); hud((tx ? tx + (F.length ? '. ' : '') : '') + (F.length ? 'Distance aux murs : ' + F.map(q => fr(q.b)).join(', ') + ' mm' : '')) }
    else if (h.t === 'rot') { const p = plane(e, [it.x, g.e, it.y], [0, 1, 0]); if (!p) return; let a = Math.atan2(-(p[0] - it.x), p[2] - it.y) * 180 / Math.PI; const n = Math.round(a / 15) * 15; if (Math.abs(a - n) < 5) a = n; it.r = (Math.round(a) + 360) % 360; hud(`${fr(it.r)}°`) }
    else { const k = along(e, h.p, h.a); if (k === null || g.k0 === null) return; const d = k - g.k0;
      if (h.t === 'm' && h.i === 1) hud(En.lift(it, g, g.e + d, vk)); else if (h.t === 'm') { const a = [h.a[0], h.a[2]], tx = En.move(it, g, vk, g.c[0] + a[0] * d, g.c[1] + a[1] * d, null), m = (it.x - g.c[0]) * a[0] + (it.y - g.c[1]) * a[1]; it.x = r1(g.c[0] + a[0] * m); it.y = r1(g.c[1] + a[1] * m); hud(`${m >= 0 ? '+' : '−'} ${fr(Math.abs(m))} mm${tx ? '. ' + tx : ''}`) }
      else if (h.t === 'e') { it.e = clamp(Math.round((g.e + d) / 10) * 10, 0, Math.max(0, En.top() - g.s[2])); if (it.e < 12 / vk) it.e = 0; hud(`À ${fr(it.e)} mm du sol`) }
      else if (h.t === 'h') { const mx = En.top() - (plaf(it) ? 0 : g.e); let v = Math.max(20, Math.round((g.s[2] + d) / 10) * 10); if (Math.abs(v - mx) < 13 / vk) v = mx; it.f ? resizeF(P.furn.find(f => f.id === it.f), 'H', v) : objSet(it, '', 'h', v); const z = itSize(it, P)[2]; if (plaf(it)) it.e = Math.max(0, g.e + g.s[2] - z); mk = 1; hud(`Hauteur : ${fr(z, 1)} mm`) }
      else { const i = h.t === 'w' ? 0 : 1; it.x = g.c[0]; it.y = g.c[1]; sizeIt(it, P, g.s[0], g.s[1]); const fix = rotP(i ? 0 : -h.h[0] * g.s[0] / 2, i ? -h.h[1] * g.s[1] / 2 : 0, it.r || 0, g.c), v = En.len(it, h.h, i, Math.max(20, g.s[i] + d), fix, vk); stretch(it, P, h.h, i ? 0 : v, i ? v : 0); mk = 1; hud(`${i ? 'Profondeur' : 'Largeur'} : ${fr(itSize(it, P)[i], 1)} mm`) }
    }
    if (g.ride.length) Plan.carry(it, g.ride); En.stack(); frame(() => En.redo(it, mk));
  }
  function up(e) { const g = G; G = null; hud(''); cancelAnimationFrame(raf); if (!g) return; if (g.m) return after(); if (g.q) return coteEd($(En.host), g.q.x + g.q.w / 2, g.q.y + 17, g.q.v, g.q.set); if (g.mv) tap(e) }
  function cancel() { const g = G; G = null; hud(''); cancelAnimationFrame(raf); if (g?.m) { undoM(); En.back0() } }
  const tap = En.tap;
  return { En, along, plane, segD, item, paint, down, move, up, cancel, tap, set hud(f) { hud = f }, get _h() { return hands }, get _p() { return pills }, get G() { return G } };
};
// ---------- dans la pièce ----------
// surfaces au-dessus ou au-dessous desquelles un objet peut se poser : dessus, dessous et étagères des autres éléments
function levels(it) {
  const s = itSize(it, P), o = []; for (const q of Ph.its(P.room)) {
    if (q.id === it.id || !q.f && ['plaf', 'tapis'].includes(OBJ[q.o]?.pos)) continue; const z = itSize(q, P); if (!z) continue; const l = rotP(it.x - q.x, it.y - q.y, -(q.r || 0), [0, 0]), k = Math.abs((((q.r || 0) - (it.r || 0)) % 180 + 180) % 180 - 90) < 45 ? [s[1] / 2, s[0] / 2] : [s[0] / 2, s[1] / 2]; if (Math.abs(l[0]) > z[0] / 2 + k[0] - 5 || Math.abs(l[1]) > z[1] / 2 + k[1] - 5) continue; const f = q.f && P.furn.find(f => f.id === q.f), e = q.e || 0; if (!f) { o.push({ y: topOf(q, P), n: z[3] }); continue }
    for (const p of Bcache(f).parts) { if (p.deco) continue; const b = bb(p.poly), h = b.y1 - b.y0; if (h > 80 || h > (b.x1 - b.x0) || h > p.z1 - p.z0) continue; if (l[0] + f.W / 2 + k[0] - 5 < b.x0 || l[0] + f.W / 2 - k[0] + 5 > b.x1 || l[1] + z[5] / 2 + k[1] - 5 < p.z0 || l[1] + z[5] / 2 - k[1] + 5 > p.z1) continue; o.push({ y: e + b.y1, n: p.n }, { y: e + b.y0 - s[2], n: p.n, u: 1 }) }
  } return o;
}
const P3 = mk3({
  item: () => Plan.sel?.k === 'it' ? P.room.it.find(q => q.id === Plan.sel.id) : null, all: () => Ph.its(P.room), lkAll: () => P.room.lk, lock: it => isLk(it, P), top: () => { const it = P3.item(); return Mz.str(it) ? 3e4 : Mz.z0(P.room, it) + Mz.haut(P.room, it) }, back: it => backSide(it, P), free: it => freeD(it, P), fr: (j, b, n) => planDim(`fr:${j}:${b}`, n), field: (k, v) => fieldP('it.' + k, v), host: '#pview', busy: () => Pip.on || Cotes.tool, hit: (e, r) => V3.room3.hit(e, r), riders: id => Plan.riders(id), stack() { const it = P3.item(), u = it?.on && P3.G?.h?.t === 'm' && under(it, P); if (u === null || u && Math.abs(topOf(u, P) - it.e) > 1) delete it.on; restack(P) },   // tiré par une flèche, un objet garde sa hauteur
   back0: () => drawP(), len: (...a) => Plan.snapLen(...a),
  redo(it, mk) { const T = V3.room3; if (mk) T.remake(it.f ? P.room.it.filter(q => q.f === it.f) : [it]); T.place(P.room.niv ? Ph.P(P).room.it : Ph.its(P.room)) },
  move(it, g, vk, x, y) { const b = bb(P.room.pts); it.x = clamp(x, b.x0 - 1500, b.x1 + 1500); it.y = clamp(y, b.y0 - 1500, b.y1 + 1500); return Pose.glide(it, P, vk, g.gl ||= { p: [...g.c] }) },
  lift(it, g, v, vk) { delete it.on; const s = itSize(it, P); let b = null; const z0 = Mz.z0(P.room, it), st = Mz.str(it); v = clamp(v, st ? -3e3 : z0, st ? 3e4 : Math.max(z0, z0 + Mz.haut(P.room, it) - s[2])); for (const q of [{ y: z0, n: 'le sol' }, ...levels(it)]) if (q.y > z0 - 1 && Math.abs(q.y - v) < 12 / vk && (!b || Math.abs(q.y - v) < Math.abs(b.y - v))) b = q; it.e = b && Plan.snapOn ? r1(b.y) : Math.round(v / 5) * 5; return `À ${fr(it.e - z0, 1)} mm du sol${b && Plan.snapOn ? b.y - z0 ? `, ${b.u ? 'sous' : 'posé sur'} « ${b.n} »` : ', posé au sol' : ''}` },
  tap: e => { if (Pip.on) return Pip.hit3(e); if (Cotes.tool) return Cotes.tap3(e); const c = Cotes.hit3(V3.room3.loc(e)); if (c) { Plan.sel = { k: 'ct', id: c }; panelP(); return V3.req() } const h = V3.room3.hit(e, 12); Plan.sel = h ? { k: 'it', id: h.id } : null; Mz.suit(h && P.room.it.find(q => q.id === h.id)) ? drawP() : panelP(); V3.req() }
});
