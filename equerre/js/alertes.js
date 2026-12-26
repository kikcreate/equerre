// Alertes pendant le dessin : flexion, pièces qui se croisent, taille des panneaux, bascule, passages et hauteurs confortables
IC.alerte = 'M12 4l9 16H3zM12 10v5M12 17.500h.01'; IC.conseil = 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 11v1.500h7V14A6 6 0 0 0 12 3z';
// ---------- flexion, découpes comprises ----------
// inertie d'une bande de panneau en x (axe u), mesurée dans la matière qui reste
function inertie(p, off, a, b, u, w, x) {
  const D = b[w] - a[w], e = b[1] - a[1]; if (!p.ref?.cuts?.length) return D * e ** 3 / 12; const nw = 14, nt = 6; let I = 0; const c = [0, 0, 0]; c[u] = x + off[u];
  for (let i = 0; i < nw; i++) { c[w] = a[w] + D * (i + .5) / nw + off[w]; let n = 0; for (let j = 0; j < nt; j++) { c[1] = a[1] + e * (j + .5) / nt + off[1]; if (Asm.solidAt(p.ref, c)) n++ } I += D / nw * (e * n / nt) ** 3 / 12 } return I;
}
// flèche au milieu d'une portée simple, en mm ; q en N/mm, fluage compris ; weak : part de matière au plus faible
function fleche(p, off, a, b, u, x0, x1, load, porte) {
  const w = u ? 0 : 2, [E, ro, k] = ELAS[p.m] || ELAS.blanc, L = x1 - x0, D = b[w] - a[w], e = b[1] - a[1], q = (load + D / 1000 * e / 1000 * ro) * 9.81 / 1000, I0 = D * e ** 3 / 12, N = p.ref?.cuts?.length ? 24 : 0; let d, weak = 1;
  if (!N) d = porte ? q * L ** 4 / (8 * E * I0) : 5 * q * L ** 4 / (384 * E * I0);
  else { d = 0; for (let i = 0; i < N; i++) { const s = L * (i + .5) / N, I = inertie(p, off, a, b, u, w, x0 + s), M = porte ? q * (L - s) ** 2 / 2 : q * s * (L - s) / 2, m = porte ? L - s : Math.min(s, L - s) / 2; weak = Math.min(weak, I / I0); d += M * m / (E * Math.max(I, I0 * .002)) * L / N } }
  return { d: d * k, weak, max: Math.floor(L * Math.cbrt(L / 200 / (d * k)) / 10) * 10 };
}
const jusque = s => s.max >= 100 ? ` Restez sous ${fr(s.max)} mm de portée, ou prenez plus épais.` : ' Ajoutez un appui, ou prenez plus épais.', sagT = (s, L, load) => s.d > L / 8 ? 'elle casserait ou plierait fortement' : `elle plierait d’environ ${fr(Math.max(1, s.d))} mm avec le temps`;
// panneaux horizontaux d'un assemblage : plus grande portée entre deux appuis, et partie qui dépasse
function portees(f, B, load) {
  const o = [], A = B.parts.filter(p => !p.deco).map(p => { const b = bb(p.poly), a = [b.x0, b.y0, p.z0], c = [b.x1, b.y1, p.z1]; return { p, a, b: c, d: c.map((v, i) => v - a[i]) } });
  const X = typeof Ap !== 'undefined' ? Ap.ext(f, B) : [];                       // meubles du dessous déclarés comme appuis
  for (const q of A) {
    if (q.p.cyl || q.p.metal || q.d[1] > 60 || q.d[1] * 4 > Math.min(q.d[0], q.d[2]) || q.p.ref?.r.some(r => Math.abs(r % 90) > .01)) continue; const u = q.d[0] >= q.d[2] ? 0 : 2, w = 2 - u; if (q.d[u] < 300) continue; const S = [];
    for (const r of [...A, ...X]) { if (r === q) continue; const ov = i => Math.min(q.b[i], r.b[i]) - Math.max(q.a[i], r.a[i]); if (Math.abs(r.b[1] - q.a[1]) < 1.5 && ov(0) > 4 && ov(2) > 4) S.push([Math.max(q.a[u], r.a[u]), Math.min(q.b[u], r.b[u])]); else if (!r.ex && ov(1) > 4 && r.a[1] < q.a[1] + 1.5) { if (ov(w) > 8 && Math.abs(r.b[u] - q.a[u]) < 1.5) S.push([q.a[u], q.a[u]]); else if (ov(w) > 8 && Math.abs(r.a[u] - q.b[u]) < 1.5) S.push([q.b[u], q.b[u]]); else if (ov(u) > 8 && (Math.abs(r.b[w] - q.a[w]) < 1.5 || Math.abs(r.a[w] - q.b[w]) < 1.5 || ov(w) > 1.5)) S.push([Math.max(q.a[u], r.a[u]), Math.min(q.b[u], r.b[u])]) } }
    if (!S.length) { const c = f.mur?.s === 'equ' && u === 0 && murCalc(B); if (c && c.n > 1) c.pts.forEach(v => S.push([v[0], v[0]])); else continue } S.sort((a, b) => a[0] - b[0]); let e = S[0][1], g = null; for (const s of S) { if (s[0] > e && (!g || s[0] - e > g[1] - g[0])) g = [e, s[0]]; e = Math.max(e, s[1]) }
    const id = q.p.ref?.id; if (g && g[1] - g[0] > 150) { const L = g[1] - g[0], s = fleche(q.p, B.off || [0, 0, 0], q.a, q.b, u, g[0], g[1], load); if (s.d > L / 200) o.push({ l: s.d > L / 100 ? 2 : 1, ids: [id], pk: q.p.k, ty: 'sag', g: s.d, gap: { u, m: (g[0] + g[1]) / 2 + (B.off || [0, 0, 0])[u] }, t: `« ${q.p.n} » : ${fr(L)} mm sans appui en ${fr(q.d[1], 1)} mm${s.weak < .6 ? ', avec une découpe qui l’affaiblit' : ''}. Avec ${fr(load)} kg par mètre, ${sagT(s, L, load)}.${jusque(s)}` }) }
    for (const [x0, x1] of [[S[0][0], q.a[u]], [e, q.b[u]]]) { const L = Math.abs(x1 - x0); if (L < 150 || L > 200 && X.length && X.some(r => Math.abs(r.b[1] - q.a[1]) < 1.5)) continue; const s = x1 > x0 ? fleche(q.p, B.off || [0, 0, 0], q.a, q.b, u, x0, x1, load, 1) : fleche(q.p, B.off || [0, 0, 0], q.a, q.b, u, x1, x0, load, 1); if (s.d > L / 100) o.push({ l: 1, ids: [id], pk: q.p.k, ty: 'porte', t: `« ${q.p.n} » dépasse de ${fr(L)} mm sans appui : le bout descendrait d’environ ${fr(Math.min(s.d, L))} mm avec ${fr(load)} kg par mètre.` }) }
  } return o;
}
// ---------- hauteurs et passages confortables ----------
const Ergo = (() => {
  const isG = it => it?.o && typeof Gens !== 'undefined' && OBJ[it.o]?.cat === 'gens', T0 = () => P.opt.tai || 1750;
  // taille : la personne placée dans le meuble ou dans la pièce, sinon la taille réglée
  const who = f => { const L = [...(f?.ob || []), ...P.room.it].filter(isG).map(it => Gens.get(it).t).filter(t => t >= 1450); return L.length ? { t: Math.max(...L), p: 1 } : { t: T0(), p: 0 } };
  const m = t => fr(t / 1000, 2) + ' m', plan = t => Math.round((t / 2 + 50) / 10) * 10, bur = t => Math.round(t * .43 / 10) * 10, reach = t => Math.round(t * 1.2 / 10) * 10;
  function furn(f, B) {
    const o = [], { t } = who(f), it = P.room.it.find(q => q.f === f.id), e = it?.e || f.mur?.e || 0, add = (t, x = {}) => o.push({ l: 0, er: 1, t, ...x });
    const lib = f.kind === 'caisson' && B.cells.some(c => c.leaf && c.node.c === 'libre'), H = f.H + e, desk = lib && f.H < 860 || f.kind === 'table' && f.H >= 600 && f.H < 850, top = f.kind === 'caisson' && f.wt > 0 && f.H > 780 && f.H < 1100 || f.kind === 'table' && f.H >= 850 && f.H < 1000;
    if (!e && desk && Math.abs(f.H - bur(t)) > 40) add(`Plateau à ${fr(f.H)} mm : pour s’asseoir et travailler à ${m(t)}, visez environ ${fr(bur(t))} mm.`, { ty: 'haut', v: bur(t) }); else if (!e && top && Math.abs(H - plan(t)) > 50) add(`Plan de travail à ${fr(H)} mm : pour une personne de ${m(t)}, environ ${fr(plan(t))} mm fatigue moins le dos.`, { ty: 'haut', v: plan(t) - e });
    if (f.kind === 'caisson') { const R = reach(t), L = B.parts.filter(p => p.cat === 'etagere' && p.or === 'h' && bb(p.poly).y1 + e > R); if (L.length) add(`${L.length > 1 ? `${L.length} étagères sont` : 'Une étagère est'} à plus de ${fr(R)} mm du sol, hors de portée sans marchepied à ${m(t)}.`, { k: L.at(-1).k });
      for (const c of B.cells) if (c.leaf && c.node.c === 'penderie') { const h = c.y1 - c.y0, k = { cel: c.path }; if (h < 950) add(`Penderie de ${fr(h)} mm de haut : chemises et vestes demandent environ 1 000 mm, robes et manteaux 1 400 mm.`, k); else if (c.y1 - 60 + e > R + 60) add(`La tringle est à environ ${fr(c.y1 - 60 + e)} mm du sol, trop haute pour ${m(t)}. Une tringle relevable, ou une étagère au-dessus, serait plus pratique.`, k) } }
    return o;
  }
  const dseg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], k = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(p[0] - a[0] - x * k, p[1] - a[1] - y * k) }, dpoly = (A, B) => Math.min(...A.flatMap(p => B.map((b, i) => dseg(p, b, B[(i + 1) % B.length]))), ...B.flatMap(p => A.map((a, i) => dseg(p, a, A[(i + 1) % A.length]))));
  const inside = (q, X, Y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > Y) !== (q[j][1] > Y) && X < (q[j][0] - q[i][0]) * (Y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c };
  // un autre élément remplit déjà l'espace entre les deux : ce n'est pas un passage
  const near = (A, B) => { let o = null; for (const [L, M] of [[A, B], [B, A]]) for (const p of L) M.forEach((a, i) => { const b = M[(i + 1) % M.length], x = b[0] - a[0], y = b[1] - a[1], k = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1), q = [a[0] + x * k, a[1] + y * k], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (!o || d < o.d - .01) o = { d, m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] } }); return o.m }, plein = (a, b, G) => { const m = near(a.c, b.c), c = i => [...a.c, ...b.c].reduce((s, p) => s + p[i], 0) / 8, n = [m[0] * .98 + c(0) * .02, m[1] * .98 + c(1) * .02]; return G.some(q => q !== a && q !== b && inside(q.c, ...n)) };
  function room(P) {
    const r = P.room, o = [], W = walls(r), L = (Ph.cur(r) ? r.it.filter(q => Ph.has(q, r.ph.v)) : r.it).map(it => { const s = itSize(it, P); return s && { it, n: s[3], e: it.e || 0, h: s[2], c: corners(it, P), f: it.f && P.furn.find(f => f.id === it.f) } }).filter(z => z && !isG(z.it) && !isSoft(z.it)), G = L.filter(z => z.e < 400 && z.e + z.h > 300 && !(z.it.o && ['siege', 'assise'].includes(OBJ[z.it.o]?.cat))), S = [];
    for (let i = 0; i < G.length; i++) for (let j = 0; j < i; j++) { if (!Ph.same(G[i].it, G[j].it, r)) continue; const d = dpoly(G[i].c, G[j].c); if (d > 120 && d < 595 && !plein(G[i], G[j], G)) S.push([d, `entre « ${G[j].n} » et « ${G[i].n} »`, G[i].it, G[j].it]) }
    for (const z of G) for (const w of W) { const D = z.c.map(p => [(p[0] - w.a[0]) * w.n[0] + (p[1] - w.a[1]) * w.n[1], (p[0] - w.a[0]) * w.u[0] + (p[1] - w.a[1]) * w.u[1]]), d = Math.min(...D.map(q => q[0])), a = Math.min(...D.map(q => q[1])), b = Math.max(...D.map(q => q[1])); if (d > 120 && d < 595 && Math.min(b, w.l) - Math.max(a, 0) > 500) { const mid = [(Math.max(a, 0) + Math.min(b, w.l)) / 2, d / 2], c = [w.a[0] + w.u[0] * mid[0] + w.n[0] * mid[1], w.a[1] + w.u[1] * mid[0] + w.n[1] * mid[1]]; if (!G.some(q => q !== z && inside(q.c, ...c))) S.push([d, `entre « ${z.n} » et le mur`, z.it]) } }
    S.sort((a, b) => a[0] - b[0]).slice(0, 6).forEach(([d, t, it, it2]) => o.push({ l: 0, er: 1, it, it2, t: `Passage de ${fr(d)} mm ${t}. Comptez 600 mm pour passer, 800 mm pour être à l’aise.` }));
    for (const a of L) if (!a.e && a.f?.wt > 0 && a.h > 780) for (const b of L) { const g = b.e - a.h; if (b === a || g < 1 || g >= 445 || !b.c.some(p => inside(a.c, ...p)) && !a.c.some(p => inside(b.c, ...p)) && dpoly(a.c, b.c) > 1) continue; if (b.f) o.push({ l: 0, er: 1, it: b.it, it2: a.it, t: `Il reste ${fr(g)} mm entre le plan de travail et « ${b.n} ». On prévoit d’habitude 500 à 600 mm.` }) }
    return o;
  }
  return { furn, room, who, T0, isG };
})();
// ---------- pastille et liste ----------
const Al = (() => {
  let L = [], T = 0, seen = null, ctx = ''; const key = c => (c.it?.id || c.f?.id || '') + '|' + c.t.replace(/[\d\s,.]+/g, '#'), off = c => (P.opt.alx || []).includes(key(c));
  const big = f => { const o = P.opt; return Bcache(f).parts.filter(p => !p.deco && !solid(p) && Math.max(p.L, p.l) > 0 && !([[p.L, p.l], ...(MATS[p.m]?.g ? [] : [[p.l, p.L]])].some(([a, b]) => a <= o.pl - 2 * o.af && b <= o.pw - 2 * o.af))) };
  function furn(f) {
    const B = Bcache(f), o = checkF(f, B, P.opt.load || 20), G = big(f); if (G.length) o.push({ l: 2, ps: [G[0]], t: `« ${G[0].n} », ${fr(G[0].L)} × ${fr(G[0].l)} mm, ne tient pas dans un panneau de ${fr(P.opt.pl)} × ${fr(P.opt.pw)} mm.${G.length > 1 ? ` ${G.length - 1} autre${G.length > 2 ? 's' : ''} pièce${G.length > 2 ? 's' : ''} aussi.` : ''}`, k: G[0].k, ids: G[0].ref && f.kind === 'libre' ? [G[0].ref.id] : null }); o.push(...Fx.alerts(f, B)); return o.concat(Ergo.furn(f, B)).map(c => ({ ...c, f }));
  }
  function all() { if (mode === 'meubles') { const f = F0(); return f && !f.dj ? furn(f) : [] } return mode === 'plan' ? checkRoom(P, P.opt.load || 20).concat(Ergo.room(P)) : [] }
  function list() { if (!P) return []; let o = []; try { o = all() } catch (e) { console.error(e) } return o.sort((a, b) => b.l - a.l) }
  const act = () => L.filter(c => !off(c));
  function plan() { clearTimeout(T); if (!Rg.v.al || mode !== 'meubles' && mode !== 'plan') { L = []; return chip() } T = setTimeout(run, 350) }
  function run() {
    if (document.body.classList.contains('dr')) return plan(); L = list(); chip(); const c = P.id + mode + (mode === 'meubles' ? cur : ''), K = new Set(act().filter(q => q.l > 1).map(key)); if (c === ctx && Rg.v.al === 2 && seen && !$('#toast').classList.contains('on')) { const n = act().find(q => q.l > 1 && !seen.has(key(q))); if (n) toast(n.t.split(/\.(?= [A-ZÉÀ])/)[0] + '.', 6000, Corr.can(n) ? ['Corriger', () => Corr.open(n)] : ['Voir', () => Cible.show(n)]) } ctx = c; seen = K;
  }
  function chip() {
    for (const [m, v] of [['meubles', '#mview'], ['plan', '#pview']]) { let e = $(v + ' .alr'); const A = m === mode ? act() : [], n = A.filter(c => c.l).length, k = A.length - n; if (!A.length) { if (e) e.hidden = true; continue } if (!e) { e = document.createElement('button'); e.className = 'alr'; e.onclick = box; $(v).append(e) } e.hidden = false; e.classList.toggle('w', !!n); e.classList.toggle('g', A.some(c => c.l > 1)); e.innerHTML = ic(n ? 'alerte' : 'conseil') + (n ? `${n} alerte${n > 1 ? 's' : ''}` : `${k} conseil${k > 1 ? 's' : ''}`) }
  }
  function go(c) {
    const d = $('#dlg'); if (d.open) d.close(); if (c.it && P.room.it.some(q => q.id === c.it.id)) { setMode('plan'); Plan.sel = { k: 'it', id: c.it.id }; return drawP() } if (!c.f) return; cur = c.f.id; selC = []; cutOn = ''; if (c.jon) { mv = '3d'; setMode('meubles'); fxOn = true; openD.fix = true; fxS = null; Fx.tap(c.jon); return drawM() } if (mode !== 'meubles') setMode('meubles');
    if (isA(c.f) && c.ids) { mv = '3d'; multiA = c.ids.length > 1; selA = c.ids.filter(Boolean); return drawM() } if (c.k && !isA(c.f)) { multiA = false; if (mv !== '3d') mv = 'int'; return El.pick(c.k) } if (c.cel) { mv = 'int'; selC = c.cel; selE = null; return drawM() } if (c.open) { openD[c.open] = true; drawM(); return setTimeout(() => $(`#mpanel [data-d=${c.open}]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 30) } drawM();
  }
  // corrections en un geste
  const FX = { fixe: ['Décaler les vis', c => { go({ f: c.f, jon: c.jon }); Fx.click({ fk: 'ecar' }) }], fixc: ['Prendre les dimensions conseillées', c => { go({ f: c.f, jon: c.jon }); Fx.click({ fk: 'cons' }) }], mur: ['Prévoir la fixation au mur', c => { const f = c.f; edit(() => { f.mur = Mu.def(f) }); go({ f, open: 'mur' }) }], sep: ['Ajouter une séparation', c => { selC = c.cel; if (nodeAt(c.f, selC)?.s === undefined) cellOp('sc') }], vpl: ['Prolonger jusqu’en bas', () => Fx.click({ fk: 'vpl' })] };
  const row = (c, i, only) => `<div class="c${c.l}${c.er ? ' er' : ''}"><b>${c.l > 1 ? 'À corriger' : c.l ? 'À vérifier' : 'Conseil'}</b><div class="cir"><button class="cib" data-i="${i}" aria-label="Voir où c’est">${Cible.pic(c)}</button><div><p>${esc(c.t)}</p>${Cible.legend(c)}</div></div><div class="row">${c.it || c.k || c.ids?.[0] || c.cel || c.open || c.jon || c.f ? `<button class="b" data-i="${i}">Voir</button>` : ''}${c.fx && FX[c.fx] ? `<button class="b pri" data-x="${i}">${FX[c.fx][0]}</button>` : ''}${Corr.can(c) || c.all ? `<button class="b${c.fx && FX[c.fx] ? '' : ' pri'}" data-co="${i}">${c.fx && FX[c.fx] ? 'Autres solutions' : c.all ? 'Corriger la première' : 'Corriger'}</button>` : ''}<button class="b" data-g="${i}">Ignorer</button></div></div>`;
  // place la vue sur le meuble ou le plan concerné
  const at = c => { if (c.f) { cur = c.f.id; selC = []; if (mode !== 'meubles') setMode('meubles') } else if (mode !== 'plan') setMode('plan') };
  const mute = c => { (P.opt.alx ||= []).push(key(c)); touch() };
  // ce qui vient d'être fait, en haut de la fenêtre, avec de quoi l'annuler
  function note(t, u) { const d = $('#dlg'), e = document.createElement('div'); if (!d.open) return toast(t); e.className = 'warn ok con'; e.setAttribute('role', 'status'); e.innerHTML = `<p>${esc(t)}</p>${u ? '<button class="b">Annuler</button>' : ''}`; if (u) $('button', e).onclick = () => { d.close(); u() }; $('.dc', d).prepend(e) }
  const again = (t, u) => { box(); if (t) note(t, u) };
  function box() {
    L = list(); const A = act(), G = Corr.same(A), n = L.length - A.length, w = Ergo.who(mode === 'meubles' ? F0() : null); chip();
    dialog(mode === 'meubles' && F0() ? `Alertes : ${F0().name}` : 'Alertes et conseils', `<div class="g2">${Sx('alod', 'Charge sur les étagères', P.opt.load || 20, LOADS)}${w.p ? `<label class="f">Taille de la personne<output class="ro">${fr(w.t / 1000, 2)} m, celle placée ici</output></label>` : Sx('altl', 'Taille de la personne', w.t, [1500, 1550, 1600, 1650, 1700, 1750, 1800, 1850, 1900, 1950, 2000].map(v => [v, fr(v / 1000, 2) + ' m']))}</div>${G.length > 1 ? `<button class="b pri cob" data-k="co">${ic('corr')}Corriger les ${G.length} problèmes de place</button>` : ''}${A.length ? `<div class="ctl alc">${A.map((c, i) => row(c, i, 1)).join('')}</div>` : '<p><b>Rien à signaler.</b></p>'}${n ? `<button class="b" data-k="all">Revoir ${n > 1 ? `les ${n} alertes ignorées` : 'l’alerte ignorée'}</button>` : ''}<p class="hint">Calculs indicatifs, avec des valeurs moyennes. « Contrôler » vérifie en plus tout le projet. Ces alertes se règlent dans Paramètres.</p>`, d => {
      $('#alod', d).onchange = e => { P.opt.load = +e.target.value; touch(); box() }; const t = $('#altl', d); if (t) t.onchange = () => { P.opt.tai = +t.value; touch(); box() };
      d.addEventListener('click', e => { const q = e.target.closest('button')?.dataset; if (!q) return; if (q.i !== undefined) return Cible.show(A[q.i], A); if (q.k === 'co') { d.close(); return Corr.all(again) } if (q.co !== undefined) { d.close(); return Corr.open(A[q.co], again) } if (q.x !== undefined) { d.close(); FX[A[q.x].fx][1](A[q.x]) } if (q.g !== undefined) { mute(A[q.g]); box() } if (q.k === 'all') { const K = new Set(L.map(key)); P.opt.alx = P.opt.alx.filter(k => !K.has(k)); touch(); box() } });
    });
  }
  return { plan, run, box, list, go, act, all, act2: () => all().filter(c => !off(c)), mute, at, note, again, get L() { return L }, FX, big };
})();
const LOADS = [[10, 'Légère, 10 kg par mètre'], [20, 'Vêtements ou vaisselle, 20 kg par mètre'], [35, 'Livres, 35 kg par mètre'], [60, 'Très lourde, 60 kg par mètre']];
