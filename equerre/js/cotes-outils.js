// Toucher une cote : sa valeur et ses boutons ; la glisser : la déplacer. Sert aux cotes d'un meuble (Cf) et du plan (Cotes)
// Rangement, dans f.cv (meuble) et P.room.cs (plan) : h = { clé: 1 } cotes automatiques masquées, m = { clé: décalage } déplacées.
// Clé : 'f/' façade, 'c/' côté, 'd/' dessus, 'p/' plan (décalage en mm), '3/' vue 3D (décalage [x, y, z] en mm). Une cote placée à la main garde o (à plat) et p3 (3D).
IC.masquer = 'M3 3l18 18M10 6a10 10 0 0111 6 14 14 0 01-3 3.800M6.500 7.500A14 14 0 003 12a10 10 0 0012.500 5.300M10 10a3 3 0 004 4';
const Cb = (() => {
  let open = null;
  const VK = { fac: 'f', int: 'f', cote: 'c', haut: 'd', plan: 'p' }, key = ed => ed && !/^fr:/.test(ed) ? ed.replace(/^(o[ge]:[^:]*):.*/, '$1') : '';
  // réglages lus par Dwg.dim pendant le dessin
  const cv = (s, v) => ({ h: s?.h, m: s?.m, v: VK[v] || v, n: {} });
  const rm = (o, k, i) => { if (o[k]) { delete o[k][i]; if (!Object.keys(o[k]).length) delete o[k] } };
  const own = (o, k) => o[k] ||= {}, box = (host, k) => own(host, k), sheet = () => mode === 'meubles' ? ' Elle ne sort plus non plus dans le plan de fabrication.' : '';
  const say = t => toast(t, 5000, ['Annuler', () => hist(H.u, H.r)]);
  // boutons d'une cote automatique ; host[f] contient h et m
  function acts(host, f, k, more = []) { if (!k) return null; const flat = k[0] !== '3'; return [...more, ...(host[f]?.m?.[k] !== undefined ? [['undo', 'Remettre à sa place', () => edit(() => rm(host[f], 'm', k))]] : []), ['masquer', 'Masquer', () => { edit(() => { rm(box(host, f), 'm', k); own(box(host, f), 'h')[k] = 1 }); say('Cote masquée.' + (flat ? sheet() : '')) }]] }
  const nb = s => Object.keys(s?.h || {}).length, back = (host, f, what) => edit(() => { if (host[f]) delete host[f][what] });
  // petits boutons du panneau : tout revoir, tout remettre en place
  const panel = (s, a) => { const n = nb(s), m = Object.keys(s?.m || {}).length; return n || m ? `<div class="row">${n ? `<button class="b" data-${a}="show">${ic('cote')}Réafficher ${n > 1 ? `les ${n} cotes masquées` : 'la cote masquée'}</button>` : ''}${m ? `<button class="b" data-${a}="place">${ic('undo')}Remettre ${m > 1 ? 'les cotes déplacées' : 'la cote déplacée'} en place</button>` : ''}</div>` : '' };
  // ----- barre : à côté du champ de saisie, ou seule quand la valeur ne se tape pas -----
  function bar(host, x, y, A, close, label) {
    shut(); const e = document.createElement('div'), r = host.getBoundingClientRect(); e.className = 'cbar'; e.setAttribute('role', 'toolbar'); e.setAttribute('aria-label', 'Cote');
    e.innerHTML = `${label ? `<b>${esc(label)}</b>` : ''}<div>${A.map((a, i) => `<button class="b${a[3] ? ' dan' : ''}" data-i="${i}">${ic(a[0])}${a[1]}</button>`).join('')}</div><small>Pour la déplacer, glissez sa valeur.</small>`; host.append(e); const w = e.offsetWidth, h = e.offsetHeight, up = y - 32 - h; e.style.left = clamp(x - w / 2, 6, Math.max(6, r.width - w - 6)) + 'px'; e.style.top = clamp(up >= 6 ? up : y + 32, 6, Math.max(6, r.height - h - 6)) + 'px';
    const out = v => { if (!e.contains(v.target)) shut() }, esc_ = v => v.key === 'Escape' && shut(); open = { e, off() { removeEventListener('pointerdown', out, true); removeEventListener('keydown', esc_, true) } }; if (!close) setTimeout(() => { if (open?.e === e) { addEventListener('pointerdown', out, true); addEventListener('keydown', esc_, true) } }, 0);
    e.addEventListener('pointerdown', v => { v.preventDefault(); v.stopPropagation() }); e.addEventListener('mousedown', v => v.preventDefault()); e.addEventListener('click', v => { v.stopPropagation(); const i = v.target.closest('[data-i]')?.dataset.i; if (i === undefined) return; close?.(); shut(); A[i][2]() }); return e;
  }
  function shut() { if (!open) return; open.off(); open.e.remove(); open = null }
  // val : texte modifiable, ou null ; label : ce qui s'affiche alors
  const ask = (host, x, y, val, set, A, label) => { $('.cote')?.blur(); if (val !== null) return coteEd(host, x, y, val, set, A); if (A?.length) bar(host, x, y, A, null, label) };
  // ----- glisser à plat : t = texte de la cote, w = doigt, dans le repère du dessin -----
  const perp = (q, w) => { const l = Math.hypot(q[2] - q[0], q[3] - q[1]) || 1; return ((w[0] - q[0]) * -(q[3] - q[1]) + (w[1] - q[1]) * (q[2] - q[0])) / l };
  const mv2 = (host, f, t, w, k) => { let o = Math.round(perp(t.seg, w) / 5) * 5; if (Math.abs(o) * k < 7) o = 0; own(box(host, f), 'm')[t.ck] = o };
  // ----- glisser en 3D : la cote reste parallèle à ce qu'elle mesure et s'écarte le long d'un seul axe -----
  // L = { A, Z, p } : bouts de la mesure et écart actuel [x, y, z] ; rend le nouvel écart
  function drag3(L) {
    const T = V3.room3, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], d = sub(L.Z, L.A), l = Math.hypot(...d) || 1, u = d.map(v => v / l), p0 = L.p || [0, 0, 0], M = L.A.map((v, i) => (v + L.Z[i]) / 2), mm = T.mm(M);
    const X = [0, 1, 2].map(j => { const e = [0, 0, 0]; e[j] = 1; const k = u[j], a = e.map((v, i) => v - k * u[i]), n = Math.hypot(...a); if (n < .5) return null; const v = a.map(q => q / n), P = T.proj(M), Q = T.proj(M.map((q, i) => q + v[i] * 60 * mm)); return P && Q ? { v, s: [Q[0] - P[0], Q[1] - P[1]] } : null }).filter(Boolean); let ax = null, t0 = 0;
    return e => {
      const loc = T.loc(e); if (!ax) { const g = [loc[0] - L.at[0], loc[1] - L.at[1]], n = Math.hypot(...g) || 1; ax = X.map(q => { const m = Math.hypot(...q.s); return { ...q, c: m < 12 ? 0 : Math.abs(g[0] * q.s[0] + g[1] * q.s[1]) / n / m * Math.min(1, m / 30) } }).sort((a, b) => b.c - a.c)[0]; if (!ax?.c) return ax = null; t0 = dot(p0, ax.v) }
      const { o, d } = T.ray(e), c = M.map((v, i) => v + p0[i] - ax.v[i] * t0), w = sub(c, o), b = dot(ax.v, d), n = 1 - b * b; if (n < .004) return null; let t = Math.round((b * dot(d, w) - dot(ax.v, w)) / n / 5) * 5; if (Math.abs(t) < 9 * mm) t = 0; return p0.map((v, i) => Math.round((v + ax.v[i] * (t - t0)) * 10) / 10);
    };
  }
  const zero = p => !p || Math.hypot(...p) < .5;
  return { key, cv, acts, bar, shut, ask, mv2, perp, drag3, panel, back, say, zero, own };
})();
// ----- vue 3D du plan : une cote sous le doigt passe avant les murs, après les poignées de l'élément choisi -----
{
  let G = null; const { down, move, up, cancel } = P3, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  P3.down = e => {
    G = null; const l = V3.room3.loc(e), q = !Pip.on && !Cotes.tool && !P.room.lk && !Ty.lk(P.room, 'cot') && Cotes.at3(l);
    if (q && !P3._h.some(h => far(h.q, l) < 20) && !P3._p.some(p => l[0] > p.x && l[0] < p.x + p.w && l[1] > p.y && l[1] < p.y + p.h)) { G = { q, l, m: 0 }; return true } return down(e);
  };
  P3.move = e => { if (!G) return move(e); const l = V3.room3.loc(e); if (!G.m) { if (far(l, G.l) < 7) return; begin(); G.m = 1; G.go = Cb.drag3({ ...G.q.L, at: G.l }) } const p = G.go(e); if (p) { Cotes.put3(G.q, p); V3.req() } };
  P3.up = e => { if (!G) return up(e); const g = G; G = null; g.m ? after() : Cotes.open3(g.q) };
  P3.cancel = () => { if (!G) return cancel(); const g = G; G = null; if (g.m) { undoM(); drawP() } };
}
