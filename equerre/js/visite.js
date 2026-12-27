// Voir sans les boutons : le plan, la 3D et les meubles occupent tout l'écran, et aucun geste ne peut rien déplacer ni modifier
IC.visite = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0';
IC.porteo = 'M5 21V3h9v18M14 5l5 2v12l-5 2M3 21h18M11 12h.1';
const Vis = (() => {
  let on = false, av = null, full = false, ou = 0, vi = -1, tm = 0, raf = 0, bouge = false, dit = false; const B = document.body, bar = document.createElement('div'), quit = document.createElement('button'), voile = document.createElement('div');
  bar.id = 'visb'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Vue sans boutons'); quit.id = 'visx'; quit.innerHTML = ic('x'); quit.setAttribute('aria-label', 'Retrouver les boutons'); quit.title = 'Retrouver les boutons'; voile.id = 'visv';
  bar.hidden = quit.hidden = true; B.append(bar, quit);
  const d3 = () => mode === 'plan' ? pv === '3d' : mv === '3d', vues = () => Vu.list(), objs = () => P.room.it.length + P.room.op.length > 0;
  const VM = f => [['3d', '3D'], ['fac', 'Façade'], ...(isA(f) ? [] : [['int', 'Intérieur']]), ['cote', isA(f) ? 'Côté' : 'Coupe'], ['haut', 'Dessus']];

  // ----- rien de choisi, aucun outil en cours -----
  function net() {
    More.close(); Guide.stop(); Pip.stop(); if (Cotes.tool) Cotes.stop(); if (Plan.tool) Plan.tool = null; Plan.sel = null; Tem.sel = null; Mk.sel = null; Fil.stop(); Cf.stop(); setHud(''); pHud('');
    const f = F0(); if (f) El.setM(f, []); cutP = null; selE = null; selC = []; selA = []; mateA = null; multiA = false; cutOn = ''; cutId = null; traceOn = false; V3.ex = 0; porte(0);
  }
  function porte(v, doux) {                                                        // ouvre ou ferme portes et tiroirs
    cancelAnimationFrame(raf); const a = ou; ou = v; if (!doux || matchMedia('(prefers-reduced-motion:reduce)').matches) { V3.open = v; return } const t0 = performance.now(), pas = t => { const k = clamp((t - t0) / 700, 0, 1), e = k * k * (3 - 2 * k); V3.open = a + (v - a) * e; if (k < 1) raf = requestAnimationFrame(pas) }; raf = requestAnimationFrame(pas);
  }

  // ----- barre : montrée au toucher, puis elle s'efface -----
  const b = (k, i, n, o = {}) => `<button class="b${o.on ? ' on' : ''}" data-vk="${k}"${o.on === undefined ? '' : ` aria-pressed="${!!o.on}"`} aria-label="${esc(o.l || n)}">${ic(i)}<span>${n}</span></button>`;
  const pas = (k, t) => `<div class="vist"><button class="ib" data-vk="${k}-" aria-label="Précédent">${ic('prec')}</button><b>${esc(t)}</b><button class="ib" data-vk="${k}+" aria-label="Suivant">${ic('suiv')}</button></div>`;
  function peint() {
    const f = F0(), m = mode === 'meubles', V = m ? [] : vues(), L = P.furn;
    bar.innerHTML = `<div class="visr">${seg('vk', m ? 'm' : pv, [['2d', 'Plan'], ['3d', '3D'], ...(L.length ? [['m', 'Meubles']] : [])])}${b('cot', Vu.noc ? 'oeilx' : 'cote', 'Cotes', { on: !Vu.noc })}${d3() ? b('ou', 'porteo', 'Ouvrir', { on: !!ou, l: 'Ouvrir les portes et les tiroirs' }) : ''}${b('fit', 'cadre', 'Recadrer')}</div>`
      + (m && f ? `<div class="visr">${L.length > 1 ? pas('f', f.name) : ''}${seg('vm', mv, VM(f))}</div>` : !m && pv === '3d' && V.length ? `<div class="visr">${pas('v', vi < 0 ? `${V.length} vue${V.length > 1 ? 's' : ''} gardée${V.length > 1 ? 's' : ''}` : `${vi + 1}. ${V[vi]?.n || 'Vue'}`)}</div>` : '');
  }
  const cache = () => { clearTimeout(tm); if (bar.matches(':focus-within') && bar.querySelector(':focus-visible')) return void (tm = setTimeout(cache, 4000)); B.classList.remove('visu') }, montre = () => { clearTimeout(tm); B.classList.add('visu'); tm = setTimeout(cache, 4500) };

  // ----- entrer, sortir, passer d'une vue à l'autre -----
  function ouvre() {
    if (Gr.on || multiA) Gr.stop();                                                  // un choix multiple en cours se termine
    if (on || !P) return; const d = $('#dlg'); if (d.open) d.close(); av = { noc: Vu.noc, v: { ...Plan._v }, m: mode, mv }; net(); on = true; vi = -1; bouge = false; B.classList.add('vis'); bar.hidden = quit.hidden = false;
    if (mode !== 'plan' && mode !== 'meubles') { mode = !objs() && P.furn.length ? 'meubles' : 'plan'; if (mode === 'plan') pv = '2d'; else mv = '3d' } if (mv === 'plat') mv = '3d'; setMode(mode); pose(); montre();
    if (!dit) toast('Touchez l’écran pour revoir les commandes. Rien ne peut être modifié ici.', 4200); dit = true;
    const q = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); q?.then?.(() => { if (on) full = true; else document.exitFullscreen().catch(() => { }) }, () => { });
  }
  function ferme() {
    if (!on) return false; porte(0); on = false; clearTimeout(tm); B.classList.remove('vis', 'visu'); bar.hidden = quit.hidden = true; voile.remove(); Vu.noc = av.noc; $('#toast').classList.remove('on'); if (mode === 'meubles' && av.mv === 'plat' && av.m === 'meubles') mv = 'plat'; setMode(mode); if (av.m === 'plan') { Object.assign(Plan._v, av.v); Plan.draw() } else if (mode === 'plan' && pv === '2d') Plan.fit();
    if (full && document.fullscreenElement) document.exitFullscreen().catch(() => { }); full = false; return true;
  }
  // la surface de gestes couvre les dessins à plat ; en 3D, la vue elle-même sait qu'elle est en lecture seule
  function pose() { const h = $(mode === 'plan' ? '#pview' : '#mview'); if (d3()) voile.remove(); else if (voile.parentElement !== h) h.append(voile); peint() }
  function va(k) { porte(0); vi = -1; bouge = false; if (k === 'm') { if (mode !== 'meubles') { mv = '3d'; setMode('meubles') } } else { pv = k; if (mode === 'plan') drawP(); else setMode('plan'); if (k === '2d') Plan.fit() } pose() }
  function suit(k, s) {
    porte(0); if (k === 'f') { const L = P.furn, i = L.findIndex(f => f.id === cur); cur = L[(i + s + L.length) % L.length].id; net(); if (isA(F0()) && mv === 'int') mv = 'fac'; drawM(); return pose() }
    const V = vues(); if (!V.length) return; vi = vi < 0 ? s > 0 ? 0 : V.length - 1 : (vi + s + V.length) % V.length; Vu.va(V[vi].v); pose();
  }
  bar.addEventListener('click', e => {
    const q = e.target.closest('button'); if (!q) return; const k = q.dataset.vk, m = q.dataset.vm; montre(); if (m) { porte(0); mv = m; drawM(); return pose() }
    if (k === '2d' || k === '3d' || k === 'm') return va(k); if (/^[fv][-+]$/.test(k)) return suit(k[0], k[1] === '+' ? 1 : -1);
    if (k === 'cot') { Vu.noc = !Vu.noc; drawAll(); if (d3()) V3.req(); peint() } if (k === 'ou') { porte(ou ? 0 : 1, true); peint() } if (k === 'fit') { bouge = false; if (d3()) V3.fit(); else if (mode === 'plan') Plan.fit(); else Vu.entier() }
  });
  for (const n of ['pointerdown', 'pointermove']) bar.addEventListener(n, () => on && montre());
  quit.onclick = ferme; const tape = () => B.classList.contains('visu') ? cache() : montre();

  // ----- gestes à plat : un doigt déplace, deux doigts agrandissent -----
  const M = new Map(); let g = null; const pt = e => { const r = voile.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, lire = () => mode === 'plan' ? { ...Plan._v } : Vu.lit(), mil = Q => Q.length > 1 ? [(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2] : Q[0], ec = Q => Q.length > 1 ? Math.max(12, Math.hypot(Q[0][0] - Q[1][0], Q[0][1] - Q[1][1])) : 1;
  function zoom(v, r, a, c) {                                                      // v : vue au départ, r : rapport, a -> c : le point qui reste sous les doigts
    if (!v) return; bouge = true; if (mode !== 'plan') return Vu.loupe(v, r, a, c); const k = clamp(v.k * r, .01, 12); Object.assign(Plan._v, { k, x: v.x + a[0] / v.k - c[0] / k, y: v.y + a[1] / v.k - c[1] / k }); Plan.draw();
  }
  const deb = tap => { const Q = [...M.values()]; g = Q.length ? { v: lire(), m: mil(Q), d: ec(Q), tap } : null };
  voile.addEventListener('pointerdown', e => { if (e.button) return; voile.setPointerCapture(e.pointerId); M.set(e.pointerId, pt(e)); deb(M.size === 1) });
  voile.addEventListener('pointermove', e => { if (!M.has(e.pointerId) || !g) return; M.set(e.pointerId, pt(e)); const Q = [...M.values()], m = mil(Q); if (g.tap) { if (Math.hypot(m[0] - g.m[0], m[1] - g.m[1]) < Vue.jeu(e, 6)) return; g.tap = false; g.m = m } zoom(g.v, ec(Q) / g.d, g.m, m) });
  const fin = e => { if (!M.delete(e.pointerId)) return; const t = g?.tap && e.type === 'pointerup'; deb(false); if (!t) return; const r = mode === 'plan' && Vu.sous(e.clientX, e.clientY), q = r && (r.q || r); if (q) { pv = '3d'; Vu.va(q.v); vi = vues().findIndex(w => w.id === q.id); pose(); return montre() } tape() };
  voile.addEventListener('pointerup', fin); voile.addEventListener('pointercancel', fin);
// l'écouteur « passif » de la page reçoit toujours la molette : après un changement de taille, Chrome garde un moment l'ancienne zone de l'autre et l'ignore en dehors
  voile.addEventListener('wheel', e => e.preventDefault(), { passive: false }); addEventListener('wheel', e => { if (on && e.target === voile) zoom(lire(), Math.exp(-e.deltaY * .0016), pt(e), pt(e)) }, { passive: true });

  // ----- clavier, plein écran, changement de taille -----
  addEventListener('keydown', e => { if (!on || $('#dlg').open) return; if (['Tab', 'Enter', ' '].includes(e.key)) return montre(); e.stopImmediatePropagation(); if (e.key === 'Escape') ferme(); const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); if (mode === 'meubles' ? P.furn.length > 1 : pv === '3d' && vues().length) { suit(mode === 'meubles' ? 'f' : 'v', s); montre() } }, true);
  document.addEventListener('fullscreenchange', () => { if (on && full && !document.fullscreenElement) { full = false; ferme() } });
  addEventListener('resize', () => { if (on && !bouge && mode === 'plan' && pv === '2d') setTimeout(() => on && Plan.fit(), 60) });
  $('#vis').innerHTML = ic('visite'); $('#vis').onclick = ouvre;
  return { get on() { return on }, ouvre, ferme, tape };
})();
