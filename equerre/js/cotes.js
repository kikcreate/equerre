// Cotes du plan et de la 3D : à montrer ou à cacher, et cotes placées entre deux points
// P.room.ct = [{ id, a, b, m: 'h' à plat | 'v' en hauteur | 'd' en ligne droite, o: décalage dans le plan }]. Un point suit l'élément, l'angle ou l'ouverture qu'il touche.
const Cotes = (() => {
  let tool = null, lab3 = []; const DEF = { d2: { p: 1, m: 0, u: 1 }, d3: { p: 0, m: 0, u: 1 } }, on = (r, d, k) => (r.cs?.[d]?.[k] ?? DEF[d][k]) ? 1 : 0;
  // position [x, hauteur, y] d'un point accroché
  function pos(a, P) {
    const r = P.room; if (!a) return null; if (a.p) return a.p; if (a.i) { const it = r.it.find(q => q.id === a.i), s = it && itSize(it, P); if (!s) return null; const q = rotP(a.u[0] * s[0], a.u[2] * s[1], it.r || 0, [it.x, it.y]); return [q[0], (it.e || 0) + a.u[1] * s[2], q[1]] }
    if (a.o) { const q = r.op.find(o => o.id === a.o), w = q && walls(r)[q.w]; if (!w) return null; const s = q.p + a.s * q.l / 2; return [w.a[0] + w.u[0] * s, (q.s || 0) + a.z * q.h, w.a[1] + w.u[1] * s] }
    if (a.c !== undefined) { const p = r.pts[a.c]; return p ? [p[0], a.z ? r.h : 0, p[1]] : null } if (a.w !== undefined) { const w = walls(r)[a.w]; return w ? [w.a[0] + w.u[0] * Math.min(a.t, w.l), Math.min(a.z || 0, r.h), w.a[1] + w.u[1] * Math.min(a.t, w.l)] : null } return null;
  }
  // segment mesuré : les deux bouts, la valeur, et le point rejoint en pointillé
  function seg_(c, P) { const A = pos(c.a, P), B = pos(c.b, P); if (!A || !B) return null; const E = c.m === 'v' ? [A[0], B[1], A[2]] : c.m === 'h' ? [B[0], A[1], B[2]] : B; return { A, E, B, v: Math.hypot(E[0] - A[0], E[1] - A[1], E[2] - A[2]), ho: Math.hypot(B[0] - A[0], B[2] - A[2]) } }
  const mm = v => fr(v < 100 ? v : Math.round(v)), list = P => (P.room.ct || []).map(c => ({ c, s: seg_(c, P) })).filter(q => q.s);
  // ---------- plan ----------
  function draw2(P, d, S, sel) {
    const r = P.room; if (on(r, 'd2', 'u')) for (const { c, s } of list(P)) { if (c.m === 'v' || s.ho < 1) continue; const { A, B } = s, x = sel?.k === 'ct' && sel.id === c.id; if (x) { const l = s.ho, n = [-(B[2] - A[2]) / l * (c.o || 0), (B[0] - A[0]) / l * (c.o || 0)]; d.line(A[0] + n[0], A[2] + n[1], B[0] + n[0], B[2] + n[1], .8, { c: '#f3b9ae' }) } d.dim(A[0], A[2], B[0], B[2], (c.o || 0) / S, mm(s.ho), 'ct:' + c.id) }
    if (on(r, 'd2', 'm')) for (const it of inOrder(r.it)) { const s = itSize(it, P); if (!s || Math.max(s[0], s[1]) < 60) continue; const t = `${fr(s[0])} × ${fr(s[1])}`, k = Math.min(2, 2 * s[0] / textW(t, 2.1 * S)); if (k < .8) continue; let a = (((it.r || 0) % 180) + 180) % 180; if (a > 90) a -= 180; const q = a * Math.PI / 180, z = 3.4 * S; d.text(it.x - Math.sin(q) * z, it.y + Math.cos(q) * z, t, k, { r: a, c: '#c4301c' }) }
  }
  // points où une cote s'accroche
  function anchors(P, z3) {
    const r = P.room, o = []; r.pts.forEach((_, i) => { o.push({ c: i, z: 0 }); if (z3) o.push({ c: i, z: 1 }) }); for (const q of r.op) for (const s of [-1, 1]) for (const z of z3 ? [0, 1] : [0]) o.push({ o: q.id, s, z });
    for (const it of r.it) { if (!itSize(it, P)) continue; for (const x of [-.5, 0, .5]) for (const y of [-.5, 0, .5]) for (const z of z3 ? [0, 1] : [0]) { if (!x && !y && z3) continue; o.push({ i: it.id, u: [x, z, y] }) } } return o;
  }
  function snap2(w, k, V) {                                                        // k : pixels par mm
    const D = q => Math.hypot(q[0] - w[0], q[2] - w[1]); let b = null; for (const a of anchors(V)) { const p = pos(a, V), d = D(p) * k; if (d < 22 && (!b || d < b.d)) b = { a, d } } if (b) return b.a;
    for (const l of walls(V.room)) { const t = clamp((w[0] - l.a[0]) * l.u[0] + (w[1] - l.a[1]) * l.u[1], 0, l.l), d = Math.hypot(l.a[0] + l.u[0] * t - w[0], l.a[1] + l.u[1] * t - w[1]) * k; if (d < 16 && (!b || d < b.d)) b = { a: { w: l.i, t: Math.round(t), z: 0 }, d } } if (b) return b.a;
    for (const it of V.room.it) { const s = itSize(it, V); if (!s) continue; const q = rotP(w[0] - it.x, w[1] - it.y, -(it.r || 0), [0, 0]), u = [q[0] / s[0], q[1] / s[1]]; if (Math.abs(u[0]) > .5 + 8 / k / s[0] || Math.abs(u[1]) > .5 + 8 / k / s[1]) continue; const e = [[0, .5 - Math.abs(u[0]), s[0]], [1, .5 - Math.abs(u[1]), s[1]]].map(([i, v, l]) => [i, v * l * k]).sort((a, b) => a[1] - b[1])[0]; if (e[1] < 14) u[e[0]] = Math.sign(u[e[0]]) * .5; return { i: it.id, u: [clamp(u[0], -.5, .5), 0, clamp(u[1], -.5, .5)] } }
    return { p: [Math.round(w[0] / 10) * 10, 0, Math.round(w[1] / 10) * 10] };
  }
  function put(a, d3) {
    if (!tool.a) { tool.a = a; bar(); return redraw() } const V = Ph.P(P), A = pos(tool.a, V), B = pos(a, V); if (!A || !B) { tool.a = a; return redraw() } const h = Math.hypot(B[0] - A[0], B[2] - A[2]), v = Math.abs(B[1] - A[1]); if (Math.hypot(h, v) < 3) return toast('Les deux points sont au même endroit. Touchez un autre point.');
    if (!d3 && a.w !== undefined || !d3 && tool.a.w !== undefined || !d3 && (a.p || tool.a.p)) ortho(tool.a, a, V); const c = { id: uid(), a: tool.a, b: a, m: !d3 ? 'h' : v > h * 3 ? 'v' : h > v * 3 ? 'h' : 'd', o: 0 }; if (c.a.i && c.a.i === c.b.i) { const it = P.room.it.find(q => q.id === c.a.i), A2 = pos(c.a, V), B2 = pos(c.b, V), n = [-(B2[2] - A2[2]) / (h || 1), (B2[0] - A2[0]) / (h || 1)], m = [(A2[0] + B2[0]) / 2 - it.x, (A2[2] + B2[2]) / 2 - it.y]; c.o = (m[0] * n[0] + m[1] * n[1] < 0 ? -1 : 1) * 160 }
    const k = d3 ? 'd3' : 'd2'; tool.a = null; edit(() => { (P.room.ct ||= []).push(c); ((P.room.cs ||= {})[k] ||= {}).u = 1 }); bar();
  }
  // un point libre s'aligne sur l'autre s'il est presque en face
  function ortho(a, b, V) { const f = b.p || b.w !== undefined ? [b, a] : [a, b], A = pos(f[1], V), B = pos(f[0], V), dx = Math.abs(A[0] - B[0]), dy = Math.abs(A[2] - B[2]), t = Math.min(dx, dy); if (t < 1 || t > Math.max(dx, dy) * .06) return; const q = dx < dy ? [A[0], B[2]] : [B[0], A[2]]; if (f[0].p) f[0].p = [q[0], 0, q[1]]; else { const w = walls(V.room)[f[0].w], n = Math.abs((q[0] - w.a[0]) * w.n[0] + (q[1] - w.a[1]) * w.n[1]); if (n < 2) f[0].t = clamp((q[0] - w.a[0]) * w.u[0] + (q[1] - w.a[1]) * w.u[1], 0, w.l) } }
  const tap2 = (w, k) => put(snap2(w, k, Ph.P(P)));
  function tap3(e) {
    const T = V3.room3, l = T.loc(e), V = Ph.P(P), h = T.at(e), ey = T.eye(), dist = p => Math.hypot(p[0] - ey[0], p[1] - ey[1], p[2] - ey[2]); let b = null; for (const a of anchors(V, 1)) { const p = pos(a, V), q = T.proj(p); if (!q) continue; const d = Math.hypot(q[0] - l[0], q[1] - l[1]); if (d > 24 || h && dist(p) > dist(h.p) + 250) continue; if (!b || d < b.d - .5 || d < b.d + 4 && dist(p) < dist(pos(b.a, V)) - 20) b = { a, d } } if (b) return put(b.a, 1);
    if (!h) return toast('Touchez un meuble, un objet, un mur ou le sol.'); const it = h.it && V.room.it.find(q => q.id === h.it); if (it) { const s = itSize(it, V), q = rotP(h.p[0] - it.x, h.p[2] - it.y, -(it.r || 0), [0, 0]); return put({ i: it.id, u: [clamp(q[0] / s[0], -.5, .5), clamp((h.p[1] - (it.e || 0)) / s[2], 0, 1), clamp(q[1] / s[1], -.5, .5)] }, 1) } put({ p: h.p.map(v => Math.round(v)) }, 1);
  }
  // ---------- 3D ----------
  // trait de cote avec sa valeur ; sert aussi aux meubles
  function pen(g, W, H, k = 1) {
    const pj = p => V3.room3.projW(p, W, H), boxes = [];
    return (A, B, t, o = {}) => {
      const a = pj(A), b = pj(B); if (!a || !b) return; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < (o.min ?? 26) * k) return; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let n = [-u[1], u[0]]; const m0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (o.from) { const c = pj(o.from); if (c && (m0[0] - c[0]) * n[0] + (m0[1] - c[1]) * n[1] < 0) n = n.map(v => -v) } const f = (o.off || 0) * k, p = [a[0] + n[0] * f, a[1] + n[1] * f], q = [b[0] + n[0] * f, b[1] + n[1] * f], w = g.measureText(t).width + 12 * k, x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, R = { x: x - w / 2, y: y - 10 * k, w, h: 20 * k };
      if (x < 0 || y < 0 || x > W || y > H) return; if (!o.force && boxes.some(z => z.x < R.x + R.w && z.x + z.w > R.x && z.y < R.y + R.h && z.y + z.h > R.y)) return; boxes.push(R); g.strokeStyle = '#ffffffd0'; g.lineWidth = 4 * k; const path = () => { g.beginPath(); g.moveTo(...p); g.lineTo(...q); for (const e of [p, q]) { g.moveTo(e[0] - (n[0] + u[0]) * 5 * k, e[1] - (n[1] + u[1]) * 5 * k); g.lineTo(e[0] + (n[0] + u[0]) * 5 * k, e[1] + (n[1] + u[1]) * 5 * k) } g.stroke() }; path(); g.strokeStyle = o.sel ? '#1f6fe0' : '#c4301c'; g.lineWidth = (o.sel ? 2.6 : 1.5) * k; path();
      if (o.to) { const z = pj(o.to); if (z && Math.hypot(z[0] - b[0], z[1] - b[1]) > 4) { g.setLineDash([4 * k, 3 * k]); g.lineWidth = k; g.beginPath(); g.moveTo(...b); g.lineTo(...z); g.stroke(); g.setLineDash([]) } } g.fillStyle = '#fff'; g.fillRect(R.x, R.y, R.w, R.h); g.fillStyle = o.sel ? '#1f6fe0' : '#c4301c'; g.fillText(t, x, y + k); return R;
    };
  }
  function paint3(g, W, H, P0, k = 1) {
    lab3 = []; if (!P0 || Ty.off(P0.room, 'cot')) return; const P = Ph.P(P0), r = P.room, pj = p => V3.room3.projW(p, W, H); g.save(); g.font = `600 ${14 * k}px Barlow, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const line = pen(g, W, H, k);

    if (on(r, 'd3', 'u')) for (const { c, s } of list(P)) { const R = line(s.A, s.E, mm(s.v), { min: 8, force: 1, to: c.m === 'd' ? null : s.B, sel: Plan.sel?.k === 'ct' && Plan.sel.id === c.id }); if (R) lab3.push({ ...R, id: c.id }) }
    const ey = V3.room3.eye(); if (on(r, 'd3', 'p')) { let best = null; for (const w of walls(r)) { const f = (ey[0] - w.a[0]) * w.n[0] + (ey[2] - w.a[1]) * w.n[1] > 0; line([w.a[0], 0, w.a[1]], [w.b[0], 0, w.b[1]], fr(w.l), { force: 1 }); if (!f) continue; for (const p of [w.a, w.b]) { const q = pj([p[0], r.h / 2, p[1]]); if (q && (!best || q[0] < best.x)) best = { x: q[0], p } } for (const q of r.op) if (q.w === w.i) { const at = (s, z) => [w.a[0] + w.u[0] * s, z, w.a[1] + w.u[1] * s], a = q.p - q.l / 2, b = q.p + q.l / 2, t = (q.s || 0) + q.h; line(at(a, t), at(b, t), fr(q.l)); line(at(b, q.s || 0), at(b, t), fr(q.h)) } } if (best) line([best.p[0], 0, best.p[1]], [best.p[0], r.h, best.p[1]], fr(r.h), { force: 1 }) }
    if (on(r, 'd3', 'm')) { const L = r.it.map(it => ({ it, s: itSize(it, P) })).filter(q => q.s && Math.max(...q.s.slice(0, 3)) >= 200 && q.it.id !== (Plan.sel?.k === 'it' && k === 1 ? Plan.sel.id : '')).map(q => ({ ...q, d: Math.hypot(q.it.x - ey[0], (q.it.e || 0) + q.s[2] / 2 - ey[1], q.it.y - ey[2]) })).sort((a, b) => a.d - b.d); for (const { it, s } of L) { const at = (x, y, z) => { const p = rotP(x * s[0] / 2, z * s[1] / 2, it.r || 0, [it.x, it.y]); return [p[0], (it.e || 0) + y * s[2], p[1]] }, c = at(0, .5, 0), D = p => Math.hypot(p[0] - ey[0], p[1] - ey[1], p[2] - ey[2]), ne = (A, B) => D(A) < D(B) ? 1 : 0, z = D(at(0, .5, 1)) < D(at(0, .5, -1)) ? 1 : -1, x = D(at(1, .5, 0)) < D(at(-1, .5, 0)) ? 1 : -1; line(at(-1, 0, z), at(1, 0, z), fr(s[0]), { from: c, off: 9 }); line(at(x, 0, -1), at(x, 0, 1), fr(s[1]), { from: c, off: 9 }); if (s[2] > 40) line(at(x, 0, -z), at(x, 1, -z), fr(s[2]), { from: c, off: 9 }) } }
    g.restore();
  }
  // pendant la pose : points d'accroche et premier point
  function marks3(g) { if (!tool) return; const V = Ph.P(P); g.fillStyle = '#1f6fe0'; for (const a of anchors(V, 1)) { const q = V3.room3.proj(pos(a, V)); if (q) { g.globalAlpha = .55; g.beginPath(); g.arc(...q, 2.6, 0, 7); g.fill() } } g.globalAlpha = 1; const p = tool.a && pos(tool.a, V), q = p && V3.room3.proj(p); if (q) { g.beginPath(); g.arc(...q, 8, 0, 7); g.fillStyle = '#c4301c'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke() } }
  function marks2(k) { if (!tool) return ''; const V = Ph.P(P), C = (p, r, f, s = '') => `<circle cx="${p[0]}" cy="${p[2]}" r="${r / k}" fill="${f}" ${s}/>`; let h = anchors(V).map(a => C(pos(a, V), 3, '#1f6fe0', 'fill-opacity=".55"')).join(''); const p = tool.a && pos(tool.a, V); return h + (p ? C(p, 8, '#c4301c', `stroke="#fff" stroke-width="${2 / k}"`) : '') }
  const hit3 = l => lab3.find(q => l[0] > q.x - 6 && l[0] < q.x + q.w + 6 && l[1] > q.y - 8 && l[1] < q.y + q.h + 8)?.id;
  function hit2(w, k) { const V = Ph.P(P); if (!on(V.room, 'd2', 'u') || Ty.off(V.room, 'cot')) return null; let b = null; for (const { c, s } of list(V)) { if (c.m === 'v' || s.ho < 1) continue; const { A, B } = s, u = [(B[0] - A[0]) / s.ho, (B[2] - A[2]) / s.ho], n = [-u[1], u[0]], x = w[0] - A[0] - n[0] * (c.o || 0), y = w[1] - A[2] - n[1] * (c.o || 0), t = x * u[0] + y * u[1], d = Math.abs(x * n[0] + y * n[1]) * k; if (t > -8 / k && t < s.ho + 8 / k && d < 13 && (!b || d < b.d)) b = { d, id: c.id } } return b?.id }
  function drag2(id, w) { const c = P.room.ct.find(q => q.id === id), s = c && seg_(c, Ph.P(P)); if (!s) return; const n = [-(s.B[2] - s.A[2]) / s.ho, (s.B[0] - s.A[0]) / s.ho]; c.o = Math.round(((w[0] - s.A[0]) * n[0] + (w[1] - s.A[2]) * n[1]) / 10) * 10; if (Math.abs(c.o) < 25) c.o = 0 }
  // ---------- réglages ----------
  const redraw = () => pv === '3d' ? V3.req() : Plan.draw();
  const bar = () => { const e = $('#ptool'); if (!e) return; e.hidden = !tool; if (tool) e.innerHTML = `<span class="msg">${ic('cote')}${tool.a ? 'Touchez le 2e point' : 'Touchez le 1er point'}</span><button class="b" data-ct="stop">Terminer</button>` };
  const stop = () => { if (!tool) return; tool = null; bar(); redraw() }, start = () => { Pip.stop(); Plan.sel = null; tool = { a: null }; bar(); panelP(); redraw() };
  function box() {
    const d3 = pv === '3d', k = d3 ? 'd3' : 'd2', r = P.room, n = r.ct?.length || 0, c = (i, l, s) => `<label class="ck"><input type="checkbox" id="cs.${i}"${on(r, k, i) ? ' checked' : ''}><span>${l}<small>${s}</small></span></label>`;
    dialog(d3 ? 'Cotes de la vue 3D' : 'Cotes du plan', `${c('p', 'La pièce', 'Murs, portes, fenêtres' + (d3 ? ', hauteur sous plafond' : ''))}${c('m', 'Les meubles et les objets', d3 ? 'Largeur, profondeur et hauteur' : 'Largeur × profondeur')}${c('u', `Mes cotes${n ? ` (${n})` : ''}`, 'Celles que vous placez entre deux points')}<div class="row"><button class="b pri" data-k="add"${r.lk ? ' disabled' : ''}>${ic('plus')}Placer une cote</button>${n && !r.lk ? '<button class="b dan" data-k="clr">Effacer mes cotes</button>' : ''}</div><p class="hint">Ce choix vaut pour ${d3 ? 'la 3D' : 'le plan'}. ${d3 ? 'Le plan' : 'La 3D'} a le sien. Les cotes visibles apparaissent aussi dans vos captures.</p>`, d => {
      d.addEventListener('change', e => { const [a, i] = e.target.id.split('.'); if (a !== 'cs') return; ((r.cs ||= {})[k] ||= {})[i] = e.target.checked ? 1 : 0; touch(); redraw() }); d.addEventListener('click', e => { const q = e.target.closest('[data-k]')?.dataset.k; if (!q) return; d.close(); if (q === 'add') start(); if (q === 'clr') { edit(() => { delete P.room.ct; Plan.sel = null }); lost('Cotes effacées') } });
    });
  }
  function form(id) { const c = P.room.ct?.find(q => q.id === id), s = c && seg_(c, Ph.P(P)); if (!s) return ''; return `<h2>Cote : ${mm(s.v)} mm</h2>${Sx('ct.m', 'Mesure', c.m, [['h', 'À plat'], ['v', 'En hauteur'], ['d', 'En ligne droite']])}<div class="g2" style="margin-top:8px">${F('ct.o', 'Décalage dans le plan', c.o || 0)}</div><p class="hint">La cote suit les meubles et les murs qu’elle touche. Dans le plan, glissez-la pour l’écarter.${c.m === 'v' ? ' Une cote en hauteur se voit seulement en 3D.' : ''}</p><div class="row"><button class="b dan" data-x="delct">Supprimer</button></div>` }
  function set(id, k, val) { const c = P.room.ct?.find(q => q.id === id); if (!c) return; if (k === 'm') c.m = val; if (k === 'o') { const v = parseFloat(String(val).replace(',', '.')); c.o = Number.isFinite(v) ? clamp(Math.round(v), -5000, 5000) : 0 } }
  const del = id => { edit(() => { P.room.ct = P.room.ct.filter(q => q.id !== id); if (!P.room.ct.length) delete P.room.ct; Plan.sel = null }); lost('Cote supprimée') };
  // retire les cotes accrochées à un élément supprimé
  const tidy = P => { const r = P.room; if (!r.ct) return; const I = new Set([...r.it, ...r.op].map(q => q.id)); r.ct = r.ct.filter(c => [c.a, c.b].every(a => (!a.i || I.has(a.i)) && (!a.o || I.has(a.o)) && (a.c === undefined || a.c < r.pts.length) && (a.w === undefined || a.w < r.pts.length))); if (!r.ct.length) delete r.ct };
  return { pen, on: (d, k) => on(P.room, d, k), get tool() { return !!tool }, draw2, paint3, marks2, marks3, tap2, tap3, hit2, hit3, drag2, box, start, stop, form, set, del, tidy, pos, seg: seg_, _anch: anchors };
})();
