// Modifier la pièce directement dans la vue 3D : choisir, déplacer, tourner, étirer, taper une cote
const P3 = (() => {
  const T = V3.room3; let G = null, hands = [], pills = [], raf = 0, hud = () => { };
  const item = () => Plan.sel?.k === 'it' ? P.room.it.find(q => q.id === Plan.sel.id) : null, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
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
    put('rot', 0, 0, s[1] / 2 + 62 * mm, [1, 0, 0]); if (canSize(it, P)) { put('w', s[0] / 2 + k(s[0]), s[2] / 2, 0, [1, 0, 0], { h: [1, 0] }); put('w', -s[0] / 2 - k(s[0]), s[2] / 2, 0, [-1, 0, 0], { h: [-1, 0] }); put('d', 0, s[2] / 2, s[1] / 2 + k(s[1]), [0, 0, 1], { h: [0, 1] }); plaf(it) ? put('h', 0, -k(s[2]), 0, [0, -1, 0]) : put('h', 0, s[2] + k(s[2]), 0, [0, 1, 0]); if (!backSide(it, P)) put('d', 0, s[2] / 2, -s[1] / 2 - k(s[1]), [0, 0, -1], { h: [0, -1] }) }
    if (haut(it)) put('e', s[0] / 2 + 30 * mm, 0, s[1] / 2, [0, 1, 0]); return H;
  }
  const inP = (q, l) => l[0] > q.x && l[0] < q.x + q.w && l[1] > q.y - 5 && l[1] < q.y + q.h + 5;
  function paint(g, W, H) {
    hands = []; pills = []; const pad = (x, y) => { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#5b6b7d'; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = '#1d3a5f'; g.lineWidth = 1.8; g.beginPath(); g.rect(x - 5, y - 1, 10, 7); g.moveTo(x - 3, y - 1); g.lineTo(x - 3, y - 3.5); g.arc(x, y - 3.5, 3, Math.PI, 0); g.lineTo(x + 3, y - 1); g.stroke() };
    const it = item(), s = it && itSize(it, P); if (!P.room.lk) for (const q of Ph.its(P.room)) if (q.lk && q !== it) { const z = itSize(q, P), p = z && T.proj(at(q, 0, z[2], 0)); if (p) pad(...p) } if (!s) return;
    const lk = isLk(it, P), C = [0, 1, 2, 3, 4, 5, 6, 7].map(i => T.proj(at(it, (i & 1 ? 1 : -1) * s[0] / 2, i & 2 ? s[2] : 0, (i & 4 ? 1 : -1) * s[1] / 2))); if (C.some(c => !c)) return;
    g.lineWidth = 1.8; g.strokeStyle = lk ? '#5b6b7d' : '#1f6fe0'; g.setLineDash(lk ? [5, 4] : []); g.beginPath(); for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) { g.moveTo(...C[a]); g.lineTo(...C[b]) } g.stroke(); g.setLineDash([]);
    if (!lk) hands = handles(it, s); g.font = '600 15px Barlow, Helvetica, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    // tailles, chacune se touche pour taper la mesure
    const ed = !lk && canSize(it, P), tx = [['w', 'L ', s[0]], ['h', 'H ', s[2]], ['d', 'P ', s[1]]].map(([k, l, v]) => ({ k, v: fr(v, 1), s: l + fr(v, 1), w: g.measureText(l + fr(v, 1)).width + 22 })), sw = tx.reduce((a, t) => a + t.w, 0) + (lk ? 28 : 0), X = C.map(c => c[0]), Y = [...C, ...hands.map(h => h.q)].map(c => c[1]), y1 = Math.min(...Y) - 54, y2 = Math.max(...Y) + 20;
    let x = clamp((Math.min(...X) + Math.max(...X)) / 2 - sw / 2, 8, Math.max(8, W - sw - 8)), y = y1 >= 62 ? y1 : y2 <= H - 40 ? y2 : clamp(y1, 62, H - 40); const S = { x, y, w: sw, h: 34 }; g.beginPath(); g.rect(x, y, sw, 34); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = lk ? '#5b6b7d' : '#1d4f91'; g.stroke(); if (lk) { pad(x + 16, y + 17); x += 28 }
    tx.forEach((t, i) => { if (i) { g.beginPath(); g.moveTo(x, y + 7); g.lineTo(x, y + 27); g.strokeStyle = '#c3ccd6'; g.stroke() } g.fillStyle = ed ? '#1d4f91' : '#3a434c'; g.fillText(t.s, x + t.w / 2, y + 18); if (ed) pills.push({ x, y, w: t.w, h: 34, v: t.v, set: v => fieldP('it.' + t.k, v) }); x += t.w });
    // distances libres au sol, jusqu'aux murs
    if (!lk && !(G?.m && G.h && G.h.t !== 'rot')) for (const { j, p, u, b } of freeD(it, P)) { const e = it.e || 0, A = T.proj([p[0], e, p[1]]), B = T.proj([p[0] + u[0] * b, e, p[1] + u[1] * b]); if (!A || !B) continue; g.strokeStyle = '#c4301c'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); const v = fr(b), w = g.measureText(v).width + 16, q = { x: (A[0] + B[0]) / 2 - w / 2, y: (A[1] + B[1]) / 2 - 13, w, h: 26, v, set: n => planDim(`fr:${j}:${b}`, n) }; if (Math.hypot(A[0] - B[0], A[1] - B[1]) < w + 6 || q.x < 2 || q.x + w > W - 2 || q.y < 58 || q.y > H - 28 || [S, ...pills].some(o => o.x < q.x + w && o.x + o.w > q.x && o.y < q.y + 26 && o.y + o.h > q.y) || hands.some(h => h.q[0] > q.x - 14 && h.q[0] < q.x + w + 14 && h.q[1] > q.y - 14 && h.q[1] < q.y + 40)) continue; g.beginPath(); g.rect(q.x, q.y, w, 26); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.fillStyle = '#c4301c'; g.fillText(v, q.x + w / 2, q.y + 14); pills.push(q) }
    const F = T.proj(at(it, 0, 0, s[1] / 2)); for (const h of hands) {
      const [a, b] = h.q; if (h.t === 'rot' && F) { g.beginPath(); g.moveTo(...F); g.lineTo(a, b); g.strokeStyle = '#c4301c'; g.lineWidth = 1.8; g.stroke() }
      g.save(); g.translate(a, b); g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fillStyle = h.t === 'rot' ? '#fff' : h.t === 'e' ? '#23713a' : '#1d4f91'; g.fill(); g.strokeStyle = h.t === 'rot' ? '#c4301c' : '#fff'; g.lineWidth = 2; g.stroke(); g.beginPath(); if (h.t === 'rot') { g.arc(0, 0, 5.5, -.4, 4.6); g.moveTo(5.5, -6.5); g.lineTo(5.2, -2); g.lineTo(.8, -2.8) } else { g.rotate(h.an); g.moveTo(-6.5, 0); g.lineTo(6.5, 0); for (const k of [-1, 1]) { g.moveTo(k * 3, -3.5); g.lineTo(k * 6.5, 0); g.lineTo(k * 3, 3.5) } } g.lineWidth = 1.8; g.stroke(); g.restore();
    }
  }
  function down(e) {
    if (Pip.on || Cotes.tool) return false;
    const it = item(), l = T.loc(e); G = null; if (!it || isLk(it, P)) return false; let b = null; for (const h of hands) { const d = Math.hypot(h.q[0] - l[0], h.q[1] - l[1]); if (d < 25 && (!b || d < b.d)) b = { d, h } } if (b?.d > 15 && T.hit(e)?.id === it.id) b = null;                // le centre d'un petit élément sert à le déplacer
    const s = itSize(it, P), o = { l, m: 0, s, c: [it.x, it.y], e: it.e || 0 }; if (b) { G = { ...o, h: b.h, k0: b.h.t === 'rot' ? 0 : along(e, b.h.p, b.h.a) }; return true }
    const q = pills.find(q => inP(q, l)); if (q) { G = { ...o, q }; return true }
    const h = T.hit(e, 10); if (h?.id !== it.id) return false; const v = T.ray(e).d, n = Math.abs(v[1]) > .16 ? [0, 1, 0] : (k => [v[0] / k, 0, v[2] / k])(Math.hypot(v[0], v[2])), p0 = plane(e, h.p, n); if (!p0) return false; G = { ...o, mv: 1, p: h.p, p0, n }; return true;
  }
  const same = it => it.f ? P.room.it.filter(q => q.f === it.f) : [it], frame = f => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { raf = 0; f() }) };
  function move(e) {
    const g = G, l = T.loc(e), it = item(); if (!g || g.q || !it) return; if (!g.m) { if (Math.hypot(l[0] - g.l[0], l[1] - g.l[1]) < 6) return; begin(); g.m = 1; g.ride = Plan.riders(it.id) }
    const h = g.h, vk = 1 / T.mm(at(it, 0, g.s[2] / 2, 0)); let mk = 0;
    if (g.mv) { const p = plane(e, g.p, g.n); if (!p) return; const b = bb(P.room.pts); it.x = clamp(g.c[0] + p[0] - g.p0[0], b.x0 - 1500, b.x1 + 1500); it.y = clamp(g.c[1] + p[2] - g.p0[2], b.y0 - 1500, b.y1 + 1500); const tx = Pose.glide(it, P, vk, g.gl ||= { p: [...g.c] }), F = freeD(it, P); hud((tx ? tx + (F.length ? '. ' : '') : '') + (F.length ? 'Distance aux murs : ' + F.map(q => fr(q.b)).join(', ') + ' mm' : '')) }
    else if (h.t === 'rot') { const p = plane(e, [it.x, g.e, it.y], [0, 1, 0]); if (!p) return; let a = Math.atan2(-(p[0] - it.x), p[2] - it.y) * 180 / Math.PI; const n = Math.round(a / 15) * 15; if (Math.abs(a - n) < 5) a = n; it.r = (Math.round(a) + 360) % 360; hud(`${fr(it.r)}°`) }
    else { const k = along(e, h.p, h.a); if (k === null || g.k0 === null) return; const d = k - g.k0;
      if (h.t === 'e') { it.e = clamp(Math.round((g.e + d) / 10) * 10, 0, Math.max(0, P.room.h - g.s[2])); if (it.e < 12 / vk) it.e = 0; hud(`À ${fr(it.e)} mm du sol`) }
      else if (h.t === 'h') { const mx = P.room.h - (plaf(it) ? 0 : g.e); let v = Math.max(20, Math.round((g.s[2] + d) / 10) * 10); if (Math.abs(v - mx) < 13 / vk) v = mx; it.f ? resizeF(P.furn.find(f => f.id === it.f), 'H', v) : objSet(it, '', 'h', v); const z = itSize(it, P)[2]; if (plaf(it)) it.e = Math.max(0, g.e + g.s[2] - z); mk = 1; hud(`Hauteur : ${fr(z, 1)} mm`) }
      else { const i = h.t === 'w' ? 0 : 1; it.x = g.c[0]; it.y = g.c[1]; sizeIt(it, P, g.s[0], g.s[1]); const fix = rotP(i ? 0 : -h.h[0] * g.s[0] / 2, i ? -h.h[1] * g.s[1] / 2 : 0, it.r || 0, g.c), v = Plan.snapLen(it, h.h, i, Math.max(20, g.s[i] + d), fix, vk); stretch(it, P, h.h, i ? 0 : v, i ? v : 0); mk = 1; hud(`${i ? 'Profondeur' : 'Largeur'} : ${fr(itSize(it, P)[i], 1)} mm`) }
    }
    if (g.ride.length) Plan.carry(it, g.ride); restack(P); frame(() => { if (mk) T.remake(same(it)); T.place(Ph.its(P.room)) });
  }
  function up(e) { const g = G; G = null; hud(''); cancelAnimationFrame(raf); if (!g) return; if (g.m) return after(); if (g.q) return coteEd($('#pview'), g.q.x + g.q.w / 2, g.q.y + 17, g.q.v, g.q.set); if (g.mv) tap(e) }
  function cancel() { const g = G; G = null; hud(''); cancelAnimationFrame(raf); if (g?.m) { undoM(); drawP() } }
  function tap(e) { if (Pip.on) return Pip.hit3(e); if (Cotes.tool) return Cotes.tap3(e); const c = Cotes.hit3(T.loc(e)); if (c) { Plan.sel = { k: 'ct', id: c }; panelP(); return V3.req() } const h = T.hit(e, 12); Plan.sel = h ? { k: 'it', id: h.id } : null; panelP(); V3.req() }
  return { paint, down, move, up, cancel, tap, set hud(f) { hud = f }, get _h() { return hands }, get _p() { return pills } };
})();
