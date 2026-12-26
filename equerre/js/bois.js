// Mouvements du bois : un panneau massif gonfle et se rétracte en largeur. Équerre repère ceux qui sont retenus par une colle ou une vis.
// f.ms = { matière: 1 massif, 0 non } ; f.mo = { jonction: 1 jeu prévu } ; une fixation qui laisse glisser peut aussi le dire : f.fx[jonction].ob = 1
IC.fil = 'M3 7c5-3 8 3 18 0M3 12c5-3 8 3 18 0M3 17c5-3 8 3 18 0';
// retrait total du bois vert au bois anhydre, en % : [tangentiel, radial]. FCBA, repris par la fédération nationale du bois ; teck et bois rouges : Forest Products Laboratory
const RET = { chene: [10, 5], chgris: [10, 5], noyer: [7.5, 5.5], hetre: [12, 6], bouleau: [9, 6], pin: [8, 5], frene: [8, 6], merisier: [10, 5], teck: [5.8, 2.5] }, SRET = [['FCBA et Fédération nationale du bois, le retrait du bois', 'https://franceboisforet.fr/wp-content/uploads/2024/04/Fiches-C13-LRDB_6-pages_2018.pdf'], ['Tableau du Forest Products Laboratory', 'https://woodbin.com/ref/wood-shrinkage-table/']];
const Bo = (() => {
  // variation d'humidité du bois retenue entre l'hiver et l'été, en points : choix prudent d'Équerre
  const DH = { sec: 5, hum: 7, ext: 10 }, FREE = ['', 'rien', 'clip'], own = (o, k) => Object.hasOwn(o, k ?? ''), base = m => m === 'pin' || m === 'teck' || m === 'hetre', mas = (f, m) => own(RET, m) && !/contreplaqu/i.test(MATS[m]?.n || '') && (f.ms?.[m] !== undefined ? !!f.ms[m] : base(m)), nom = m => ({ chene: 'Chêne', chgris: 'Chêne gris', noyer: 'Noyer', hetre: 'Hêtre', pin: 'Pin', frene: 'Frêne', merisier: 'Merisier', teck: 'Teck' })[m] || MATS[m].n;
  // mm de variation pour w mm de largeur : débit sur dosse, le cas le plus défavorable
  const move = (m, w, dh) => w * (RET[m]?.[0] || 0) / 100 * dh / 30;
  // axe du fil d'une pièce : celui de sa longueur de débit
  const grain = e => { const A = [0, 1, 2].filter(i => i !== e.th || e.sq); return A.sort((i, j) => Math.abs(e.d[i] - e.p.L) - Math.abs(e.d[j] - e.p.L))[0] };
  function list(f, B = Bcache(f)) {
    if (!B.parts.some(p => mas(f, p.m))) return []; const o = [], dh = DH[Co.lieu(f)]; let L; try { L = Jt.links(B) } catch { return [] }
    for (const k of L) for (const [S, O] of [[k.E, k.F], [k.F, k.E]]) {
      if (!mas(f, S.p.m) || S.sq) continue; const g = grain(S), w = [0, 1, 2].find(i => i !== S.th && i !== g); if (w === k.i) continue; const len = k.hi[w] - k.lo[w]; if (len < 120) continue;                  // le contact doit suivre la largeur qui bouge
      if (mas(f, O.p.m) && !O.sq && grain(O) !== w) continue;                    // l'autre pièce, massive, bouge avec elle
      const t = Co.fixT(f, k), gl = !!Co.at(f, k); if (!gl && (FREE.includes(t) || f.fx?.[k.id]?.ob)) continue; const mm = move(S.p.m, len, dh); if (mm < 1) continue; o.push({ k, S, O, len, mm, gl: gl || ['colle', 'tour', 'lam', 'tens'].includes(t), ok: !!f.mo?.[k.id] });
    } return o.sort((a, b) => b.mm - a.mm);
  }
  const say = q => `« ${q.S.p.n} » en ${nom(q.S.p.m).toLowerCase()} massif peut varier d’environ ${fr(q.mm, 1)} mm sur ${fr(q.len)} mm, mais « ${q.O.p.n} » le retient`;
  const fixs = q => q.gl ? `Collez seulement au milieu ou à l’avant, sur 5 à 10 cm, et laissez le reste glisser.` : /plateau|dessus|plan/i.test(q.S.p.n + q.O.p.n) ? 'Vissez par des trous allongés, ou avec des taquets de plateau.' : 'Gardez une fixation serrée au milieu, et des trous allongés pour les autres.';
  function check(f, B) { const L = list(f, B).filter(q => !q.ok), M = new Map(); for (const q of L) { const k = q.S.p.n + q.O.p.n; if (!M.has(k)) M.set(k, q) } const o = [...M.values()].slice(0, 4).map(q => ({ l: q.mm >= 3 ? 2 : 1, open: 'mvt', ps: [q.S.p, q.O.p], t: `${say(q)} : il risque de se fendre ou de se voiler. ${fixs(q)}` })); return o }
  function panel(f) {
    const B = Bcache(f), M = [...new Set(B.parts.filter(p => !p.deco && own(RET, p.m) && !/contreplaqu/i.test(MATS[p.m].n)).map(p => p.m))]; if (!M.length) return ''; const L = list(f, B), bad = L.filter(q => !q.ok).length, wide = M.filter(m => mas(f, m)).map(m => { const w = Math.max(0, ...B.parts.filter(p => p.m === m && !p.deco && !p.cyl).map(p => p.l)); return [m, w, move(m, w, DH[Co.lieu(f)])] }).filter(q => q[1] >= 60);
    return D('mvt', `Mouvements du bois${bad ? ` (${bad} à revoir)` : ''}`, `<p class="hint">Le bois massif gonfle l’été et se rétracte l’hiver, en largeur. Le plaqué, le contreplaqué et le MDF ne bougent presque pas.</p>${M.map(m => `<label class="ck"><input type="checkbox" id="ms.${m}"${mas(f, m) ? ' checked' : ''}>${esc(nom(m))} : bois massif, pas plaqué</label>`).join('')}${wide.length ? `<div class="plist mul">${wide.map(([m, w, v]) => `<div><b>${esc(nom(m))}, pièce la plus large : ${fr(w)} mm</b><span>± ${fr(v / 2, 1)} mm</span></div>`).join('')}</div>` : ''}
    ${L.slice(0, 20).map(q => `<div class="${q.ok ? 'okb' : 'warn'}"><p>${esc(say(q))}.${q.ok ? ' Jeu prévu.' : ' ' + esc(fixs(q))}</p><label class="ck"><input type="checkbox" id="mo.${esc(q.k.id)}"${q.ok ? ' checked' : ''}>J’ai prévu le jeu</label></div>`).join('')}${wide.length && !L.length ? '<p class="hint"><b>Aucun panneau massif n’est retenu en largeur.</b></p>' : ''}<p class="hint">Calcul prudent, planche débitée sur dosse, pour ${DH[Co.lieu(f)]} points d’humidité du bois entre l’hiver et l’été.</p><div class="row"><button class="b" data-crs="b_bouge">${ic('guidel')}Pourquoi le bois bouge</button></div>`);
  }
  function field(id, val, chk) { const i = id.indexOf('.'), a = id.slice(0, i), k = id.slice(i + 1), f = F0(); if (a !== 'ms' && a !== 'mo') return false; if (!f) return true; edit(() => { const o = f[a] ||= {}; if (a === 'ms') { if (chk === base(k)) delete o[k]; else o[k] = chk ? 1 : 0 } else if (chk) o[k] = 1; else delete o[k]; if (!Object.keys(o).length) delete f[a] }); return true }
  const lines = f => list(f).filter(q => q.ok).map(q => `Laisser le jeu : ${say(q)}. ${fixs(q)}`), c0 = checkF; checkF = (f, B, load) => c0(f, B, load).concat(check(f, B));
  return { list, move, check, panel, field, lines, DH, nom };
})();
