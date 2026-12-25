// Annotations posées sur une photo, en pixels de la photo : cote, flèche, trait libre, texte
const Annot = (() => {
  const taille = p => Math.max(p.w, p.h) / 33;
  function dwg(an, p) {
    const d = new Dwg(1), z = taille(p), e = z * .13;
    const plaque = (x, y, s, c, r = 0) => { const w = textW(s, z, 1) + z * .7, h = z * 1.35, q = r * Math.PI / 180, C = Math.cos(q), S = Math.sin(q), k = (a, b) => [x + a * C - b * S, y + a * S + b * C]; d.poly([k(-w / 2, -h / 2), k(w / 2, -h / 2), k(w / 2, h / 2), k(-w / 2, h / 2)], { f: '#ffffff', c, w: e * .7 }); d.text(...k(0, z * .35), s, z, { b: 1, r, c: '#17212b' }) };
    const tete = (a, b, c) => { const n = Math.atan2(b[1] - a[1], b[0] - a[0]), l = z * .85, q = s => [b[0] - l * Math.cos(n + s), b[1] - l * Math.sin(n + s)]; d.poly([b, q(.38), q(-.38)], { f: c, c, w: e * .3 }) };
    for (const a of an) {
      if (a.t === 'pen') { if (a.p.length > 1) { d.poly(a.p, { open: 1, w: e * 1.9, c: '#ffffff' }); d.poly(a.p, { open: 1, w: e * 1.2, c: a.c }) } continue }
      if (a.t === 'txt') { a.s.split('\n').forEach((l, i) => plaque(a.x, a.y + i * z * 1.45, l, a.c)); continue }
      const [A, B] = a.p; d.line(...A, ...B, e * 1.9, { c: '#ffffff' }); d.line(...A, ...B, e * 1.1, { c: a.c }); tete(A, B, a.c);
      if (a.t === 'cote') { tete(B, A, a.c); const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; for (const P of [A, B]) d.line(P[0] - u[1] * z * .7, P[1] + u[0] * z * .7, P[0] + u[1] * z * .7, P[1] - u[0] * z * .7, e, { c: a.c }); let r = Math.atan2(u[1], u[0]) * 180 / Math.PI; if (r > 90) r -= 180; if (r <= -90) r += 180; plaque((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, a.s || '?', a.c, r) }
    } return d;
  }
  return { taille, dwg, svg: (an, p) => dwg(an, p).svgInner() };
})();

// ---------- écran photo ----------
const Ecran = (() => {
  let o = null, P = null, u = '', v = { x: 0, y: 0, k: 1 }, W = 1, H = 1, g = null, sel = null, ut = 'cote', col = '#e8402a', hist = []; const ptr = new Map(), S = () => $('#phs');
  const COL = ['#e8402a', '#1f6fe0', '#12805c', '#f2b400'], UT = [['cote', 'cote', 'Cote'], ['fl', 'fleche', 'Flèche'], ['pen', 'stylo', 'Trait'], ['txt', 'texte', 'Texte'], ['main', 'main', 'Bouger']];
  const memo = () => { hist.push(JSON.stringify(o.f.an)); if (hist.length > 60) hist.shift() }, loc = e => { const r = S().getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, toP = p => [p[0] / v.k + v.x, p[1] / v.k + v.y], borne = p => [clamp(p[0], 0, P.w), clamp(p[1], 0, P.h)];
  function cadre() { const r = S().getBoundingClientRect(); W = r.width || 1; H = r.height || 1; v.k = Math.min(W / P.w, H / P.h) * .98; v.x = P.w / 2 - W / 2 / v.k; v.y = P.h / 2 - H / 2 / v.k }
  function dessine() {
    if (!o) return; let h = `<image href="${esc(u)}" width="${P.w}" height="${P.h}"/>` + Annot.svg(o.f.an, P); const a = o.f.an[sel];
    if (a) for (const p of a.t === 'txt' ? [[a.x, a.y]] : a.t === 'pen' ? [a.p[0], a.p.at(-1)] : a.p) h += `<circle cx="${p[0]}" cy="${p[1]}" r="${13 / v.k}" fill="#ffffff66" stroke="#17212b" stroke-width="${2 / v.k}"/>`;
    if (g?.loupe) { const p = g.loupe, R = 58 / v.k, m = 2.6, s = (p[0] - v.x) * v.k, cx = v.x + (s < W / 2 ? W - 70 : 70) / v.k, cy = v.y + 70 / v.k; h += `<clipPath id="lp"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><g clip-path="url(#lp)"><rect x="${cx - R}" y="${cy - R}" width="${2 * R}" height="${2 * R}" fill="#222"/><image href="${esc(u)}" x="${cx - p[0] * m}" y="${cy - p[1] * m}" width="${P.w * m}" height="${P.h * m}"/></g><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#fff" stroke-width="${3 / v.k}"/><path d="M${cx - R * .4} ${cy}h${R * .8}M${cx} ${cy - R * .4}v${R * .8}" stroke="#ff4a2e" stroke-width="${1.6 / v.k}"/>` }
    S().setAttribute('viewBox', `${v.x} ${v.y} ${W / v.k} ${H / v.k}`); S().innerHTML = h;
  }
  function barre() {
    $('#phb').innerHTML = `<div class="outils">${UT.map(([k, i, n]) => `<button data-u="${k}" aria-pressed="${ut === k}">${ic(i)}<span>${n}</span></button>`).join('')}</div><div class="ligne">${COL.map(c => `<button class="pas" data-c="${c}" aria-pressed="${col === c}" aria-label="Couleur" style="--c:${c}"></button>`).join('')}<span class="grow"></span>${sel != null && o.f.an[sel] ? `${['cote', 'txt'].includes(o.f.an[sel].t) ? '<button class="b" data-u="val">Modifier</button>' : ''}<button class="ib" data-u="sup" aria-label="Supprimer l’annotation">${ic('suppr')}</button>` : ''}<button class="ib" data-u="undo" aria-label="Annuler"${hist.length ? '' : ' disabled'}>${ic('undo')}</button></div>`;
  }
  const maj = () => { dessine(); barre() }, garde = () => { o.sauve(); maj() };
  const dist = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t) };
  function touche(p) { let b = null, m = 24 / v.k; o.f.an.forEach((a, i) => { const d = a.t === 'txt' ? Math.max(0, Math.hypot(p[0] - a.x, p[1] - a.y) - Annot.taille(P)) : a.p.slice(1).reduce((s, q, j) => Math.min(s, dist(p, a.p[j], q)), 1e9); if (d < m) { m = d; b = i } }); return b }
  function valeur(i, neuf) {
    const a = o.f.an[i]; if (a.t === 'txt') return ask('Texte', 'Remarque sur la photo', a.s, s => { memo(); if (s.trim()) a.s = s.trim(); else o.f.an.splice(i, 1); sel = null; garde() });
    Pave.ouvre({ titre: 'Cote sur la photo', aide: 'Entre les deux flèches', val: a.mm || null, passer: neuf ? 'Sans valeur' : null, set(mm, txt) { if (!neuf) memo(); a.mm = mm; a.s = txt; sel = null; garde() } });
  }
  function init() {
    const e = S();
    e.addEventListener('pointerdown', ev => {
      if (!o) return; e.setPointerCapture(ev.pointerId); const s = loc(ev), p = toP(s); ptr.set(ev.pointerId, s);
      if (ptr.size === 2) { if (g?.neuf) o.f.an.pop(); else if (g?.avant) o.f.an = JSON.parse(g.avant); const [a, b] = [...ptr.values()]; g = { z: 1, a, b, v: { ...v } }; sel = null; return maj() } if (ptr.size > 2) return;
      g = { s, v: { ...v }, p }; const a = o.f.an[sel];
      if (a) { const q = a.t === 'txt' ? [[a.x, a.y]] : a.t === 'pen' ? [] : a.p, j = q.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) * v.k < 28); if (j >= 0) { g.pt = j; g.avant = JSON.stringify(o.f.an); return } }
    });
    e.addEventListener('pointermove', ev => {
      if (!o || !ptr.has(ev.pointerId) || !g) return; const s = loc(ev), p = toP(s); ptr.set(ev.pointerId, s);
      if (g.z) { if (ptr.size < 2) return; const [a, b] = [...ptr.values()], k = clamp(g.v.k * Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1])), .05, 8), m0 = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2], m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; v = { k, x: m0[0] / g.v.k + g.v.x - m1[0] / k, y: m0[1] / g.v.k + g.v.y - m1[1] / k }; return dessine() }
      if (!g.b && Math.hypot(s[0] - g.s[0], s[1] - g.s[1]) < 7) return; const debut = !g.b; g.b = 1;
      if (g.pt !== undefined) { const a = o.f.an[sel], q = borne(p); if (a.t === 'txt') { a.x = q[0]; a.y = q[1] } else a.p[g.pt] = q; g.loupe = q; return dessine() }
      if (ut === 'main' || ut === 'txt') { v.x = g.v.x - (s[0] - g.s[0]) / v.k; v.y = g.v.y - (s[1] - g.s[1]) / v.k; return dessine() }
      if (debut) { sel = null; g.neuf = 1; g.avant = JSON.stringify(o.f.an); o.f.an.push({ t: ut, c: col, p: [borne(g.p), borne(p)], ...(ut === 'cote' ? { s: '?' } : {}) }) }
      const a = o.f.an.at(-1), q = borne(p); if (ut === 'pen') { const l = a.p.at(-1); if (Math.hypot(q[0] - l[0], q[1] - l[1]) * v.k > 2.5) a.p.push(q) } else { a.p[1] = q; g.loupe = q } dessine();
    });
    const fin = ev => {
      if (!ptr.delete(ev.pointerId)) return; const G = g; if (G?.z) { if (!ptr.size) g = null; return } g = null; if (!o || !G) return;
      if (ev.type === 'pointercancel') { if (G.avant) o.f.an = JSON.parse(G.avant); return maj() }
      if (G.avant && G.b) hist.push(G.avant); if (G.neuf) { const i = o.f.an.length - 1; garde(); if (ut === 'cote') valeur(i, true); return } if (G.b) return G.avant ? garde() : maj();
      const i = touche(G.p); if (i != null) { if (sel === i && ['cote', 'txt'].includes(o.f.an[i].t)) valeur(i); sel = i; return maj() } sel = null;
      if (ut === 'txt') { const q = borne(G.p); ask('Texte', 'Remarque sur la photo', '', s => { if (!s.trim()) return; memo(); o.f.an.push({ t: 'txt', x: q[0], y: q[1], s: s.trim(), c: col }); garde() }) } maj();
    }; e.addEventListener('pointerup', fin); e.addEventListener('pointercancel', fin);
    e.addEventListener('wheel', ev => { if (!o) return; ev.preventDefault(); const s = loc(ev), p = toP(s); v.k = clamp(v.k * Math.exp(-ev.deltaY * .0016), .05, 8); v.x = p[0] - s[0] / v.k; v.y = p[1] - s[1] / v.k; dessine() }, { passive: false });
    $('#phb').addEventListener('click', ev => { const t = ev.target.closest('button'); if (!t || !o) return; const k = t.dataset.u; if (t.dataset.c) { col = t.dataset.c; const a = o.f.an[sel]; if (a) { memo(); a.c = col; return garde() } return maj() } if (k === 'undo') { if (hist.length) { o.f.an = JSON.parse(hist.pop()); sel = null; garde() } return } if (k === 'sup') { memo(); o.f.an.splice(sel, 1); sel = null; return garde() } if (k === 'val') return valeur(sel); ut = k; sel = null; maj() });
    new ResizeObserver(() => { if (o && P) { const r = S().getBoundingClientRect(); if (r.width > 2 && (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1)) { cadre(); dessine() } } }).observe(e);
  }
  return { init, get ouvert() { return !!o }, async ouvre(x) { const p = await Base.photo(x.f.i); if (!p) return toast('Cette photo n’est plus dans l’appareil.'); P = p; u = await Photos.url(x.f.i); o = x; x.f.an ||= []; sel = null; hist = []; ptr.clear(); g = null; $('#pho').hidden = false; $('#pht').textContent = x.f.cap || 'Photo'; barre(); cadre(); dessine() }, ferme() { o = null; $('#pho').hidden = true; S().innerHTML = '' } };
})();
