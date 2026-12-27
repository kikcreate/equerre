// Dossier de plans : PDF A3, DXF, CSV, fichier projet
const SCALES = [2, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200];
const pickS = f => SCALES.find(f) || 200;
const today = () => new Date().toLocaleDateString('fr-FR');
// meubles à fabriquer : tous sauf ceux marqués « déjà existant », ou un seul
let usedFurn = (P, only) => (only ? [only] : P.furn.filter(f => !f.dj && !Ph.old(P, f))).map(Ep.use).map(f => ({ f, B: Bcache(f), q: Math.max(1, f.q || 1), name: f.name }));
{ const u0 = usedFurn; usedFurn = (P, only) => { const L = u0(P, only); if (!only) L.tous = 1; return L } }
const bcache = new Map();
function Bcache(f) { const k = JSON.stringify(f), c = bcache.get(f.id); if (c?.k === k) return c.B; const B = build(f); bcache.set(f.id, { k, B }); return B }

// pièces découpées : [{ p: ligne de débit, r: pièce libre }]
const cutParts = L => { const cl = cutList(L), A = L.flatMap(l => l.B.parts); return cl.filter(p => p.dc).map(p => ({ p, r: A.find(q => q.rep === p.rep && q.ref)?.ref })).filter(q => q.r) };
const cutNote = p => [p.dc ? `${p.dc.length} découpe${p.dc.length > 1 ? 's' : ''}, voir plan` : '', p.biais && !p.dc ? 'Coupe biaise, voir plan' : ''].filter(Boolean).join('. ');
async function makePDF(P, onStep = () => { }, only) {
  const pdf = new PDF(420, 297), pages = [];
  const page = (title, scale, draw) => pages.push({ title, scale, draw });
  const put = (d, x, y, w, h) => { const b = d.box(), S = d.S; pdf.put(d, x + (w - b.w / S) / 2 - b.x / S, y + (h - b.h / S) / 2 - b.y / S) };
  const lab = (x, y, s) => pdf.put(new Dwg(1).text(x, y, s, 3.6, { a: 's', b: 1 }));
  const L = usedFurn(P, only), hasRoom = !only && (P.room.it.length || P.room.op.length), bf = Bcache; cutList(L); const nP = (hasRoom ? (P.room.ph?.l.length || 1) * Mz.pages(P).length : 0) + L.length + 1; let iP = 0; const pas = t => onStep(t, iP++, nP);
  if (hasRoom) for (const ph of P.room.ph?.l || [null]) for (const nl of Mz.pages(P)) {
    const Q0 = ph ? Ph.P(P, ph.id) : P, Q = nl ? Mz.au(Q0, nl.id) : Q0, nt = nl ? ', ' + nl.n : ''; await pas(ph ? 'Vue de la pièce, ' + ph.n : 'Vue de la pièce'); let im = null; try { im = await V3.shot({ P: Q, bf }, 1500, 900, 0) } catch { }
    const mk = S => dwgRoom(Q, S, { dims: true, B: bf }), S = pickS(S => { const b = mk(S).box(); return b.w / S < (im ? 215 : 390) && b.h / S < 235 });
    page((nl ? 'Plan' : 'Plan de la pièce') + nt + (ph ? ', ' + ph.n : ''), '1:' + S, () => { put(mk(S), 12, 14, im ? 220 : 396, 240); if (im) pdf.put(new Dwg(1).img(238, 40, 170, 102, im)); if (im) lab(238, 36, 'Vue d’ensemble'); pdf.put(new Dwg(1).text(238, 152, `Hauteur sous plafond : ${fr(nl?.h || P.room.h)} mm`, 3.2, { a: 's' })); const H = Ty.hidden(P.room), t = H.length ? 'Calques masqués : ' + H.join(', ') : ''; if (t) pdf.put(new Dwg(1).text(14, 258, t, 2.6, { a: 's', c: '#5b6b7d' })) });
  }
  for (const { f, B, q } of L) {
    await pas(f.name); let im = null, im2 = null, im3 = null; try { if (B.parts.length > 2) { cutList(L); im3 = await V3.shot({ B }, 1500, 950, 0, .6, { ex: .7, lab: 1 }) } im = await V3.shot({ B }, 900, 780, 0); if (B.parts.some(p => p.mv)) im2 = await V3.shot({ B }, 900, 780, .8, .45) } catch { }
    const views = S => ({ a: dwgFront(B, S, { fronts: 1, dims: 1 }), b: dwgFront(B, S, { dims: 1 }), c: dwgSide(B, S, { dims: 1 }), d: dwgTop(B, S, { dims: 1 }) });
    const S = pickS(S => { const v = views(S), z = Object.fromEntries(Object.entries(v).map(([k, d]) => { const b = d.box(); return [k, [b.w / S, b.h / S]] })); return z.a[0] + z.b[0] + z.c[0] < 380 && Math.max(z.a[1], z.b[1], z.c[1]) < 150 && z.d[1] < 72 }), v = views(S), w = k => v[k].box().w / S;
    page(f.name + (q > 1 ? ` (× ${q})` : ''), '1:' + S, () => {
      const g = (396 - w('a') - w('b') - w('c')) / 3; let x = 12 + g / 2; for (const [k, t] of [['a', 'Façade'], ['b', 'Intérieur'], ['c', 'Coupe']]) { lab(x, 20, t); put(v[k], x, 26, w(k), 150); x += w(k) + g }
      const wd = w('d'); lab(14, 188, 'Vue de dessus'); put(v.d, 14, 192, wd, 78); let ix = 26 + wd; for (const i of [im, im2]) if (i && ix + 96 < 285) { pdf.put(new Dwg(1).img(ix, 188, 96, 83, i)); ix += 100 }
      const n = f.kind === 'libre' ? [`Assemblage de ${B.parts.length} pièces`] : [`Corps : ${MATS[f.mat].n}, ${f.th} mm`, f.kind === 'caisson' ? `Façades : ${MATS[f.fm].n}, ${f.ft} mm, ${f.fit === 'applique' ? 'en applique' : 'encastrées'}` : `Pieds : section ${f.leg} mm`]; n.push(...Ap.lines(f)); if (f.notes) n.push(...f.notes.split('\n').slice(0, 5)); n.forEach((s, i) => pdf.put(new Dwg(1).text(286, 196 + i * 5, s.slice(0, 78), 2.8, { a: 's' })));
    });
    if (im3) page(f.name + ', vue éclatée', '', () => { pdf.put(new Dwg(1).img(16, 16, 388, 246, im3)); lab(14, 20, 'Les numéros renvoient à la liste de débit') });
  }
  await pas('Débit, découpes et perçages'); const cl = cutList(L), H = hardware(L), N = nest(cl, P.opt);
  if (cl.length) {
    const col = [[14, 'Rep.', 's'], [28, 'Meuble', 's'], [92, 'Pièce', 's'], [168, 'Qté', 'e'], [192, 'Longueur', 'e'], [214, 'Largeur', 'e'], [232, 'Ép.', 'e'], [240, 'Matière', 's'], [300, 'Chants', 's'], [328, 'Remarque', 's']], per = 38;
    for (let i = 0; i < cl.length; i += per) page('Liste de débit', '', () => { const d = new Dwg(1); col.forEach(([x, t, a]) => d.text(x, 20, t, 3, { a, b: 1 })); d.line(12, 22.5, 408, 22.5, .4); cl.slice(i, i + per).forEach((p, j) => { const y = 28 + j * 6; [p.rep, p.meuble.slice(0, 36), p.n, p.q, fr(p.L, 1), fr(p.l, 1), fr(p.e, 1), MATS[p.m].n, p.ch, cutNote(p)].forEach((v, k) => d.text(col[k][0], y, v, 2.8, { a: col[k][2] })); d.line(12, y + 1.8, 408, y + 1.8, .08, { c: '#999999' }) }); pdf.put(d) });
    const all = N.flatMap(g => g.sheets.map((s, i) => ({ g, s, i })));
    for (let i = 0; i < all.length; i += 6) page('Plans de découpe des panneaux', '', () => all.slice(i, i + 6).forEach(({ g, s, i }, j) => { const x = 14 + (j % 3) * 133, y = 24 + Math.floor(j / 3) * 116, S = Math.max(P.opt.pl / 124, P.opt.pw / 96); lab(x, y - 2, `${MATS[g.m].n}, ${fr(g.e, 1)} mm : panneau ${i + 1}/${g.sheets.length}`); pdf.put(dwgSheet(s, g, P.opt, S), x, y) }));
    page('Quincaillerie et panneaux', '', () => { const d = new Dwg(1); d.text(14, 22, 'Quincaillerie', 4, { a: 's', b: 1 }); H.forEach((h, i) => { d.text(14, 31 + i * 7, h[0], 3.2, { a: 's' }); d.text(150, 31 + i * 7, `${h[1]} ${h[2]}`, 3.2, { a: 'e' }) }); d.text(210, 22, 'Panneaux', 4, { a: 's', b: 1 }); N.forEach((g, i) => { d.text(210, 31 + i * 7, `${MATS[g.m].n}, ${fr(g.e, 1)} mm`, 3.2, { a: 's' }); d.text(400, 31 + i * 7, `${g.sheets.length} panneau${g.sheets.length > 1 ? 'x' : ''} de ${fr(P.opt.pl)} × ${fr(P.opt.pw)}, ${fr(g.area, 2)} m² de pièces${g.big.length ? `, ${g.big.length} hors format` : ''}`, 3.2, { a: 'e' }) }); pdf.put(d) });
  }
  const CP = cutParts(L), wrap = (s, w, z) => { const o = []; let c = ''; for (const m of s.split(' ')) { const n = c ? c + ' ' + m : m; if (c && textW(n, z) > w) { o.push(c); c = m } else c = n } return [...o, c] };
  // colle et finition : une ligne par choix, le texte passe à la ligne et à la page
  { const T = L.flatMap(({ f }) => { const a = Co.lines(f), b = Fi.lines(f), c = Bo.lines(f), et = finitionDe(f); return a.length || b.length || c.length ? [[f.name, 1], ...(a.length ? [['Colle', 2], ...a.map(t => [t])] : []), ...(b.length ? [['Finition', 2], ...b.map(t => [t]), ...et.ét.map((t, i) => [`${i + 1}. ${t}`])] : []), ...(c.length ? [['Bois massif', 2], ...c.map(t => [t])] : [])] : [] }).flatMap(([t, k]) => k ? [[t, k]] : wrap(t, 370, 3.2).map(v => [v, 0])); for (let i = 0; i < T.length; i += 38) page('Colle et finition', '', () => { const d = new Dwg(1); T.slice(i, i + 38).forEach(([t, k], j) => d.text(k ? 14 : 18, 22 + j * 6.4, t, k === 1 ? 4.4 : k ? 3.6 : 3.2, { a: 's', b: k ? 1 : 0 })); pdf.put(d) }) }
  // rails et mécanismes : mesures, efforts, conseils
  { const T = L.flatMap(({ f }) => { const a = Mk.lines(f); return a.length ? [[f.name, 1], ...a.flatMap(g => [[g.n, 2], ...g.L.map(t => [t])])] : [] }).flatMap(([t, k]) => k ? [[t, k]] : wrap(t, 370, 3.2).map(v => [v, 0])); for (let i = 0; i < T.length; i += 38) page('Rails et mécanismes', '', () => { const d = new Dwg(1); T.slice(i, i + 38).forEach(([t, k], j) => d.text(k ? 14 : 18, 22 + j * 6.4, t, k === 1 ? 4.4 : k ? 3.6 : 3.2, { a: 's', b: k ? 1 : 0 })); pdf.put(d) }) }
  if (!only && P.room.van) Van.pages(page, pdf, wrap);
  for (let i = 0; i < CP.length; i += 4) page('Pièces découpées', '', () => CP.slice(i, i + 4).forEach(({ p, r }, j) => {
    const x = 14 + (j % 2) * 200, y = 22 + Math.floor(j / 2) * 126, b = bb(r.p), S = Math.max((b.x1 - b.x0) / 104, (b.y1 - b.y0) / 92, 1); lab(x, y - 3, `${p.rep}  ${p.n}, × ${p.q}`); put(Asm.dwgPart(r, S), x, y, 118, 108); const d = new Dwg(1); let Y = y + 4; const T = (s, o) => wrap(s, 64, 2.6).forEach(l => { if (Y < y + 116) d.text(x + 124, Y, l, 2.6, { a: 's', ...o }); Y += 3.7 });
    T(`${fr(p.L, 1)} × ${fr(p.l, 1)} × ${fr(p.e, 1)} mm, ${MATS[p.m].n}`, { b: 1 }); T('Vu de la face A, mesures depuis les bords gauche et bas'); Y += 2; r.cuts.forEach((c, k) => { T(`${k + 1}. ${Asm.cutText(r, c)}`); Y += 1 }); pdf.put(d);
  }));
  if (cl.length) Jt.pdfPages(L).forEach(f => page('Plans de perçage', '', () => f(pdf)));
  if (!only && P.room.wp?.some(Boolean)) for (const w of walls(P.room)) { const id = P.room.wp[w.i]; if (!id || !P.imgs[id]) continue; let j; try { j = jpgOf(await imgC(id)) } catch { continue } const S = pickS(S => w.l / S < 370 && P.room.h / S < 200), H = P.room.h; page('Mur ' + (w.i + 1) + ', photo redressée', '1:' + S, () => { const d = new Dwg(S); d.img(0, -H, w.l, H, j); d.rect(0, -H, w.l, H, { w: .3 }); if (P.room.sl) { const T = wallTop(P.room, w); d.poly([...T.map(t => [t[0], -t[1]]), [w.l, -H], [0, -H]], { f: '#ffffff', w: 0 }); for (let i = 1; i < T.length; i++) d.line(T[i - 1][0], -T[i - 1][1], T[i][0], -T[i][1], .4) } P.room.op.filter(o => o.w === w.i).forEach(o => { const x = o.p - o.l / 2; d.rect(x, -(o.s || 0) - o.h, o.l, o.h, { w: .4, c: '#c4301c' }); d.dim(x, 0, x + o.l, 0, 6); d.dim(x + o.l, -(o.s || 0), x + o.l, -(o.s || 0) - o.h, 3) }); d.dim(0, 0, w.l, 0, 13); d.dim(w.l, 0, w.l, -H, 8); put(d, 12, 14, 396, 244) }) }
  if (!only) for (const s of shs()) { const D_ = bindSk(shSk(s)); await Sketch.ready(D_); const sk = Sketch.raster(2600, true, D_); if (!sk) continue; const j = jpgOf(sk, .86), k = Math.min(396 / j.w, 236 / j.h); page(shs().length > 1 ? s.n : 'Croquis', '', () => pdf.put(new Dwg(1).img(12 + (396 - j.w * k) / 2, 14 + (240 - j.h * k) / 2, j.w * k, j.h * k, j))) }
  if (!pages.length) return null; pdf.titles = pages.map(p => p.title);
  pages.forEach((p, i) => {
    pdf.page(); p.draw(); const d = new Dwg(1); d.rect(8, 8, 404, 281, { w: .5 }); d.rect(286, 273, 126, 16, { w: .35, f: '#ffffff' }); d.line(362, 273, 362, 289, .2); d.line(386, 273, 386, 289, .2);
    const cut = (s, w, z) => { while (s.length > 3 && textW(s, z, 1) > w) s = s.slice(0, -2) + '…'; return s }; d.text(289, 279.5, cut(only ? only.name : P.name, 70, 4), 4, { a: 's', b: 1 }); d.text(289, 285.5, cut((only ? p.title.replace(only.name, 'Vues cotées').replace('Vues cotées, vue éclatée', 'Vue éclatée') + ', ' + P.name : p.title) + (P.client ? ', ' + P.client : ''), 70, 3), 3, { a: 's' }); d.text(374, 279, p.scale ? 'Échelle' : 'Date', 2.4); d.text(374, 285, p.scale || today(), p.scale ? 4 : 3, { b: 1 }); d.text(399, 279, 'Planche', 2.4); d.text(399, 285, `${i + 1}/${pages.length}`, 4, { b: 1 }); d.text(12, 286, `Cotes en millimètres. ${p.scale ? 'Échelle exacte à l’impression A3 à 100 %. ' : ''}À vérifier sur place avant fabrication. ${today()}`, 2.6, { a: 's', c: '#666666' }); pdf.put(d);
  }); return pdf.blob();
}
function makeDXF(P, only) {
  const files = [], L = usedFurn(P, only); cutList(L); if (!only && (P.room.it.length || P.room.op.length)) for (const ph of P.room.ph?.l || [null]) for (const nl of Mz.pages(P)) files.push({ name: `plan-${nl ? slug(nl.n) : 'piece'}${ph ? '-' + slug(ph.n) : ''}.dxf`, data: dwgRoom((Q => nl ? Mz.au(Q, nl.id) : Q)(ph ? Ph.P(P, ph.id) : P), 50, { dims: 1, B: Bcache }).dxf() });
  const seen = {}; for (const { f, B } of L) { let n = slug(f.name); seen[n] = (seen[n] || 0) + 1; if (seen[n] > 1) n += '-' + seen[n]; const S = 20, g = 700, a = new Dwg(S).add(dwgFront(B, S, { fronts: 1, dims: 1 })).add(dwgFront(B, S, { dims: 1 }), f.W + g).add(dwgSide(B, S, { dims: 1 }), 2 * (f.W + g)).add(dwgTop(B, S, { dims: 1 }), 0, g); files.push({ name: n + '.dxf', data: a.dxf() }) }
  if (L.length) files.push({ name: 'percages.csv', data: Jt.csv(L) });
  cutParts(L).forEach(({ p, r }) => files.push({ name: `piece-${p.rep}-${slug(p.n)}.dxf`, data: Asm.dwgPart(r, 4).dxf() }));
  Jt.plans(L).F.forEach(s => files.push({ name: `percage-${s.id}-${slug(s.p.n)}.dxf`, data: Jt.dwg(s, 5).dxf() }));
  const N = nest(cutList(L), P.opt); N.forEach(g => g.sheets.forEach((s, i) => files.push({ name: `decoupe-${slug(MATS[g.m].n)}-${g.e}mm-${i + 1}.dxf`, data: dwgSheet(s, g, P.opt, 10).dxf() }))); return files.length ? zip(files) : null;
}
function makeCSV(P, only) {
  const q = v => `"${String(v).replace(/"/g, '""')}"`, n = v => String(v).replace('.', ','), L = usedFurn(P, only), rows = [['Repère', 'Meuble', 'Pièce', 'Quantité', 'Longueur (mm)', 'Largeur (mm)', 'Épaisseur (mm)', 'Matière', 'Chants', 'Coupe biaise', 'Découpes'].map(q).join(';')];
  cutList(L).forEach(p => rows.push([p.rep, q(p.meuble), q(p.n), p.q, n(p.L), n(p.l), n(p.e), q(MATS[p.m].n), q(p.ch), p.biais ? 'oui' : 'non', q((p.dc || []).join(' ; '))].join(';'))); rows.push('', q('Quincaillerie') + ';;;' + q('Quantité')); hardware(L).forEach(h => rows.push(`${q(h[0])};;;${h[1]};${h[2]}`)); return '\ufeff' + rows.join('\r\n');
}
