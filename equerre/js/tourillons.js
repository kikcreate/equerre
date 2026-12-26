// Préperçages des tourillons : quels trous percer, où, à quel diamètre et à quelle profondeur, avant de monter le meuble
IC.percer = 'M12 3v9M9 5l6 2M9 9l6 2M12 12l-2 3h4zM4 19h16';
const To = (() => {
  // tourillons courants : diamètre, longueur, profondeur dans la face
  const DIM = [[6, 30, 10], [8, 30, 12], [8, 35, 12], [8, 40, 13], [10, 40, 14], [10, 50, 16], [12, 50, 18]], s_ = n => n > 1 ? 's' : '', join = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' et ' + L.at(-1), n1 = v => fr(v, 1), uniq = L => [...new Set(L)].sort((a, b) => a - b), cle = c => c.map(v => Math.round(v * 2)).join();
  const COTE = { G: ['chant gauche', 'v'], D: ['chant droit', 'v'], H: ['chant du haut', 'u'], Bs: ['chant du bas', 'u'], A: ['face A', 'f'], B: ['face B', 'f'] };
  // une suite de cotes : « à 50, 210 et 370 mm »
  const suite = V => `à ${V.length > 9 ? `${n1(V[0])} mm, puis tous les ${n1((V.at(-1) - V[0]) / (V.length - 1))} mm environ jusqu’à ${n1(V.at(-1))}` : join(V.map(n1))} mm`;
  // trous de tourillon de chaque pièce, groupés par côté de la pièce et par pièce reçue. N : { f, B } rendu par Notice.plan
  function de(N) {
    const { f, B } = N, L0 = [{ f, B, q: 1, name: f.name }]; cutList(L0); const W = new Map(), H = B.pl ? B.pl() : Jt.holes(B); for (const q of H.L) for (const h of q.H) if (h.t === 'tour') { const k = cle(h.c); W.has(k) ? W.get(k).push(q.p) : W.set(k, [q.p]) }
    const F = Jt.plans(L0).F.map(s => ({ ...s, h: s.h.filter(h => h.t === 'tour') })).filter(s => s.h.length); let n = 0; const M = new Map(); for (const s of F) { const k = s.p.rep + '|' + s.h.map(h => [h.f, h.u, h.v, h.w, h.d, h.h].join()).join(';'); if (M.has(k)) M.get(k).q += s.q; else M.set(k, { ...s }) }
    const P_ = [...M.values()], cp = {}, ci = {}; P_.forEach(s => cp[s.p.rep] = (cp[s.p.rep] || 0) + 1); for (const s of P_) {
      s.id = s.p.rep + (cp[s.p.rep] > 1 ? String.fromCharCode(97 + (ci[s.p.rep] = (ci[s.p.rep] ?? -1) + 1)) : ''); const G = new Map(); for (const h of s.h) { n += s.q; const o = W.get(cle(h.c))?.find(p => p !== s.p && p.rep !== s.p.rep) || W.get(cle(h.c))?.find(p => p !== s.p), k = [h.f, o?.rep, h.d, h.h, h.ph].join('|'); G.has(k) ? G.get(k).H.push(h) : G.set(k, { f: h.f, o, d: h.d, h: h.h, ph: h.ph, H: [h] }) }
      s.G = [...G.values()].map(g => {
        const [nm, a] = COTE[g.f]; let w = ''; if (a === 'f') { const U = uniq(g.H.map(h => h.u)), V = uniq(g.H.map(h => h.v)); w = V.length <= U.length ? `${suite(U)} du bout gauche, à ${join(V.map(n1))} mm du bord bas` : `${suite(V)} du bord bas, à ${join(U.map(n1))} mm du bout gauche` } else { const V = uniq(g.H.map(h => h[a])), E = uniq(g.H.map(h => h.w)); w = `${suite(V)} du ${a === 'v' ? 'bord bas' : 'bout gauche'}, ${E.length === 1 && Math.abs(E[0] - s.e / 2) < .3 ? `au milieu de l’épaisseur (${n1(E[0])} mm)` : `à ${join(E.map(n1))} mm de la face B`}` }
        return { ...g, n: g.H.length, nm, w, t1: `${g.H.length} trou${s_(g.H.length)} Ø ${n1(g.d)}, profondeur ${n1(g.h)} mm`, t2: `${nm[0].toUpperCase() + nm.slice(1)}${g.o ? `, pour ${g.o.n.toLowerCase()} (${g.o.rep})` : ''}${g.ph ? `, utile à ${g.ph}` : ''}` };
      });
    } return { P: P_, n, t: Math.round(n / 2), e: P_.flatMap(s => s.G.filter(g => COTE[g.f][1] !== 'f').map(() => s.e)) };
  }
  // conseil : un tourillon ne dépasse pas la moitié de l'épaisseur du panneau percé dans son chant
  const conseil = R => { const e = Math.min(...R.e, 99); return e < 15 ? DIM[0] : e < 22 ? DIM[1] : e < 30 ? DIM[4] : DIM[4] };
  const deps = R => { const F = [], C = []; for (const s of R.P) for (const g of s.G) (COTE[g.f][1] === 'f' ? F : C).push(g.h); return [uniq(F), uniq(C)] };
  function regles(R) { const q = Qn(), [F, C] = deps(R); return [`Percez au foret à bois de ${n1(q.tD)} mm, à pointe de centrage, bien droit : un guide de perçage aide beaucoup.`, `Collez un ruban sur le foret pour vous arrêter à temps : ${[F.length && `${join(F.map(n1))} mm dans les faces`, C.length && `${join(C.map(n1))} mm dans les chants`].filter(Boolean).join(', ')}.`, `Le tourillon mesure ${n1(q.tL)} mm : les deux trous réunis en font ${n1(q.tL + 2)}, pour laisser de la place à la colle.`, `Percez d’abord les chants. Des centreurs de ${n1(q.tD)} mm glissés dans ces trous marquent ensuite l’autre pièce au bon endroit.`, 'Faites un essai sur une chute, puis un montage à sec avant de coller.'] }
  // coupe des deux pièces et du tourillon, avec ses cotes (mm réels × k)
  function coupe(R, k = 2) {
    const q = Qn(), [F, C] = deps(R), a = F.at(-1) || q.tP, b = C.find(v => v >= q.tL + 1.9 - a) || q.tL + 2 - a, d = q.tD, e = R.e[0] || 18, ft = Math.max(a + 5, Math.min(e, 30)), D = new Dwg(1 / k), INK = '#17212b', h = 40, tx = (x, y, t, o) => D.text(x, y, t, 4.2, { c: INK, ...o });
    D.rect(0, -h / 2, ft, h, { w: .5, c: INK, f: '#fbe3bd' }); D.rect(ft, -e / 2, b + 16, e, { w: .5, c: INK, f: '#f6d5a0' }); D.rect(ft - a, -d / 2, a + b, d, { w: .35, c: INK, f: '#ffffff' }); D.rect(ft - a + 1, -d / 2 + .4, q.tL, d - .8, { w: .35, c: INK, f: '#c98d4e' }); for (const v of [-.22, 0, .22]) D.line(ft - a + 2.5, v * d, ft - a + q.tL - .5, v * d, .15, { c: INK }); const y = h / 2 + 4; for (const x of [ft - a, ft, ft + b]) D.line(x, d / 2 + 1, x, y + 2, .13, { c: '#c4301c' }); D.line(ft - a, y, ft + b, y, .25, { c: '#c4301c' }); tx(ft - a / 2, y + 5 / k, n1(a), { b: 1, c: '#b3240f' }); tx(ft + b / 2, y + 5 / k, n1(b), { b: 1, c: '#b3240f' }); tx(ft + b + 2, 1.5 / k, `Ø ${n1(d)}`, { a: 's', b: 1, c: '#b3240f' }); tx(ft / 2, -h / 2 - 1.6, 'face', {}); tx(ft + b / 2 + 8, -e / 2 - 1.6, 'chant'); return D;
  }
  // dessin d'une pièce avec ses trous ; le rond porte le numéro de la pièce qui vient s'y fixer
  function dessin(s, w, h) {
    const S = Math.max(s.L / w, s.l / h, .5), D = Jt.dwg(s, S, .8), z = Math.min(3.1 * S, s.l * .3); for (const g of s.G) if (g.o) { const H = g.H, a = H[0], b = H[Math.min(1, H.length - 1)]; let x = (a.u + b.u) / 2, y = (a.v + b.v) / 2; if (g.f === 'G') x = g.h + z * 1.3; else if (g.f === 'D') x = s.L - g.h - z * 1.3; else if (g.f === 'H') y = s.l - g.h - z * 1.3; else if (g.f === 'Bs') y = g.h + z * 1.3; else if (H.length < 2) x += x + z * 3 < s.L ? z * 2 : -z * 2; x = clamp(x, z, Math.max(z, s.L - z)); y = clamp(y, z, Math.max(z, s.l - z)); D.circ(x, -y, z, { w: .4, c: '#17212b', f: '#ffffff' }); D.text(x, -y + z * .36, g.o.rep, z / S * 1.05, { b: 1, c: '#17212b' }) } return D;
  }
  const svg = (d, S) => { const b = d.box(), p = 1.5 * (S || d.S); return `<svg viewBox="${r1(b.x - p)} ${r1(b.y - p)} ${r1(b.w + 2 * p)} ${r1(b.h + 2 * p)}" aria-hidden="true">${d.svgInner()}</svg>` };
  // ce qu'une étape demande : « Ø 8 mm, 12 mm de profondeur dans (1), 20 mm dans (2) »
  function phrase(O) { const M = new Map(); let d = 0; for (const o of O) if (o.P.some(p => p.t === 'tour')) for (const [e, p] of [[o.dF, o.k.F.p], [o.dE, o.k.E.p]]) if (e) { d ||= e.d; const k = n1(e.h); M.set(k, (M.get(k) || new Set()).add(p.rep)) } return M.size ? `Vérifiez les trous des tourillons : Ø ${n1(d)} mm, ${[...M].map(([h, R], i) => `${h} mm${i ? '' : ' de profondeur'} dans ${join([...R].map(r => `(${r})`))}`).join(', ')}.` : '' }
  // les mêmes données pour la notice à l'écran
  const data = R => R.n ? { t: R.t, n: R.n, tips: regles(R), cut: svg(coupe(R)), P: R.P.map(s => ({ r: s.id, n: s.p.n, q: s.q, d: `${n1(s.L)} × ${n1(s.l)} × ${n1(s.e)} mm`, svg: svg(dessin(s, 110, 44)), G: s.G.map(g => [g.t1, `${g.t2} : ${g.w}.`]) })) } : null;

  // ---------- le meuble a-t-il déjà ces trous ? sinon, les y mettre ----------
  const manque = f => { if (Jt.jn(f) !== 'aucun') return []; const { f: g } = Notice.ready(f); return Object.entries(g.fx || {}).filter(([id, x]) => x.t === 'tour' && !f.fx?.[id]) };
  function poser(f) { const L = manque(f); if (L.length) for (const [id, x] of L) (f.fx ||= {})[id] = x; return L.length }
  const src = f => P.furn.find(q => q.id === f.id) || f;
  function box(f0) {
    const f = src(f0), qn0 = P.qn, q0 = Qn(), D0 = [q0.tD, q0.tL, q0.tP]; let D = D0, R = null; const L = DIM.some(d => d.join() === D0.join()) ? DIM : [D0, ...DIM], moi = f0._e !== undefined && f.ep ? f0 : f;
    const calc = () => { P.qn = { ...q0, tD: D[0], tL: D[1], tP: D[2] }; try { R = de(Notice.plan(moi)) } finally { if (qn0) P.qn = qn0; else delete P.qn; cutList(usedFurn(P)) } }, avec = fn => { P.qn = { ...q0, tD: D[0], tL: D[1], tP: D[2] }; try { return fn() } finally { if (qn0) P.qn = qn0; else delete P.qn } };
    calc(); if (!R.n) return toast('Aucun tourillon dans ce meuble.'); const C = conseil(R), miss = manque(f).length;
    const corps = () => avec(() => `<p><b>${R.t} tourillon${s_(R.t)}, ${R.n} trous dans ${R.P.reduce((a, s) => a + s.q, 0)} pièces.</b> ${miss ? 'Équerre propose ces tourillons, mais les trous ne sont pas encore dans votre meuble.' : 'Ces trous sont dans votre meuble, ses plans de perçage et son DXF.'}</p>${D[0] > Math.min(...R.e, 99) * .55 ? `<div class="warn"><p>Un tourillon de ${n1(D[0])} mm est gros pour un panneau de ${n1(Math.min(...R.e))} mm : le bois risque de fendre.</p></div>` : ''}<div class="to-r"><div>${svg(coupe(R))}</div><ul>${regles(R).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div><h3 class="h3">Pièce par pièce</h3><p class="hint">Cotes en millimètres, depuis le coin bas gauche du dessin. Trait plein : face A, celle de droite, du dessus ou de devant. Tirets : face B. Le numéro dans le rond est la pièce qui s’y fixe.</p><div class="to-l">${R.P.map(s => `<div><b>${esc(s.id)}  ${esc(s.p.n)}, × ${s.q}</b>${svg(dessin(s, 110, 44))}${s.G.map(g => `<p><b>${esc(g.t1)}</b><br>${esc(g.t2)} : ${esc(g.w)}.</p>`).join('')}</div>`).join('')}</div>`);
    dialog('Préperçages des tourillons', `${Sx('to.d', 'Tourillon', D.join(), L.map(d => [d.join(), `Ø ${n1(d[0])} × ${n1(d[1])} mm${d === C ? ', conseillé ici' : ''}`]))}<div id="toc">${corps()}</div><footer><button class="b" data-to="non">Notice sans changer</button><button class="b pri" data-to="ok"></button></footer>`, d => {
      d.classList.add('tod'); const lib = () => { const ch = D.join() !== D0.join(), b = $('[data-to=ok]', d); b.hidden = !miss && !ch; b.textContent = miss ? 'Ajouter ces trous à mon meuble' : 'Utiliser ce tourillon'; $('[data-to=non]', d).textContent = b.hidden ? 'Voir la notice' : 'Notice sans changer' }; lib();
      d.addEventListener('change', e => { if (e.target.id !== 'to.d') return; D = e.target.value.split(',').map(Number); calc(); $('#toc', d).innerHTML = corps(); lib() });
      d.addEventListener('click', e => { const k = e.target.closest('[data-to]')?.dataset.to; if (!k) return; d.close(); if (k === 'ok') { let n = 0; edit(() => { if (D.join() !== D0.join()) P.qn = { ...q0, tD: D[0], tL: D[1], tP: D[2] }; n = poser(f) }); toast(n ? `Trous ajoutés sur ${n} jonction${s_(n)}. Les plans de perçage suivent.` : 'Tourillon changé dans tout le projet. Les perçages suivent.', 5000) } setTimeout(() => Notice.open(f0._e !== undefined ? f0 : f), 60) });
    });
  }
  return { de, regles, coupe, dessin, phrase, data, box, manque, poser, n1 };
})();
