// Bien fixer : dimensions conseillées, passage des outils, pièces jumelles, logements prêts à creuser
IC.jumelle = 'M4 4h9v9H4zM11 11h9v9h-9zM8.500 16v3.500M15.500 4.500V8'; IC.loge = 'M4 7h5v5h6V7h5v12H4zM12 3v5M10 6l2 2 2-2'; IC.rayonx = 'M4 5h16v14H4zM4 12h4M10 12h4M16 12h4M8 10v4M16 10v4';
// ---------- dimensions conseillées ----------
// Charges de service prudentes, en kg par fixation. Vis : arrachement f × Ø × longueur prise, cisaillement 14 × Ø² (en N), réduits selon le matériau et dans le chant.
// Repères : fiches Rothoblaas HBS (sapin), Lamello (Cabineo, Invis) et essais publiés sur l'aggloméré, divisés par 3 à 6.
const Pr = (() => {
  const K = { res: ['bois tendre', 3, .9, 1], feu: ['bois dur', 4, 1.3, 1.2], cp: ['contreplaqué', 3, 1.5, .9], mdf: ['MDF', 2, 1.3, .7], agg: ['aggloméré', 2, 1.5, .6] }, EQK = { 20: 4, 30: 8, 40: 12, 50: 15, 60: 20, 80: 30, 100: 40 };
  const cls = m => { const n = MATS[m]?.n || ''; return /MDF|m[ée]dium/i.test(n) ? 'mdf' : /contreplaqu|bouleau/i.test(n) ? 'cp' : /plaqu|m[ée]lamin|stratif|agglo|laqu/i.test(n) ? 'agg' : /pin|sapin|[ée]pic|peuplier|m[ée]l[èe]ze|c[èe]dre/i.test(n) ? 'res' : /ch[êe]ne|h[êe]tre|noyer|fr[êe]ne|[ée]rable|teck|massif|bois/i.test(n) ? 'feu' : 'agg' };
  const solidM = c => c === 'res' || c === 'feu', kgOf = q => q.d[0] * q.d[1] * q.d[2] / 1e9 * rhoM(q.p.m);
  // ce que porte une jonction : dir v = la pièce appuie sur la fixation, t = elle tire dessus
  function load(k, B, x) {
    if (x?.kg > 0) return { kg: x.kg, dir: dirOf(k), me: 1 }; const A = Jt.links(B), kgm = P?.opt?.load || 20;
    if (k.E.th === 1 && k.i !== 1 && !k.sq) { const n = A.filter(q => q.E.p === k.E.p && q.i !== 1).length || 1; return { kg: Math.max(3, Math.ceil((kgm * k.E.d[k.E.lg] / 1000 + kgOf(k.E)) / n)), dir: 'v', kgm } }
    if (k.i === 1 && k.F.th === 1 && k.s < 0 && k.F.a[1] > 5) { const n = A.filter(q => q.F.p === k.F.p && q.i === 1 && q.s < 0).length || 1; return { kg: Math.max(3, Math.ceil((kgm * k.F.d[k.F.lg] / 1000 + kgOf(k.F)) / n)), dir: 't', kgm } }
    return { kg: 10, dir: dirOf(k) };
  }
  const dirOf = k => k.i === 1 && k.s < 0 ? 't' : 'v';
  // tenue d'une fixation, en kg ; null : seule la fiche du fabricant peut le dire
  function cap(k, x, dir) {
    const m = x.m || Jt.mes(k, x.t), a = cls(k.E.p.m), b = cls(k.F.p.m), end = !k.ff && (!solidM(a) || k.i === k.E.lg), va = Math.min(K[a][3] * (end ? .53 : 1), K[b][3]), g = 9.81;
    if (x.t === 'visb' || x.t === 'bais') { const d = m[0], L = x.t === 'bais' ? m[1] * .5 : Math.min(k.el, m[1] - k.ft + Jt.recH(k, x)), c = x.t === 'bais' ? b : a, f = K[c][x.t === 'bais' || !end ? 1 : 2]; if (L < d) return 0; return dir === 't' ? f * d * (L - d) / g : 14 * d * d * va * Math.min(1, L / (6 * d)) / g }
    if (x.t === 'vis') { const Q = Qn(), L = Q.vL - k.ft; return L < 10 ? 0 : dir === 't' ? K[a][end ? 2 : 1] * 6 * (L - 6) / g : 14 * 36 * va * Math.min(1, L / 30) / g } if (x.t === 'boul') return 14 * 36 * K[a][3] * (dir === 't' ? 1.2 : 1) / g;
    if (x.t === 'equ') return (EQK[m[0]] || 10) * (dir === 't' ? .6 : 1) * (b === 'agg' || a === 'agg' ? .8 : 1); if (x.t === 'tour') return 15 * (Qn().tD / 8) ** 2; return { lam: 20, exc: 10, cabi: 17, invi: 40 }[x.t] ?? null;
  }
  const VAL = { cabi: 'Fiche Lamello : environ 520 N dans un aggloméré de 19 mm, divisé par 3.', invi: 'Fiche Lamello : 1 220 N dans l’aggloméré, divisé par 3.' };
  const nMax = (k, x) => { const p = { equ: 60, clam: 80, tens: 80, domi: 60, cabi: 60, rafi: 60, clip: 60, lam: 75, invi: 60 }[x.t] || 40; return Math.max(1, k.len < 100 ? Math.floor(k.len / p) : Math.floor((k.len - 60) / p) + 1) };
  function advise(f, k, x, B = Bcache(f)) {
    const W = load(k, B, x), o = { W, t: x.t }; if (x.t === 'colle' || x.t === 'rien' || !x.t) return null; let m = Jt.mes(k, x.t); const base = Jt.nbL(k, x.t, Qn());
    if (x.t === 'visb') { const cb = Jt.recH(k, { ...x, m: undefined }), d = k.ff ? m[0] : k.te < 16 ? 3.5 : k.te < 21 ? 4 : k.te < 35 ? 5 : 6, z = k.ft - cb, want = z + (k.ff ? Math.min(k.el * .75, 40) : Math.max(8 * d, z * 1.4)), mx = z + k.el - (k.ff ? 3 : 5), L = Jt.VB.filter(l => l <= mx); m = [d, L.find(l => l >= want) || L.at(-1) || m[1]] }
    if (x.t === 'equ') { const S = Object.keys(Jt.EQ).map(Number).filter(a => a <= Math.min(k.el, 400) * .7 && a <= Math.max(k.F.d[k.w], 20)), n0 = base, a = S.find(a => a >= m[0] && cap(k, { t: 'equ', m: [a] }, W.dir) * n0 >= W.kg) || S.at(-1) || m[0]; m = [a, Jt.EQ[a]] }
    const c = cap(k, { ...x, m }, W.dir), mxN = nMax(k, x), need = c === null ? base : c > 0 ? Math.ceil(W.kg / c - .01) : 99, n = Math.min(mxN, Math.max(base, need)); Object.assign(o, { m, n, cap: c, need, can: need <= mxN });
    const now = cap(k, x, W.dir), nn = x.n || base; o.now = now; o.nn = nn; o.ok = now === null || now * nn >= W.kg * .98; o.same = n === nn && (!m || !x.m && String(m) === String(Jt.mes(k, x.t)) || String(x.m) === String(m)); o.pil = m && (x.t === 'visb') ? r1(m[0] * .7) : 0; o.mat = [K[cls(k.E.p.m)][0], K[cls(k.F.p.m)][0]]; o.src = VAL[x.t]; return o;
  }
  const kg = v => fr(v < 10 ? Math.floor(v * 10) / 10 : Math.floor(v), 1) + ' kg', sing = { visb: 'vis', vis: 'vis', bais: 'vis en biais', equ: 'équerre', tour: 'tourillon', lam: 'lamello', exc: 'excentrique', boul: 'boulon', domi: 'Domino', invi: 'Invis', clam: 'Clamex', tens: 'Tenso', cabi: 'Cabineo', rafi: 'Rafix', clip: 'clip' };
  const nom = (t, n, m) => `${n} ${sing[t] || t}${n > 1 && /^(équerre|tourillon|lamello|excentrique|boulon|clip)$/.test(sing[t]) ? 's' : ''}${m && t !== 'vis' ? ` ${t === 'boul' ? 'M' : ''}${t === 'equ' ? fr(m[0]) + ' × ' + fr(m[0]) : m.map(v => fr(v, 1)).join(' × ')}` : ''}`;
  function html(f, k, x) {
    const a = advise(f, k, x); if (!a) return ''; const { W } = a, t = [`${nom(x.t, a.n, a.m)}`, a.pil ? `avant-trou de ${fr(a.pil, 1)} mm` : ''].filter(Boolean).join(', ');
    return `<div class="fxa${a.ok ? '' : ' w'}"><b>${a.ok && a.same ? 'Dimensions conseillées : c’est bon' : `Conseillé ici : ${esc(t)}`}</b><p>${W.me ? 'Charge que vous avez indiquée' : W.kgm ? `Charge estimée, avec ${fr(W.kgm)} kg par mètre d’étagère` : 'Effort courant, sans charge posée dessus'} : ${kg(W.kg)}${W.dir === 't' ? ', qui tire sur la fixation' : ''}. ${a.cap === null ? 'Tenue de cette attache : voir la fiche du fabricant. Le nombre vient de la longueur du joint.' : `Chaque ${sing[x.t]} tient environ ${kg(a.cap)} (${a.mat[0] === a.mat[1] ? a.mat[0] : a.mat.join(' sur ')}).`}${a.can ? '' : ' Même au maximum, ce type de fixation ne suffit pas : ajoutez un appui dessous, ou prenez plus solide.'}</p>${a.ok ? '' : `<p>Réglage actuel : environ ${kg(a.now * a.nn)} pour ${kg(W.kg)} demandés.</p>`}${a.same ? '' : `<button class="b${a.ok ? '' : ' pri'}" data-fk="cons">Prendre ces dimensions</button>`}<div class="g2">${F('fx.kg', 'Charge sur cette jonction (kg)', x.kg || '', { ph: fr(W.kg) + ', estimée' })}</div><p class="hint">${a.src ? esc(a.src) + ' ' : ''}Repères prudents, pas une garantie. <button class="lk" data-crs="dimv">Comment c’est calculé</button></p></div>`;
  }
  // jonctions trop faibles, pour les alertes
  function weak(f, B = Bcache(f)) { const o = []; for (const k of Jt.links(B)) { const x = f.fx?.[k.id]; if (!x) continue; const a = advise(f, k, x, B); if (a && !a.ok) o.push({ k, a }) } return o }
  return { cls, load, cap, advise, html, weak, kg, nom, nMax };
})();
// ---------- passage des outils ----------
// À l'étape où chaque fixation se pose, l'outil a-t-il la place devant elle ? Outils décrits par tronçons [longueur, rayon], après la longueur de la vis.
const Acc = (() => {
  const T = [['visseuse', [[50, 5], [50, 20], [100, 33]]], ['renvoi d’angle', [[25, 5], [70, 20]]], ['tournevis court ou clé', [[15, 5], [45, 15]]]], memo = new WeakMap();
  const box = p => { const b = bb(p.poly); return { p, a: [b.x0, b.y0, p.z0], b: [b.x1, b.y1, p.z1] } }, skip = p => p.deco || p.cyl || p.biais || p.ref?.r.some(r => Math.abs(r % 90) > .01);
  // premier obstacle sur le trajet de l'outil : [distance libre, pièce]
  function hit(c, d, lead, prof, O) { let t = 1.5; for (const [L, r] of [[lead, 4], ...prof]) for (const e = t + L; t < e; t += 6) { const q = c.map((v, i) => v + d[i] * t), R = d.map(v => r * Math.sqrt(Math.max(0, 1 - v * v))); for (const o of O) if (q.every((v, i) => v > o.a[i] - R[i] + .5 && v < o.b[i] + R[i] - .5)) return [t, o.p] } return null }
  // d'où part l'outil et vers où, pour une fixation posée
  function shots(o, H) {
    const k = o.k, ax = (i, s) => [0, 1, 2].map(j => j === i ? s : 0), out = p => p.map((v, i) => i === k.i ? v + k.s * k.ft : v), S = []; if (o.t === 'visb' || o.t === 'vis' || o.t === 'boul') for (const q of o.P) (q.t === o.t) && S.push([out(q.p), ax(k.i, k.s), (o.t === 'vis' ? Qn().vL : o.m?.[1] || 40), 0]);
    for (const g of H.G) { if (g.id !== k.id) continue; if (g.t === 'equ') { const [a] = g.m; for (const r of [.38, .8]) { const p = [...g.c]; p[g.i] -= g.s * a * r; S.push([p, ax(g.w, g.sd), 16, 1]); if (g.ok) { const q = [...g.c]; q[g.w] += g.sd * a * r; S.push([q, ax(g.i, -g.s), 16, 1]) } } } if (g.t === 'att' && g.a === 'rafi') S.push([g.e, ax(g.w, g.sd), 0, 1]); if (g.t === 'att' && g.a === 'bais') { const d = [0, 0, 0]; d[g.i] = -g.s * .966; d[g.w] = g.sd * .259; S.push([g.e, d, g.m[1] * .3, 1]) } } return S;
  }
  function run(f, B0 = Bcache(f)) {
    if (memo.has(B0)) return memo.get(B0); const o = []; memo.set(B0, o); if (!f.fx || !Object.values(f.fx).some(x => ['visb', 'vis', 'equ', 'rafi', 'bais', 'boul'].includes(x.t))) return o; const N = Notice.plan(f), H = Jt.holes(N.B), seen = new Set(), BX = new Map(N.B.parts.filter(p => !skip(p)).map(p => [p, box(p)]));
    for (const s of N.S) { if (!s.O) continue; const here = [...new Set([...s.show, ...s.hot])]; for (const q of s.O) {
      const k = q.k; if (seen.has(k.id) || !f.fx[k.id]) continue; seen.add(k.id); let w = null; for (const [c, d, lead, own] of shots(q, H)) { const O = here.filter(p => BX.has(p) && p !== k.E.p && p !== k.F.p).map(p => BX.get(p)); let h = null, i = 0; for (; i < T.length; i++) { const r = hit(c, d, lead, T[i][1], O); if (!r) break; h ||= r } if (i && (!w || i > w.i)) w = { i, free: Math.round(h[0]), by: h[1] } } if (w) o.push({ id: k.id, a: k.E.p, b: k.F.p, t: q.t, n: q.P.length, ...w });
    } } return o;
  }
  // écarte du bout les vis qui butent contre une pièce : rend le nombre de jonctions dégagées. f.fx est modifié, à appeler dans edit()
  function shift(f, ids) {
    const ok = q => ids ? ids.includes(q.id) : true, bad = B => run(f, B).filter(w => w.i > 0 && f.fx[w.id] && ok(w)), one = B => bad(B).filter(w => ['visb', 'vis', 'bais', 'boul', 'equ', 'rafi'].includes(w.t)); let B = build(f), A = one(B); if (!A.length) return 0; const L = new Map(Jt.links(B).map(k => [k.id, k])), old = new Map(A.map(w => [w.id, f.fx[w.id].e])), n0 = A.length, lv = new Map(A.map(w => [w.id, w.i]));
    for (const e of [60, 80, 100, 130, 25]) { for (const w of A) if (e < L.get(w.id).len / 3) f.fx[w.id].e = e; A = one(build(f)).filter(w => old.has(w.id)); if (!A.length) break } for (const w of A) old.get(w.id) ? f.fx[w.id].e = old.get(w.id) : delete f.fx[w.id].e; return n0 - A.length;
  }
  const nm = t => ({ equ: 'les équerres', rafi: 'les Rafix', bais: 'les vis en biais', boul: 'les boulons' }[t] || 'les vis');
  const text = w => w.i >= T.length ? `« ${w.a.n} » et « ${w.b.n} » : aucun outil ne passe pour poser ${nm(w.t)}, « ${w.by.n} » est à ${fr(w.free)} mm. Fixez cette jonction avant de poser « ${w.by.n} », ou changez de côté ou de fixation.` : `« ${w.a.n} » et « ${w.b.n} » : la visseuse ne passe pas pour poser ${nm(w.t)}, « ${w.by.n} » est à ${fr(w.free)} mm. Prenez un ${T[w.i][0]}, ou fixez avant de poser « ${w.by.n} ».`;
  return { run, text, shift, of: (f, id) => run(f).find(w => w.id === id), T, hit };
})();
// ---------- pièces jumelles ----------
// Assemblage : p.jm = groupe, p.jx = 1 si la pièce est en miroir. Meuble calculé : jm dans les réglages de l'élément. Une forme changée sur l'une passe aux autres, sans les déplacer.
const Jm = (() => {
  const noId = L => (L || []).map(({ id, ...c }) => c), sig = p => JSON.stringify([p.p, p.t, noId(p.cuts), p.m, p.ch || '', p.fx]), FLD = ['m', 'e', 'h', 'hd', 'hy', 'hp', 'cu'], pick_ = u => Object.fromEntries(FLD.filter(k => u[k] !== undefined).map(k => [k, u[k]])), sigE = u => JSON.stringify(pick_(u));
  const flip = p => { p.p = p.p.map(q => [-q[0], q[1]]).reverse(); if (p.cuts) p.cuts = p.cuts.map(c => Asm.mirC(Asm.O0, c, 0)) };
  const slots = f => { const o = [], go = (n, a) => { for (const k in n.po || {}) if (n.po[k].jm) o.push([a + '|' + k, n.po[k], k]); n.k?.forEach((q, i) => go(q, a + '.' + i)) }; if (f.po) for (const k in f.po) if (f.po[k].jm) o.push(['|' + k, f.po[k], k]); if (f.tree) go(f.tree, ''); return o };
  let busy = false; function sync() {
    const last = H.u.at(-1); if (busy || !last || !P.furn.some(f => isA(f) ? f.parts.some(p => p.jm) : JSON.stringify([f.po, f.tree]).includes('"jm":'))) return; const O = JSON.parse(last)[0];
    for (const f of P.furn) {
      const a = O.find(q => q.id === f.id); if (!a || a.kind !== f.kind || a.vn !== f.vn) continue; let n = 0;
      if (isA(f)) {
        const M = {}; for (const p of f.parts) if (p.jm) (M[p.jm] ||= []).push(p); for (const g in M) { const L = M[g]; if (L.length < 2) { delete L[0].jm; delete L[0].jx; continue }
          const was = p => a.parts.find(q => q.id === p.id && q.jm === g), C = L.filter(p => was(p) && sig(was(p)) !== sig(p)); if (!C.length) continue; const s = C.find(p => selA.includes(p.id)) || C[0], o = was(s), d = Asm.sub(s.c, o.c), m = Asm.mat(o.r), loc = [0, 1, 2].map(j => m[0][j] * d[0] + m[1][j] * d[1] + m[2][j] * d[2]);
          for (const p of L) { if (p === s || p.lk || sig(p) === sig(s) && !!p.jx === !!s.jx) continue; const x = !!p.jx !== !!s.jx, q = { p: clone(s.p), cuts: s.cuts && clone(s.cuts).map(c => ({ ...c, id: uid() })) }; if (x) flip(q); if (sig({ ...s, ...q }) === sig(p)) continue; p.p = q.p; if (q.cuts?.length) p.cuts = q.cuts; else delete p.cuts; for (const k of ['t', 'm', 'ch', 'fx', 'dm']) s[k] === undefined ? delete p[k] : p[k] = clone(s[k]); if (!C.includes(p)) p.c = Asm.add(p.c, Asm.ap(Asm.mat(p.r), [x ? -loc[0] : loc[0], loc[1], loc[2]])).map(v => Math.round(v * 100) / 100); n++ } }
      } else {
        const A = new Map(slots(a).map(([k, u]) => [k, u])), M = {}; for (const q of slots(f)) (M[q[1].jm] ||= []).push(q); for (const g in M) { const L = M[g]; if (L.length < 2) { continue } const C = L.filter(([k, u]) => A.get(k)?.jm === g && sigE(A.get(k)) !== sigE(u)); if (!C.length) continue; const [, s, kk] = C[0]; for (const [, u, k2] of L) { if (u === s || u.lk) continue; const v = clone(pick_(s)); if (v.cu && mirK[kk] === k2) v.cu = mirCu(v.cu); for (const k of FLD) v[k] === undefined ? delete u[k] : u[k] = v[k]; n++ } }
      } if (n && f === F0()) setTimeout(() => toast(n > 1 ? `${n} pièces jumelles ont suivi.` : 'La pièce jumelle a suivi.', 3000), 0);
    }
  }
  // fixations des nouvelles pièces : les mêmes que celles de la pièce copiée
  function fixes(f, map) { if (!f.fx) return; const B = Asm.buildA(f), L = Jt.links(B), old = {}; for (const k of L) if (f.fx[k.id]) old[k.id] = k; const like = (a, b) => a.ff === b.ff && a.sq === b.sq && Math.abs(a.te - b.te) < .5 && Math.abs(a.ft - b.ft) < .5; for (const k of L) { if (f.fx[k.id]) continue; const [a, b] = k.id.split('>'); if (!map[a] && !map[b]) continue; const id = `${map[a] || a}>${map[b] || b}`, src = old[id] ? id : Object.keys(old).find(i => { const [c, d] = i.split('>'); return (map[a] ? c === map[a] : d === map[b]) && like(old[i], k) }); if (!src) continue; const x = clone(f.fx[src]); if (x.c) x.c *= Jt.side0(old[src], B.f.W) * Jt.side0(k, B.f.W); f.fx[k.id] = x } }
  // copie s avec un décalage, ou en miroir sur l'axe mi (0 largeur, 2 profondeur) autour de m
  function copy(f, s, d, mi, m, link) {
    const G = {}, map = {}, N = s.map(p => { const n = { ...clone(p), id: uid(), g: p.g ? G[p.g] ||= uid() : '' }; delete n.lk; if (n.cuts) n.cuts = n.cuts.map(c => ({ ...c, id: uid() })); map[n.id] = p.id; if (link) { p.jm ||= uid(); n.jm = p.jm } else { delete n.jm; delete n.jx }
      if (mi !== undefined) { const R = Asm.mat(n.r); for (let r = 0; r < 3; r++) R[r][0] *= -1; for (let j = 0; j < 3; j++) R[mi][j] *= -1; flip(n); n.r = Asm.euler(R); n.c = n.c.map((v, i) => i === mi ? Math.round((2 * m - v) * 100) / 100 : v); if (link) { if (n.jx) delete n.jx; else n.jx = 1 } if (n.ex) n.ex[mi] *= -1 } else n.c = n.c.map((v, i) => Math.round((v + d[i]) * 100) / 100); return n }); f.parts.push(...N); fixes(f, map); return N;
  }
  const AXN = [['0', 'En largeur'], ['1', 'En hauteur'], ['2', 'En profondeur']];
  function box() {
    const f = F0(), s = partsA(); if (!s.length) return toast('Choisissez d’abord une pièce.'); const b = Asm.bbx(s), a = Asm.bbx(f.parts), sz = [0, 1, 2].map(i => b.b[i] - b.a[i]), fre = [0, 1, 2].map(i => a.b[i] - b.b[i]); let ax = fre.indexOf(Math.max(...fre)); if (fre[ax] < 20) ax = sz.indexOf(Math.min(...sz)); const pas = i => r1(fre[i] > sz[i] + 5 ? fre[i] : sz[i] + 100);
    dialog('Répéter ' + (s.length > 1 ? `ces ${s.length} pièces` : `« ${esc(s[0].n)} »`), `<form>${Sx('jq', 'Comment', 'ec', [['ec', 'À intervalle régulier'], ['mx', 'En face, symétrie gauche-droite'], ['mz', 'En face, symétrie avant-arrière'], ['4', 'Aux quatre coins']])}<div class="g3" data-ec>${F('jn', 'Copies en plus', 1)}${Sx('ja', 'Sens', String(ax), AXN)}${F('jd', 'Entraxe (mm)', pas(ax))}</div><label class="ck"><input type="checkbox" id="jl" checked><span>Garder les copies liées<small>Changer la taille, la matière ou une découpe sur l’une les change toutes.</small></span></label><p class="hint">Les fixations de la pièce sont reprises là où les copies touchent les mêmes pièces.</p><footer><button class="b pri">Répéter</button></footer></form>`, D => {
      const q = $('#jq', D), sh = () => $('[data-ec]', D).hidden = q.value !== 'ec'; q.onchange = sh; $('#ja', D).onchange = e => $('#jd', D).value = fr(pas(+e.target.value), 1).replace(/\s/g, ''); $('form', D).onsubmit = e => {
        e.preventDefault(); const n = clamp(Math.round(num($('#jn', D).value, 1)), 1, 40), i = +$('#ja', D).value, d = num($('#jd', D).value, 0), lk = $('#jl', D).checked, w = q.value; D.close(); if (w === 'ec' && Math.abs(d) < 1) return toast('Indiquez l’écart entre deux copies.'); let N = [];
        edit(() => { if (w === 'ec') for (let j = 1; j <= n; j++) N.push(...copy(f, s, [0, 1, 2].map(k => k === i ? d * j : 0), undefined, 0, lk)); if (w === 'mx' || w === '4') N.push(...copy(f, s, 0, 0, a.c[0], lk)); if (w === 'mz' || w === '4') N.push(...copy(f, [...s, ...(w === '4' ? N : [])], 0, 2, a.c[2], lk)); selA = [...s, ...N].map(p => p.id); multiA = selA.length > 1 });
        const hit = pairsA(f, Bcache(f)).filter(([p, r]) => N.some(z => z.id === p.id || z.id === r.id)).length; toast(`${N.length} copie${N.length > 1 ? 's' : ''} ${lk ? 'liée' : 'posée'}${N.length > 1 ? 's' : ''}.${hit ? ' Attention : certaines se croisent avec d’autres pièces.' : ''}`, 5000)
      };
    });
  }
  // boutons d'un assemblage
  function panel(f, s) {
    const J = [...new Set(s.map(p => p.jm).filter(Boolean))], n = J.length === 1 ? f.parts.filter(p => p.jm === J[0]).length : 0, eq = s.length > 1 && !(J.length === 1 && s.every(p => p.jm)) && s.every(p => sig(p) === sig(s[0]));
    return `<div class="row"><button class="b" data-jm="rep">${ic('jumelle')}Répéter, copies liées</button>${eq ? '<button class="b" data-jm="link">Lier ces pièces identiques</button>' : ''}</div>${n > 1 ? `<div class="jmr"><p><b>${n} pièces jumelles.</b> Taille, matière et découpes changent ensemble. Leur place reste libre.</p><div class="row">${s.length < n ? '<button class="b" data-jm="all">Les choisir toutes</button>' : ''}<button class="b" data-jm="off">${s.length > 1 ? 'Délier ces pièces' : 'Délier celle-ci'}</button></div></div>` : ''}`;
  }
  // meuble calculé : éléments du même nom
  const same = (f, C) => { const B = Bcache(f), K = new Set(B.parts.filter(p => p.k && !p.deco && p.k !== C.k && p.n === C.p.n).map(p => p.k)); return [...K].filter(k => El.info(f, k, B)?.t !== 'x') };
  function panelE(f, C) { if (!C || C.t === 'x' || ['ap', 'ft', 'tr'].includes(C.t)) return ''; const S = same(f, C); if (!S.length) return ''; const g = C.u.jm; return `<div class="jmr">${g ? `<p><b>Élément jumeau.</b> Matière, épaisseur, poignée et découpes changent ensemble sur les éléments liés.</p><div class="row"><button class="b" data-jm="eoff">Délier cet élément</button></div>` : `<div class="row"><button class="b" data-jm="elink">${ic('jumelle')}Lier ${S.length > 1 ? `les ${S.length + 1} éléments identiques` : 'l’élément identique'}</button></div><p class="hint">Matière, épaisseur, poignée et découpes de celui-ci passent aux autres, puis ils changent ensemble.</p>`}</div>` }
  function click(d) {
    if (!d.jm) return false; const f = F0(), s = partsA(), J = s[0]?.jm; switch (d.jm) {
      case 'rep': box(); break; case 'link': edit(() => { const g = uid(); s.forEach(p => { p.jm = g; delete p.jx }) }); toast(`${s.length} pièces liées : elles changeront ensemble.`); break; case 'all': multiA = true; selA = f.parts.filter(p => p.jm === J).map(p => p.id); drawM(); break; case 'off': edit(() => s.forEach(p => { delete p.jm; delete p.jx })); toast('Déliée. Elle change maintenant toute seule.'); break;
      case 'elink': { const C = El.cur(f); if (!C) break; const S = same(f, C); busy = true; try { edit(() => { const g = uid(), a = El.slot(C), v = pick_(a); a.jm = g; for (const k of S) { const q = El.info(f, k, build(f)); if (!q) continue; const u = El.slot(q); if (u.lk) continue; const w = clone(v); if (w.cu && mirK[C.kk] === q.kk) w.cu = mirCu(w.cu); for (const n of FLD) w[n] === undefined ? delete u[n] : u[n] = w[n]; u.jm = g } }) } finally { busy = false } toast(`${S.length + 1} éléments liés.`); break }
      case 'eoff': { const C = El.cur(f); if (C) edit(() => delete El.slot(C).jm); break }
    } return true;
  }
  return { sync, panel, panelE, click, copy, box, fixes, sig };
})();
// ---------- logements prêts à creuser ----------
// [nom, découpes [forme, largeur, hauteur, profondeur, décalage en hauteur], distance conseillée au bord, explication] ; profondeur 0 = traversant
const Lg = (() => {
  const L = {
    bou: ['Tête de vis sous un bouchon', [['rond', 10, 0, 8], ['rond', 4.5, 0, 0]], 0, 'Un bouchon de bois de 10 mm se colle par-dessus la vis.'], tet: ['Tête de vis à ras', [['rond', 9, 0, 3], ['rond', 4.5, 0, 0]], 0, 'La tête descend au ras du bois. Pour une vis de 4 à 4,5 mm.'],
    eq4: ['Équerre 40, largeur 20', [['rect', 20, 40, 2]], 0, 'L’équerre affleure : la pièce posée dessus reste plate.'], eq6: ['Équerre 60, largeur 30', [['rect', 30, 60, 2.5]], 0, 'Pour une équerre plus large. Mesurez la vôtre.'], pla: ['Platine ou plaque', [['rect', 40, 80, 3]], 0, 'Une plaque de liaison noyée dans l’épaisseur.'],
    boM: ['Boulon M8 et sa rondelle', [['rond', 25, 0, 8], ['rond', 9, 0, 0]], 0, 'La tête et la rondelle disparaissent dans le bois.'], ins: ['Insert à visser M6', [['rond', 8.5, 0, 13]], 0, 'Diamètre à vérifier sur l’emballage de l’insert.'], exc: ['Boîtier d’excentrique Ø 15', [['rond', 15, 0, 12.5]], 34, 'Centre à 34 mm du bord, pour un goujon courant.'],
    cha: ['Charnière invisible Ø 35', [['rond', 35, 0, 12.5]], 22.5, 'Centre à 22,5 mm du bord de la porte.'], aim: ['Aimant Ø 10', [['rond', 10, 0, 3.2]], 0, 'Aimant de 10 × 3 mm, collé à la résine.'], ser: ['Accroche en trou de serrure', [['rond', 10, 0, 9], ['rect', 5, 18, 9, 9]], 0, 'La tête entre par le rond, puis glisse dans la fente. Une ferrure du commerce tient mieux.'], cab: ['Passage de câble Ø 60', [['rond', 60, 0, 0]], 0, 'Pour un passe-câble du commerce.']
  }; const S = { k: 'bou', n: 1, e: 100, ax: 0 };
  const SY = ['Sans symétrie', 'Symétrie gauche-droite', 'Symétrie haut-bas', 'Des deux côtés'];
  function bar() { return `<label class="ck rgx"><select class="in" id="lg.k" aria-label="Logement">${Object.entries(L).map(([k, q]) => `<option value="${k}"${k === S.k ? ' selected' : ''}>${q[0]}</option>`).join('')}</select></label><label class="ck rgx">Nombre<input class="in" id="lg.n" inputmode="numeric" size="2" value="${S.n}"></label>${S.n > 1 ? `<label class="ck rgx">Entraxe<input class="in" id="lg.e" inputmode="decimal" size="4" value="${fr(S.e, 1)}"></label><button class="b" data-lg="ax">${S.ax ? 'En hauteur' : 'En largeur'}</button>` : ''}<button class="b${cutO.sy ? ' on' : ''}" data-cx="sy">${ic('sym')}${cutO.sy ? SY[cutO.sy] : 'Symétrie'}</button>` }
  function input(e) { const [a, k] = (e.target.id || '').split('.'); if (a !== 'lg') return false; if (e.type === 'input' && k !== 'k') return true; if (k === 'k') S.k = e.target.value; else { const v = num(e.target.value, S[k]); S[k] = k === 'n' ? clamp(Math.round(v), 1, 20) : Math.max(1, v) } barA(F0()); setHud(L[S.k][3]); return true }
  // pose à l'endroit touché ; près d'un bord, à la distance conseillée
  function tap(h, p) {
    const [nm, C, bd] = L[S.k], b = bb(p.p), t = [0, 1].map(i => snapC(p, h.xy[i], i, 12).v), D = [t[0] - b.x0, b.x1 - t[0], t[1] - b.y0, b.y1 - t[1]], mn = D.indexOf(Math.min(...D)); if (Math.min(...D) < 0) return true; if (bd && D[mn] < bd * 3) t[mn >> 1] = mn === 0 ? b.x0 + bd : mn === 1 ? b.x1 - bd : mn === 2 ? b.y0 + bd : b.y1 - bd; const md = p.t - 2; if (C.every(c => c[3] > 0) && C[0][3] > md) return toast(`Ce panneau de ${fr(p.t, 1)} mm est trop mince pour ce logement.`), true;
    const mk = (x, y, g) => C.map(([k, w, hh, d, dy]) => ({ id: uid(), k, x: r1(x), y: r1(y + (dy || 0)), w, h: hh, d: d > 0 ? Math.min(d, md) : 0, s: h.s, ...(k === 'rect' && w < 10 ? { rd: 9999 } : {}), ...(cutO.sy ? { sy: cutO.sy } : {}), lg: S.k, gr: g + (dy ? 'b' : '') + (d ? '' : 't') })), G = uid(), N = [], a = S.ax, sg = S.n > 1 && t[a] + S.e * (S.n - 1) > (a ? b.y1 : b.x1) - 3 && t[a] - S.e * (S.n - 1) > (a ? b.y0 : b.x0) + 3 ? -1 : 1; let out = 0;
    for (let i = 0; i < S.n; i++) { const x = t[0] + (a ? 0 : sg * i * S.e), y = t[1] + (a ? sg * i * S.e : 0); if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) { out++; continue } N.push(...mk(x, y, G)) } const q = { ...p, cuts: [...(p.cuts || []), ...N] }; if (Math.abs(volC(q) - volC(p)) < 1) return toast('Il n’y a pas de bois à creuser ici.'), true; let r; edit(() => { cPick(p.id); cutId = { pid: p.id, id: N[0].id }; r = cPut(p, q.cuts) }); sayC(r); toast(`${N.length / C.length > 1 ? `${N.length / C.length} logements creusés` : `${nm} : creusé`}.${out ? ` ${out} hors du panneau, laissé${out > 1 ? 's' : ''} de côté.` : ''}`, 3500); return true;
  }
  // une découpe changée passe aux découpes répétées avec elle
  const twin = (L_, o, k) => !k.gr ? L_ : L_.map(q => q.gr !== k.gr || q === k || q.id === k.id ? q : (z => Fo.is(z) ? Fo.gen(z, Fo.cen(q)) : z)({ ...q, ...Object.fromEntries(['w', 'h', 'd', 's', 'rd', 'a', 'f', 'sh', 'mi'].filter(n => JSON.stringify(o[n]) !== JSON.stringify(k[n])).map(n => [n, k[n]])) }));
  function repeat() {
    const c = theCut(), p = cutPart(); if (!c || isFx(c)) return; const n = Asm.near(p, c), w = r1(n.q.x1 - n.q.x0), h = r1(n.q.y1 - n.q.y0), a = n.b.x1 - n.b.x0 >= n.b.y1 - n.b.y0 ? 0 : 1;
    dialog('Répéter cette découpe', `<form><div class="g3">${F('rn', 'Copies en plus', 1)}${Sx('ra', 'Sens', String(a), [['0', 'En largeur'], ['1', 'En hauteur']])}${F('rd', 'Entraxe (mm)', r1((a ? h : w) + 50))}</div><p class="hint">Les copies restent liées : changer la taille ou la profondeur de l’une les change toutes. Un entraxe négatif va vers la gauche ou vers le bas.</p><footer><button class="b pri">Répéter</button></footer></form>`, D => $('form', D).onsubmit = e => {
      e.preventDefault(); const k = clamp(Math.round(num($('#rn', D).value, 1)), 1, 60), i = +$('#ra', D).value, d = num($('#rd', D).value, 0); D.close(); if (Math.abs(d) < 1) return; const S0 = c.gr && c.lg ? p.cuts.filter(q => q.lg === c.lg && Math.hypot(q.x - c.x, q.y - c.y) < 12) : [c], N = [], b = n.b; let out = 0; const P_ = clone(p); for (const q of P_.cuts) if (S0.some(z => z.id === q.id)) q.gr ||= uid();
      for (let j = 1; j <= k; j++) for (const q of S0) { const z = { ...clone(P_.cuts.find(v => v.id === q.id)), id: uid() }; if (i) z.y = r1(z.y + d * j); else z.x = r1(z.x + d * j); if (z.x < b.x0 || z.x > b.x1 || z.y < b.y0 || z.y > b.y1) out++; else N.push(z) } if (!N.length) return toast('Les copies tombent hors du panneau.'); let r; edit(() => r = cPut(p, [...P_.cuts, ...N])); sayC(r); toast(`${N.length} copie${N.length > 1 ? 's' : ''} creusée${N.length > 1 ? 's' : ''}.${out ? ' Celles qui sortaient du panneau sont laissées de côté.' : ''}`)
    });
  }
  function click(d) { if (d.lg === 'ax') { S.ax = S.ax ? 0 : 1; barA(F0()); return true } if (d.lg === 'rep') { repeat(); return true } if (d.lg === 'go') { openD.cuts = true; setCut('loge'); setHud(cSel() ? 'Touchez l’endroit à creuser' : 'Touchez d’abord la pièce à creuser'); return true } return false }
  return { bar, input, tap, twin, click, L, S };
})();
