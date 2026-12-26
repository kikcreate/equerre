// Temps de fabrication : estimation par meuble d'après ses pièces, ses usinages et sa pose, à reprendre dans le devis
IC.montre = 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 9v4l3 2M9 2h6';
const Tm = (() => {
  const R0 = { prep: 30, piece: 5, chant: 4, dc: 10, trou: 1, mont: 6, porte: 15, tir: 25, led: 30, fin: 0, pose: 60, mur: 30 };
  const N = { prep: ['Préparation et tracé', 'par meuble'], piece: ['Découpe', 'par pièce'], chant: ['Plaquage des chants', 'par pièce plaquée'], dc: ['Découpe spéciale, rainure, arrondi', 'chacune'], trou: ['Perçage', 'par trou'], mont: ['Montage', 'par pièce'], porte: ['Porte posée et réglée', 'chacune'], tir: ['Tiroir monté et réglé', 'chacun'], led: ['Éclairage', 'par meuble éclairé'], fin: ['Finition : ponçage, vernis, peinture', 'par m² de panneau'], pose: ['Pose sur place', 'par meuble'], mur: ['Fixation au mur', 'par meuble fixé'] };
  const rate = () => { let s = {}; try { s = JSON.parse(localStorage.getItem('eq-tps') || '{}') } catch { } return { ...R0, ...s, ...(P.opt.tps || {}) } };
  const G = [['Débit et chants', ['prep', 'piece', 'chant']], ['Usinages', ['dc', 'trou']], ['Montage', ['mont', 'porte', 'tir', 'led']], ['Finition', ['fin']], ['Pose', ['pose', 'mur']]];
  // l : { f, B, q } comme dans usedFurn ; minutes par poste, pour tous les exemplaires
  function est({ f, B, q = 1 }) {
    const r = rate(), L = B.parts.filter(p => !p.deco && !p.old), c = Object.fromEntries(Object.keys(R0).map(k => [k, 0])); c.prep = 1; c.piece = L.length; c.chant = L.filter(p => p.ch && /[1-4a-zà-ÿ]/i.test(p.ch) && !/^(sans|aucun)/i.test(p.ch)).length; c.dc = L.reduce((s, p) => s + (p.dc?.length || (p.biais ? 1 : 0)), 0);
    try { c.trou = (B.pl ? B.pl() : Jt.holes(B)).L.reduce((s, q) => s + q.H.reduce((a, h) => a + (h.t === 'taq' ? .15 : h.t === 'poi' || h.t === 'char' ? 0 : 1), 0), 0) } catch { } const T = L.filter(p => p.n === 'Façade de tiroir').length, D = L.filter(p => p.cat === 'facade' && p.mv && p.n !== 'Façade de tiroir').length; c.tir = T; c.porte = D; c.mont = L.filter(p => p.cat !== 'facade' && p.cat !== 'tiroir').length; c.led = f.led || f.eli?.length ? 1 : 0; c.fin = Fi.on(f) ? B._p ? Math.max(0, Fi.area(B._s.f) - Fi.area(B._p.f)) : Fi.area(f) : r.fin ? L.reduce((s, p) => s + p.L * p.l / 1e6, 0) : 0; if (Fi.on(f)) r.fin ||= 15; c.pose = 1; c.mur = f.mur && !B._p ? 1 : 0;
    const m = {}; let t = 0; for (const k in c) t += m[k] = c[k] * r[k] * (k === 'prep' ? 1 : q); return { c, m, h: Math.round(t / 6) / 10, g: G.map(([n, K]) => [n, K.reduce((s, k) => s + m[k], 0) / 60]) };
  }
  const hm = h => { const m = Math.round(h * 60 / 5) * 5; return m < 60 ? m + ' min' : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` };
  function html() {
    const L = usedFurn(P), E = L.map(est), tot = E.reduce((s, e) => s + e.h, 0), q = P.quote?.h || {}, same = L.every((l, i) => q[l.f.id] === half(E[i].h));
    return `<h2>Temps de fabrication</h2><div class="scroll"><table><thead><tr><th>Meuble</th>${G.map(g => `<th class="n">${g[0]}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${L.map((l, i) => `<tr><td>${esc(l.name)}${l.q > 1 ? ' × ' + l.q : ''}</td>${E[i].g.map(g => `<td class="n">${g[1] > .01 ? hm(g[1]) : ''}</td>`).join('')}<td class="n"><b>${hm(E[i].h)}</b></td></tr>`).join('')}<tr class="h"><td>Total</td>${G.map((_, j) => `<td class="n">${hm(E.reduce((s, e) => s + e.g[j][1], 0))}</td>`).join('')}<td class="n">${hm(tot)}</td></tr></tbody></table></div><p class="hint">Estimation à partir de temps moyens par opération, sans la livraison ni les retouches. Réglez ces temps sur les vôtres après un premier meuble.</p><div class="row"><button class="b${same ? '' : ' pri'}" data-e="tps"${same ? ' disabled' : ''}>${ic('montre')}${same ? 'Heures reprises dans le devis' : 'Reprendre dans le devis'}</button><button class="b" data-e="tpsr">Régler mes temps</button></div>`;
  }
  const half = h => Math.ceil(h * 2 - .01) / 2;                                   // le devis compte par demi-heure
  function take() { const q = P.quote ||= q0(); for (const l of usedFurn(P)) q.h[l.f.id] = half(est(l).h); touch(); drawD(); toast('Heures reprises dans le devis. Vous pouvez encore les changer.') }
  function box() {
    const r = rate(); dialog('Mes temps, en minutes', `<form><p class="hint">Chronométrez un meuble simple, puis corrigez. Ces temps servent à l’estimation et au devis.</p><div class="g2">${Object.entries(N).map(([k, [n, u]]) => F('t.' + k, `${n}, ${u}`, r[k])).join('')}</div><label class="ck"><input type="checkbox" id="tdef" checked>Utiliser aussi pour mes autres projets</label><footer><button type="button" class="b" data-k="raz">Valeurs de départ</button><button class="b pri">Enregistrer</button></footer></form>`, d => {
      d.addEventListener('click', e => { if (e.target.closest('[data-k=raz]')) for (const k in R0) $(`[id="t.${k}"]`, d).value = fr(R0[k], 1) }); $('form', d).onsubmit = e => { e.preventDefault(); const n = {}; for (const k in R0) n[k] = clamp(num($(`[id="t.${k}"]`, d).value, R0[k]), 0, 1000); P.opt.tps = n; if ($('#tdef', d).checked) try { localStorage.setItem('eq-tps', JSON.stringify(n)) } catch { } d.close(); touch(); drawAll() };
    });
  }
  return { est, html, take, box, hm, half, rate };
})();
