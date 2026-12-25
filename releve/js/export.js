// Sorties du relevé : fichier projet pour Équerre, fiche PDF, sauvegarde
const Sortie = (() => {
  const mm = v => v == null ? '?' : fr(v), dateFr = d => { const [a, m, j] = String(d || '').split('-'); return j ? `${j}/${m}/${a}` : '' };
  const versUrl = b => 'data:image/jpeg;base64,' + bytesB64(b), nomPhoto = (p, f) => { const i = p.w.findIndex(w => w.id === f.w); return [f.cap, i >= 0 ? `mur ${i + 1}` : ''].filter(Boolean).join(', ') || 'Photo' };
  // ce qui n'entre dans aucun champ d'Équerre est écrit en clair
  function lignes(R, p) {
    const r = Mes.resout(p), o = [], L = i => fr(r.L[i]); o.push(`Hauteur sous plafond : ${p.h ? fr(p.h) + ' mm' : 'non mesurée'}`);
    p.w.forEach((w, i) => {
      let s = `Mur ${i + 1}${w.ouvert ? ' (ouvert)' : ''} : ${r.st[i] === 'ok' ? mm(Mes.larg(w)) + ' mm' : r.st[i] === 'calc' ? L(i) + ' mm, calculé d’après les autres murs' : 'largeur non mesurée, estimée à ' + L(i) + ' mm'}`; const m = w.m;
      if (m.filter(Boolean).length > 1) s += ` (bas ${mm(m[0])}, milieu ${mm(m[1])}, haut ${mm(m[2])})`; if (w.hg || w.hd) s += `, hauteur à gauche ${mm(w.hg)}, à droite ${mm(w.hd)}`; if (w.pente) s += `, sous pente : mur bas ${mm(w.bas)}, profondeur ${mm(w.run)}`; if (w.note) s += `. ${w.note}`; o.push(s);
      for (const e of w.el) o.push(`   ${Mes.nomEl(e)} : ` + Mes.champs(e).map(c => c === 'x' ? `${mm(e.x)} depuis la ${e.ref === 'd' ? 'droite' : 'gauche'}${ELS[e.t][1] === 'pt' ? ' (axe)' : ''}` : `${Mes.CH[c].toLowerCase()} ${mm(e[c])}`).join(', '));
    });
    if (p.w.length === 4) o.push(`Diagonale coin 1 à coin 3 : ${p.diag ? fr(p.diag) + ' mm' : 'non mesurée'}`); if (r.ecart > 3) o.push(`Écart de fermeture : ${fr(r.ecart)} mm, réparti sur les murs du plan`); return o;
  }
  function plan(p) {                                                               // pièce au format d'Équerre
    const r = Mes.resout(p), H = Math.round(p.h || 2500), room = { pts: r.pts.map(q => q.map(r1)), h: H, th: 100, op: [], it: [] }, W = walls(room), sl = {};
    p.w.forEach((w, i) => {
      const L = W[i].l, k = Mes.larg(w) ? L / Mes.larg(w) : 1; if (w.pente && w.bas && w.run) sl[i] = { h: w.bas, run: w.run }; if (w.ouvert) room.op.push({ id: uid(), w: i, p: r1(L / 2), l: Math.round(L), h: H, s: 0, t: 'passage' });
      for (const e of w.el) {
        const g = f => Mes.def(e, f), T = ELS[e.t], wd = Math.min(e.t === 'plinthe' && e.w == null ? L : g('w'), L), c = clamp((Mes.x0(e, L / k) + g('w') / 2) * k, wd / 2, L - wd / 2);
        if (T[1] === 'op') room.op.push({ id: uid(), w: i, p: r1(c), l: Math.round(wd), h: Math.round(g('h')), s: Math.round(g('y')), t: e.t, ...(e.inv ? { inv: true } : {}), ...(e.ext ? { ext: true } : {}) });
        else { const d = T[1] === 'pt' ? 15 : g('d'), y = T[1] === 'pt' ? g('y') - T[3] / 2 : g('y'), q = W[i]; room.it.push({ id: uid(), o: e.t === 'radiateur' ? 'radiateur' : 'poteau', n: Mes.nomEl(e), w: Math.round(wd), d, h: Math.round(g('h')), e: Math.max(0, Math.round(y)), x: r1(q.a[0] + q.u[0] * c + q.n[0] * d / 2), y: r1(q.a[1] + q.u[1] * c + q.n[1] * d / 2), r: r1((Math.atan2(-q.n[0], q.n[1]) * 180 / Math.PI + 360) % 360) }) }
      }
    }); if (Object.keys(sl).length) room.sl = sl; return { room, r };
  }
  // ---------- projet Équerre ----------
  async function projet(R, p) {
    const { room, r } = plan(p), t = Date.now(), imgs = {}, caps = [], feuilles = [], sh = uid(), vide = () => ({ layers: [{ id: uid(), n: 'Calque 1', o: [] }], act: 0, guide: 'non', ech: 1 });
    for (const f of p.ph) {
      const j = await Photos.jpeg(f.i); if (!j) continue; const n = nomPhoto(p, f), an = f.an || []; imgs[f.i] = { src: versUrl(j.b), w: j.w, h: j.h, ...(j.f ? { f: j.f } : {}) }; let i = f.i;
      if (an.length) { const a = await Photos.jpeg(f.i, an); i = f.i + 'a'; imgs[i] = { src: versUrl(a.b), w: a.w, h: a.h } } caps.push({ id: uid(), i, n, t });
      // une feuille par photo : photo en fond verrouillé, annotations modifiables au-dessus
      const k = 2000 / j.w, z = Annot.taille(j) * k, o = []; for (const a of an) if (a.t === 'txt') o.push({ t: 'text', x: a.x * k, y: a.y * k, s: z, txt: a.s, c: a.c, o: 1 }); else { o.push({ t: 's', b: 'tech2', c: a.c, w: r1(z * .16), o: 1, p: a.p.flatMap(q => [r1(q[0] * k), r1(q[1] * k), 55]) }); if (a.t === 'cote') o.push({ t: 'text', x: (a.p[0][0] + a.p[1][0]) / 2 * k + z * .3, y: (a.p[0][1] + a.p[1][1]) / 2 * k - z * .3, s: z, txt: a.s, c: a.c, o: 1 }) }
      feuilles.push({ id: uid(), n, sk: { layers: [{ id: uid(), n: 'Photo', lock: true, o: [{ t: 'img', i: f.i, x: 0, y: 0, w: 2000, h: 2000 * j.h / j.w, r: 0, o: 1 }] }, { id: uid(), n: 'Annotations', o }], act: 1, guide: 'non', ech: 1 } });
    }
    // rapport : cotes et remarques, puis photos
    const txt = (y, s, z, x = {}) => ({ id: uid(), t: 'txt', x: 12, y, w: 186, s, z, c: '#17212b', ...x }), pages = [], corps = [...lignes(R, p), ...(p.note ? ['', 'Remarques : ' + p.note] : []), ...(R.acces ? ['', 'Accès et livraison : ' + R.acces] : [])], C = corps.flatMap(l => coupe(l, 186, 3.6)); let q = [txt(14, `Relevé, ${p.n}`, 9, { b: 1, c: '#1d3a5f' }), txt(28, [R.client, R.adr, R.tel, dateFr(R.date)].filter(Boolean).join('\n') || ' ', 4, { c: '#566069' })], y = 52;
    for (let i = 0; i < C.length;) { const n = Math.floor((272 - y) / (3.6 * 1.32)); q.push(txt(y, C.slice(i, i + n).join('\n'), 3.6)); pages.push({ id: uid(), it: q }); q = []; y = 16; i += n }
    let yy = 16; q = []; for (const c of caps) { const g = imgs[c.i], w = Math.min(186, 112 * g.w / g.h), h = w * g.h / g.w; if (yy + h > 270 && q.length) { pages.push({ id: uid(), it: q }); q = []; yy = 16 } q.push({ id: uid(), t: 'img', i: c.i, x: 12, y: yy, w: r1(w), h: r1(h), cap: c.n }); yy += h + 12 } if (q.length) pages.push({ id: uid(), it: q });
    const ortho = p.w.every((_, i) => Math.abs(r.a[i] - 90) < 1.5 || Math.abs(r.a[i] - 270) < 1.5);
    return {
      v: 1, id: 'rel-' + p.id + '-' + t.toString(36), name: `${R.client || R.name}, ${p.n}${Mes.reste(p).some(q => !q[2]) ? ' (cotes incomplètes)' : ''}`, client: R.client || '', updated: new Date().toISOString(), sk: vide(), sh, sheets: [{ id: sh, n: 'Feuille 1', sk: null }, ...feuilles], imgs, furn: [], room, rep: { fmt: 'A4P', foot: true, pages, caps }, opt: { pl: 2800, pw: 2070, ks: 4, af: 10, prix: {} },
      ...(ortho ? { rel: { h: room.h, w: p.w.map((w, i) => ({ ph: [], w: Math.round(r.L[i]), set: r.st[i] === 'non' ? 0 : 1, t: Math.abs(r.a[i] - 270) < 1.5 ? -1 : 1, ...(w.pente && w.bas && w.run ? { bas: w.bas, run: w.run } : {}), el: w.el.filter(e => ELS[e.t][1] === 'op' && e.t !== 'coul' || e.t === 'radiateur').map(e => ({ t: e.t, x: Math.round(Mes.x0(e, r.L[i])), y: Mes.def(e, 'y'), w: Mes.def(e, 'w'), h: Mes.def(e, 'h') })) })) } } : {})
    };
  }
  async function equerre(R, ps) { const l = []; for (const p of ps) l.push(await projet(R, p)); return new Blob([JSON.stringify(l.length > 1 ? { equerre: 1, projets: l } : { equerre: 1, projet: l[0] })], { type: 'application/json' }) }
  // ---------- élévation d'un mur ----------
  function elevation(p, i, S, o = {}) {
    const r = o.r || Mes.resout(p), w = p.w[i], L = r.L[i], H = p.h || 2500, hg = w.hg || H, hd = w.hd || H, d = new Dwg(S), ink = '#2d3238', C = o.cotes !== false;
    d.poly([[0, -hg], [L, -hd], [L, 0], [0, 0]], { f: w.ouvert ? '#eef1f2' : '#ffffff', c: ink, w: .45 }); if (w.pente && w.bas) d.line(0, -w.bas, L, -w.bas, .3, { c: ink, dash: [2, 1.2] });
    for (const e of w.el) {
      const g = k => Mes.def(e, k), T = ELS[e.t], W = e.t === 'plinthe' && e.w == null ? L : g('w'), x = e.t === 'plinthe' && e.x == null ? 0 : Mes.x0(e, L), sel = o.sel === e.id, c = sel ? '#d8371f' : ink, nm = Mes.nomEl(e), manque = Mes.champs(e).some(k => e[k] == null);
      if (T[1] === 'pt') { const R1 = 1.9 * S, cx = x + W / 2, cy = -g('y'); d.circ(cx, cy, R1, { f: sel ? '#ffd9d1' : '#e3edf8', c, w: .35, dash: manque ? [1, .7] : 0 }); d.line(cx - R1 * .55, cy, cx + R1 * .55, cy, .25, { c }); d.line(cx, cy - R1 * .55, cx, cy + R1 * .55, .25, { c }); d.text(cx + (e.ref === 'd' ? -1 : 1) * (R1 + .8 * S), cy + .8 * S, nm, 2.2, { c, a: e.ref === 'd' ? 'e' : 's' }); if (C && e.x != null) d.dim(e.ref === 'd' ? cx : 0, cy, e.ref === 'd' ? L : cx, cy, 0); if (C && e.y != null) d.dim(cx, 0, cx, cy, 0); continue }
      const y = -g('y') - g('h'); d.rect(x, y, W, g('h'), { f: sel ? '#ffe3dc' : T[1] === 'op' ? '#dfe8f2' : '#e9e6df', c, w: .35, dash: manque ? [1.4, .9] : 0 }); if (e.t === 'fenetre' || e.t === 'baie') d.line(x + W / 2, y, x + W / 2, y + g('h'), .2, { c });
      if (e.t !== 'plinthe') { const z = Math.min(2.4, 2.4 * W * .92 / textW(nm, 2.4 * S)); z > 1.1 ? d.text(x + W / 2, y + g('h') / 2 + .8 * S, nm, z, { c }) : d.text(x + W / 2, y - .8 * S, nm, 2, { c }) }
      if (C && e.t !== 'plinthe') { if (e.w) d.dim(x, y, x + W, y, -2.6); if (e.h && g('h') < H * .98) d.dim(x + W, y, x + W, y + g('h'), -2.6); if (e.x != null) e.ref === 'd' ? d.dim(x + W, y + g('h') * .82, L, y + g('h') * .82, 0) : e.x > 0 && d.dim(0, y + g('h') * .82, x, y + g('h') * .82, 0); if (g('y') > 0 && e.y != null) d.dim(x + W * .25, y + g('h'), x + W * .25, 0, 0) }
    }
    if (C) { d.dim(0, 0, L, 0, 7, r.st[i] === 'non' ? '?' : fr(r.L[i])); d.dim(0, -hg, 0, 0, 7, p.h || w.hg ? fr(hg) : '?'); if (hd !== hg) d.dim(L, -hd, L, 0, -7) } return d;
  }
  const coupe = (s, w, z, b) => String(s).split('\n').flatMap(l => { const o = []; let c = ''; for (const m of l.split(' ')) { const t = c ? c + ' ' + m : m; if (c && textW(t, z, b) > w) { o.push(c); c = m } else c = t } o.push(c); return o });
  const ECH = [10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200], ech = f => ECH.find(f) || 200;
  // ---------- fiche PDF ----------
  async function pdf(R, ps) {
    const D = new PDF(210, 297), M = 14, w = 182; let y = 0, titre = '', n = 0;
    const page = t => { titre = t || titre; D.page(); n++; const d = new Dwg(1); d.text(M, 13, R.client || R.name, 3.2, { a: 's', c: '#566069' }); d.text(210 - M, 13, titre, 3.2, { a: 'e', c: '#566069' }); d.line(M, 15.5, 210 - M, 15.5, .2, { c: '#9aa3aa' }); d.text(M, 290, 'Relevé du ' + dateFr(R.date), 2.8, { a: 's', c: '#566069' }); d.text(210 - M, 290, String(n), 2.8, { a: 'e', c: '#566069' }); D.put(d); y = 24 };
    const place = h => { if (y + h > 282) page() }, ecrit = (s, z = 3.4, o = {}) => { for (const l of coupe(s, w - (o.x || 0), z, o.b)) { place(z * 1.4); D.put(new Dwg(1).text(M + (o.x || 0), y + z, l, z, { a: 's', c: o.c || '#17212b', b: o.b })); y += z * 1.4 } };
    const pose = (d, S) => { const b = d.box(), h = b.h / S; place(h + 4); D.put(d, 105 - (b.x + b.w / 2) / S, y - b.y / S, S); y += h + 5 };
    for (const [j, p] of ps.entries()) {
      page(p.n); if (!j) { ecrit(R.client || R.name, 8, { b: 1, c: '#1d3a5f' }); for (const s of [R.adr, R.tel]) if (s) ecrit(s, 3.8, { c: '#566069' }); if (R.acces) ecrit('Accès et livraison : ' + R.acces, 3.6); y += 4 }
      const { room, r } = plan(p), P = { room, furn: [] }; ecrit(p.n, 6.4, { b: 1 }); y += 2;
      const b = r.pts.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [1e9, 1e9, -1e9, -1e9]), S = ech(S => (b[2] - b[0]) / S < 145 && (b[3] - b[1]) / S < 105), d = dwgRoom(P, S, { dims: true, est: r.st.map(s => ({ non: ' estimé', calc: ' calculé' }[s] || '')) });
      numeros(d, room, S); pose(d, S); D.put(new Dwg(1).text(105, y + 1, `Plan, échelle 1:${S}`, 2.8, { c: '#566069' })); y += 8; for (const l of lignes(R, p)) ecrit(l, 3.4, { x: l.startsWith('   ') ? 5 : 0 }); if (p.note) { y += 2; ecrit('Remarques : ' + p.note, 3.6) }
      const vus = p.w.map((_, i) => i).filter(i => p.w[i].el.length || p.w[i].pente || p.w[i].hg || p.w[i].hd); if (vus.length) { page(); for (const i of vus) { const S = ech(S => r.L[i] / S < 150 && (p.h || 2500) / S < 95), d = elevation(p, i, S, { r }), h = d.box().h / S; place(h + 14); ecrit(`Mur ${i + 1}, vu de l’intérieur, 1:${S}`, 4, { b: 1 }); y += 2; pose(d, S) } }
      if (p.ph.length) { page(); for (const f of p.ph) { const g = await Photos.jpeg(f.i, f.an); if (!g) continue; const iw = Math.min(w, 112 * g.w / g.h), ih = iw * g.h / g.w; place(ih + 9); D.put(new Dwg(1).img(105 - iw / 2, y, iw, ih, g)); y += ih + 1.5; ecrit(nomPhoto(p, f), 3.4, { c: '#566069' }); y += 4 } }
    } return D.blob();
  }
  function numeros(d, room, S) { for (const q of walls(room)) { const m = [q.a[0] + q.u[0] * q.l / 2 + q.n[0] * 5 * S, q.a[1] + q.u[1] * q.l / 2 + q.n[1] * 5 * S]; d.circ(m[0], m[1], 2.6 * S, { f: '#1d3a5f', c: '#1d3a5f' }); d.text(m[0], m[1] + 1.05 * S, String(q.i + 1), 3, { b: 1, c: '#ffffff' }) } }
  // ---------- sauvegarde complète, relisible par cette application ----------
  async function sauvegarde(R) { const im = {}; for (const p of R.rooms) for (const f of p.ph) { const g = await Photos.jpeg(f.i); if (g) im[f.i] = { b: bytesB64(g.b), w: g.w, h: g.h, f: g.f } } return new Blob([JSON.stringify({ releve: 1, r: R, im })], { type: 'application/json' }) }
  async function restaure(txt) {
    const j = JSON.parse(txt), R = j.r; if (!j.releve || !Array.isArray(R?.rooms)) throw new Error('format'); R.id = uid(); R.name = String(R.name || 'Relevé');
    for (const p of R.rooms) { if (!Array.isArray(p.w) || p.w.length < 3 || !Array.isArray(p.ph)) throw new Error('format'); const ph = []; for (const f of p.ph) { const g = j.im?.[f.i]; if (!g) continue; const id = uid(); await Base.garder({ id, r: R.id, blob: new Blob([b64bytes(g.b)], { type: 'image/jpeg' }), w: +g.w, h: +g.h, ...(g.f ? { f: +g.f } : {}) }); ph.push({ ...f, i: id }) } p.ph = ph; p.w.forEach(w => { w.el = (w.el || []).filter(e => ELS[e.t]) }) }
    await Base.ecrire(R); return R;
  }
  return { equerre, projet, pdf, elevation, plan, lignes, sauvegarde, restaure, dateFr };
})();
