// Tailles des tiroirs, des étagères et des cases, et choix des poignées (posées, creusées, push)
IC.taille = 'M5 3v18M19 3v18M5 8h14M5 15h14'; IC.moins = 'M5 12h14';
const Ti = (() => {
  const MN = 60, key = p => p.join('.');
  // cotes d'une série : la valeur i devient v, les autres se partagent le reste en gardant leurs proportions
  function share(L, i, v, mn = MN) {
    const n = L.length, tot = L.reduce((a, q) => a + q, 0); if (n < 2) return L.slice(); mn = Math.min(mn, tot / n); const o = L.slice(); o[i] = clamp(v, mn, tot - mn * (n - 1)); let rest = tot - o[i], free = L.map((_, j) => j).filter(j => j !== i);
    while (free.length) { const s = free.reduce((a, j) => a + L[j], 0), low = free.filter(j => L[j] / s * rest < mn - 1e-6); if (!low.length) { free.forEach(j => o[j] = L[j] / s * rest); break } low.forEach(j => { o[j] = mn; rest -= mn }); free = free.filter(j => !low.includes(j)) } return round(o, tot, i);
  }
  // arrondi au dixième sans perdre le total
  const round = (L, tot, i) => { const o = L.map(r1), d = r1(tot - o.reduce((a, q) => a + q, 0)), j = o.reduce((b, v, k) => k !== i && (b < 0 || v > o[b]) ? k : b, -1); o[j] = r1(o[j] + d); return o };
  // les étages d'une case : hauteurs des façades de tiroir, ou vides entre les étagères. L va du bas vers le haut.
  function bands(f, B, path) {
    const c = B.cells.find(c => c.leaf && key(c.path) === key(path)); if (!c || f.kind !== 'caisson') return null; const n = c.node;
    if (n.c === 'tiroirs' && c.hs) { let y = c.fy; return { t: 't', c, n, x0: c.fx[0], x1: c.fx[1], L: c.hs, Y: c.hs.map(h => { const a = y; y += h + f.gap; return [a, a + h] }) } }
    if (n.c === 'etageres' && n.n > 0) { const E = Array.from({ length: n.n }, (_, i) => B.parts.find(p => p.k === key(path) + '|e' + i)).map(p => p && bb(p.poly)); if (E.some(e => !e)) return null; const top = Math.min(c.y1, maxCeil(slopes(f), c.x0, c.x1)), a = [c.y0, ...E.map(e => e.y1)], z = [...E.map(e => e.y0), top]; if (a.some((v, i) => z[i] - v < 1)) return null; return { t: 'e', c, n, x0: c.x0, x1: c.x1, L: a.map((v, i) => z[i] - v), Y: a.map((v, i) => [v, z[i]]), T: E.map(e => e.y1 - e.y0) } }
    return null;
  }
  // écrit une série de hauteurs dans la case ; null : toutes égales
  function put(b, L) {
    const po = b.n.po ||= {}, k = b.t === 't' ? 'h' : 'y', m = b.t === 't' ? b.L.length : b.n.n; let y = 0;
    for (let i = 0; i < m; i++) { const u = po[b.t + i] ||= {}; if (!L) delete u[k]; else if (b.t === 't') u.h = r1(L[i]); else { y += L[i]; u.y = r1(y); y += b.T[i] } if (!Object.keys(u).length) delete po[b.t + i] } if (!Object.keys(po).length) delete b.n.po;
  }
  // hauteur tapée pour un tiroir ou un vide
  function setH(f, B, path, i, v) {
    const b = bands(f, B, path); if (!b || !(v > 0)) return; if (b.L.length < 2) { setZ(f, path, r1(b.c.y1 - b.c.y0 + v - b.L[0]), 'r'); return }
    put(b, share(b.L, i, r1(v), b.t === 't' ? MN : 40));
  }
  const dimT = (C, v) => { const h = bands(C.f, C.B, C.path); setH(C.f, C.B, C.path, C.i, v + (h ? h.L[C.i] - (C.bx[1][1] - C.bx[1][0]) : 0)) };      // v est la hauteur finie de la façade
  // ----- vues à plat : points entre deux étages et hauteurs à toucher, sur la case choisie -----
  const live = f => f?.kind === 'caisson' && !cutOn && !traceOn && !Cf.tool && (mv === 'fac' || mv === 'int');
  function svg(f, B) {
    if (!live(f)) return ''; const b = bands(f, B, selC), k = msvgV.k; if (!b || b.t === 'e' && mv === 'fac' && b.c.cov) return ''; const R = 8 / k, x = b.x0 + (b.x1 - b.x0) * .5; let h = '';
    b.Y.forEach(([a, z], i) => {
      if (i < b.Y.length - 1) { const y = (z + b.Y[i + 1][0]) / 2; h += `<g data-ti="${i}" style="cursor:ns-resize"><circle cx="${x}" cy="${-y}" r="${20 / k}" fill="transparent"/><circle cx="${x}" cy="${-y}" r="${R}" fill="#fff" stroke="#c4301c" stroke-width="${2.5 / k}"/></g>` }
      const s = fr(r1(z - a), 1), hz = 14 / k, w = (s.length * 8.4 + 14) / k; if ((z - a) * k < 17 || (b.x1 - b.x0) * k < 110) return; const X = b.x0 + w / 2 + 8 / k, Y = -(a + z) / 2; h += `<rect x="${X - w / 2}" y="${Y - 11 / k}" width="${w}" height="${22 / k}" rx="${5 / k}" fill="#fff" stroke="#c4301c" stroke-width="${1.2 / k}"/><text x="${X}" y="${Y + 5 / k}" font-size="${hz}" text-anchor="middle" fill="#c4301c" font-weight="600">${s}</text>`; msvgV.hot.unshift({ k: 't', x: X, y: Y + 5 / k, s, z: hz, r: 0, ed: 'ti:' + i });
    }); return h;
  }
  let g = null; const loc = e => { const r = $('#msvg').getBoundingClientRect(); return -(msvgV.vb[1] + (e.clientY - r.top) / msvgV.k) };
  function down(e) { const t = e.target.closest?.('[data-ti]'), f = F0(); if (!t || !live(f)) return false; const b = bands(f, Bcache(f), selC); if (!b) return false; $('#msvg').setPointerCapture(e.pointerId); g = { i: +t.dataset.ti, y: loc(e), b, L: b.L.slice(), mv: 0 }; return true }
  function move(e) {
    if (!g) return false; const d = loc(e) - g.y, { L, i, b } = g, mn = b.t === 't' ? MN : 40, s = L[i] + L[i + 1]; if (!g.mv) { if (Math.abs(d) * msvgV.k < 4) return true; begin(); g.mv = 1; const f = F0(); b.n = nodeAt(f, selC) } const lo = Math.min(mn, s / 2), a = clamp(guideOn ? Math.round((L[i] + d) / 5) * 5 : r1(L[i] + d), lo, s - lo), N = L.slice(); N[i] = a; N[i + 1] = r1(s - a); put(b, N); const f = F0(); drawE(f, Bcache(f), true); setHud(b.t === 't' ? `Tiroir du bas ${fr(a, 1)} mm, du haut ${fr(N[i + 1], 1)} mm` : `${fr(a, 1)} mm sous l’étagère, ${fr(N[i + 1], 1)} mm au-dessus`); return true;
  }
  function up(e) { if (!g) return false; const G = g; g = null; if (!G.mv) return true; setHud(''); if (e.type === 'pointercancel') hist(H.u, H.r); else after(); return true }
  const ask = (ed, v) => { const f = F0(); setH(f, Bcache(f), selC, +ed.slice(3), v) };
  // ----- panneau -----
  const row = (id, n, v, at, x = '') => `<div class="tir"><span>${n}</span><button class="ib" data-ti="${at}-" aria-label="Réduire">${ic('moins')}</button><input class="in" id="${id}" value="${String(r1(v)).replace('.', ',')}" inputmode="decimal" autocomplete="off" aria-label="${esc(n.replace(/<[^>]*>/g, ''))}"><button class="ib" data-ti="${at}+" aria-label="Agrandir">${ic('plus')}</button>${x}</div>`;
  function form(f, B) {
    openD.tih ??= 1; let h = ''; const b = bands(f, B, selC); if (b) {
      const m = b.L.length, T = b.t === 't', nm = i => m === 1 ? T ? 'Tiroir' : 'Vide' : i === m - 1 ? (T ? 'Tiroir du haut' : 'En haut') : i === 0 ? (T ? 'Tiroir du bas' : 'En bas') : T ? `Tiroir ${m - i}` : `Case ${m - i}`; h += D('tih', T ? 'Hauteur des tiroirs' : 'Écart entre les étagères', b.L.map((v, i) => row('ti.h' + i, nm(i), v, 'h' + i)).reverse().join('') + (m > 1 ? `<div class="row"><button class="b" data-ti="eq">Tous égaux</button>${T ? '<button class="b" data-ti="gr">Plus grands en bas</button><button class="b" data-ti="pt">Un petit en haut</button>' : ''}</div>` : '') + `<p class="hint">${m > 1 ? `Changez une hauteur : ${T ? 'les autres tiroirs' : 'les autres vides'} se partagent le reste. Sur le dessin en façade, tirez les points rouges.` : 'Un seul : sa hauteur change la case.'}</p>${T ? (() => { const D_ = B.parts.filter(p => p.k?.startsWith(key(selC) + '|b') && p.n === 'Tiroir, côté').map(p => p.L), v = D_.length ? Math.max(...D_) : 0; return v ? `<div class="g2">${F('ti.ln', 'Profondeur des tiroirs', v)}<span></span></div>` : '' })() : ''}`);
    }
    const w = selC.length ? selC.slice(0, -1) : f.tree.s ? [] : null; if (w) {
      const par = nodeAt(f, w), S = B.splits.find(s => s.node === par)?.sz; if (S) { const v = par.s === 'c', m = S.length; h += D('tiz', v ? 'Largeur des colonnes' : 'Hauteur des cases', S.map((z, i) => row('ti.z' + i, `${selC.length && i === selC.at(-1) ? '<b>' : ''}${v ? 'Colonne' : 'Case'} ${i + 1}${m > 1 && (!i || i === m - 1) ? v ? i ? ', à droite' : ', à gauche' : i ? ', en bas' : ', en haut' : ''}${selC.length && i === selC.at(-1) ? '</b>' : ''}`, z, 'z' + i)).join('') + `<div class="row"><button class="b" data-ti="zeq">Toutes égales</button></div><p class="hint">Changez une taille : les autres se partagent le reste, le meuble garde ses dimensions.</p>`) }
    } return h;
  }
  function setS(f, i, v) { const w = selC.length ? selC.slice(0, -1) : [], par = nodeAt(f, w), S = Bcache(f).splits.find(s => s.node === par)?.sz; if (!S) return; const N = share(S, i, v, 40); par.k.forEach((q, j) => q.z = r1(N[j])); (par.k.find((q, j) => j !== i) || par.k[0]).z = null }
  function lnAll(f, v) { const n = nodeAt(f, selC), m = Math.max(1, n.n || 1); for (let i = 0; i < m; i++) { const u = (n.po ||= {})['b' + i] ||= {}; if (v > 0) u.ln = Math.max(200, r1(v)); else delete u.ln } }
  function field(id, val) {
    const [a, k, m] = id.split('.'), f = F0(); if (a !== 'ti' && a !== 'hp') return false; if (!f) return true; const v = num(val, NaN);
    if (a === 'hp') return hpField(f, k, m, val, v);
    if (!(v > 0)) { drawM(); return true } edit(() => { const i = +k.slice(1); if (k === 'ln') lnAll(f, v); else if (k[0] === 'h') setH(f, Bcache(f), selC, i, v); else setS(f, i, v) }); return true;
  }
  function click(d) {
    if (d.ti === undefined) return false; const f = F0(), x = d.ti, B = Bcache(f), b = bands(f, B, selC); let m;
    if (m = x.match(/^([hz])(\d+)([+-])$/)) { const i = +m[2], s = m[3] === '+' ? 10 : -10, st = q => Math.round((q + s) / 10) * 10; edit(() => { if (m[1] === 'h') setH(f, B, selC, i, st(b.L[i])); else { const w = selC.length ? selC.slice(0, -1) : []; setS(f, i, st(B.splits.find(q => q.node === nodeAt(f, w)).sz[i])) } }); return true }
    if (x === 'zeq') edit(() => nodeAt(f, selC.length ? selC.slice(0, -1) : []).k.forEach(q => q.z = null)); if (!b) return true; const tot = b.L.reduce((a, q) => a + q, 0), n = b.L.length;
    if (x === 'eq') edit(() => put(b, null));
    if (x === 'gr') edit(() => { const w = b.L.map((_, i) => 1 + (n - 1 - i) * (n > 4 ? .22 : .35)), s = w.reduce((a, q) => a + q, 0); put(b, share(w.map(q => q / s * tot), 0, w[0] / s * tot)) });
    if (x === 'pt') edit(() => { const z = clamp(Math.min(140, tot / n * .6), MN, tot); put(b, share(Array(n).fill(tot / n), n - 1, r1(z))) }); return true;
  }
  // ----- poignées -----
  const HT = { rj: 'La façade est creusée en J sur toute sa longueur : les doigts passent derrière une lèvre, rien ne dépasse. Se fait à la défonceuse avec une fraise à prise de main.', rf: 'Une rainure creusée dans la face, tout le long. La plus simple à faire : une fraise droite et un guide.', rb: 'Le chant est biseauté derrière et la façade un peu plus courte : les doigts passent derrière.', prof: 'Un profilé en aluminium coiffe le chant sur toute sa longueur.', push: 'On appuie, la façade s’ouvre. Gardez environ 2,5 mm de jeu derrière la façade pour l’enfoncer. Les loquets sont comptés dans les achats.' };
  const NMs = { h: 'Hauteur', d: 'Profondeur', o: 'Distance au bord' };
  function sizeF(f, u, pre, e) { const hd = hdOf(f, u), q = hpOf(f, u, e), l = Object.keys(q); return (l.length ? `<div class="${l.length > 2 ? 'g3' : 'g2'}">${l.map(k => F(`hp.${pre}.${k}`, hd === 'rb' && k === 'o' ? 'Façade raccourcie de' : hd === 'rb' ? 'Biseau' : hd === 'prof' ? 'Dépasse de' : NMs[k], q[k])).join('')}${l.length < 2 ? '<span></span>' : ''}</div>` : '') + (HT[hd] ? `<p class="hint">${HT[hd]}</p>` : '') }
  const side = (id, l, v, t) => Sx(id, l, v || '', [['', t ? 'En haut' : 'Côté ouverture'], ...(t ? [] : [['h', 'En haut']]), ['b', 'En bas']]);
  function hand(f) { const v = f.hp || {}, hd = hdOf(f); return Sx('f.hd', 'Poignées', hd, Object.entries(HDS)) + (HDG.includes(hd) ? `<div class="g2">${side('hp.f.pt', 'Prise des tiroirs', v.pt, 1)}${side('hp.f.pp', 'Prise des portes', v.pp)}</div>` : '') + sizeF(f, null, 'f', f.ft) }
  function handE(f, C) { const u = C.u, hd = hdOf(f, u), v = u.hp || {}; return Sx('e.hd', 'Poignée', u.hd || '', [['', `Comme le meuble (${HDS[hdOf(f)].toLowerCase()})`], ...Object.entries(HDS)]) + (HDG.includes(hd) && !['ab', 'at'].includes(C.nd.f) || HDG.includes(hd) && C.t === 't' ? `<div class="g2">${C.t === 't' ? side('hp.e.pt', 'Bord de la prise', v.pt || f.hp?.pt, 1) : side('hp.e.pp', 'Bord de la prise', v.pp || f.hp?.pp)}<span></span></div>` : '') + sizeF(f, u, 'e', u.e || f.ft) }
  function hpField(f, w, k, val, v) {
    const C = w === 'e' && El.cur(f); if (w === 'e' && !C) return true; edit(() => { const o = C ? El.slot(C) : f, h = { ...o.hp }; if (k === 'pp' || k === 'pt') { if (val || C && f.hp?.[k]) h[k] = val || 'o'; else delete h[k] } else if (v > 0) h[k] = r1(v); else delete h[k]; if (Object.keys(h).length) o.hp = h; else delete o.hp; El.tidyPo(f) }); return true;
  }
  return { share, bands, put, setH, dimT, svg, down, move, up, ask, form, field, click, hand, handE };
})();
