// Objets et personnes posés dans un meuble pendant la conception. f.ob : mêmes champs qu'un objet du plan (x, y au sol, e hauteur), dans le repère des pièces.
// Ils servent de repère : jamais dans le débit, les achats, la notice ou les plans transmis.
IC.temoin = 'M4 20h16M6 20v-7h6v7M9 13V9M15 20v-6M13.500 14h3l-.5-5h-2zM15 5.500a1.500 1.500 0 100 .1'; IC.humain = 'M12 3a2 2 0 100 4 2 2 0 000-4M8 21l1-7-2-1V9h10v4l-2 1 1 7';
const Tem = (() => {
  let sel = null; const list = f => f?.ob || [], item = () => { const f = F0(); return sel && list(f).find(q => q.id === sel) || null }, live = () => mode === 'meubles' && mv === '3d' && !F0()?.obh && !Fil.tool && !Cf.tool && !cutOn, red = () => V3.req(), dz = f => Bcache(f).off?.[1] || 0;
  // pavés des pièces du meuble, dans le repère de la vue
  const boxC = new WeakMap(); function boxes(f) { const B = Bcache(f); if (!boxC.has(B)) boxC.set(B, isA(f) ? f.parts.map(p => { const b = Asm.bbx([p]); return { n: p.n, id: p.id, a: b.a, b: b.b } }) : B.parts.filter(p => !p.deco).map(p => { const b = bb(p.poly); return { n: p.n, id: p.k, a: [b.x0, b.y0, p.z0], b: [b.x1, b.y1, p.z1], fa: p.cat === 'facade' || DOORK.test(p.k?.split('|')[1] || '') } })); return boxC.get(B) }
  const boxO = it => { const c = corners(it, P), e = it.e || 0, s = itSize(it, P); return { a: [Math.min(...c.map(q => q[0])), e, Math.min(...c.map(q => q[1]))], b: [Math.max(...c.map(q => q[0])), e + s[2], Math.max(...c.map(q => q[1]))] } };
  const ov = (o, q, t, no) => [0, 1, 2].every(i => i === no || Math.min(o.b[i], q.b[i]) - Math.max(o.a[i], q.a[i]) > t), hits = (f, it, o = boxO(it)) => boxes(f).filter(q => ov(o, q, 1.5));
  // place libre jusqu'à la pièce voisine, dans une direction
  function gap(f, it, i, s) { const o = boxO(it); let g = null; for (const q of boxes(f)) { if (!ov(o, q, 2, i)) continue; const d = s > 0 ? q.a[i] - o.b[i] : o.a[i] - q.b[i]; if (d > -1.5 && (!g || d < g.d)) g = { d: Math.max(0, d), n: q.n } } return g }
  // se cale contre la face la plus proche, le long d'un axe
  function snap(f, it, i, t) {
    if (!guideOn) return ''; const o = boxO(it); let b = null; const L = boxes(f).filter(q => ov(o, q, 2, i)).flatMap(q => [{ d: q.b[i] - o.a[i], n: q.n, k: i === 1 ? 'posé sur' : 'contre' }, { d: q.a[i] - o.b[i], n: q.n, k: i === 1 ? 'sous' : 'contre' }]); if (i === 1) L.push({ d: dz(f) - o.a[1], n: '', k: 'posé au sol' });
    for (const q of L) if (Math.abs(q.d) < t && (!b || Math.abs(q.d) < Math.abs(b.d))) b = q; if (!b) return ''; if (i === 0) it.x += b.d; else if (i === 2) it.y += b.d; else it.e = (it.e || 0) + b.d; return b.n ? `${b.k} « ${b.n} »` : b.k;
  }
  const thru = (f, it) => { const h = hits(f, it)[0]; return h ? `traverse « ${h.n} »` : '' }, say = (...L) => { const t = [...new Set(L.filter(Boolean))].join(', '); return t && t[0].toUpperCase() + t.slice(1) };
  const H = mk3({
    item, all: () => list(F0()), lkAll: () => false, lock: it => !!it?.lk, top: () => 6000, back: () => false, host: '#mview', busy: () => false, hit: e => { const h = V3.temHit(e); return h && { id: h.id, p: h.p } }, riders: () => [], stack() { }, back0: () => drawM(), redo: () => V3.tem(), len: (it, h, i, v) => Math.round(v), field: (k, v) => field('tm.' + k, v),
    free(it) { const f = F0(), o = boxO(it), r = (it.r || 0) % 90, z = [(o.a[0] + o.b[0]) / 2, (o.a[2] + o.b[2]) / 2]; return r ? [] : [[0, -1], [0, 1], [2, -1], [2, 1]].map(([i, s], j) => { const g = gap(f, it, i, s); return g && g.d > .5 ? { j, b: g.d, u: i ? [0, s] : [s, 0], p: i ? [z[0], s > 0 ? o.b[2] : o.a[2]] : [s > 0 ? o.b[0] : o.a[0], z[1]] } : null }).filter(Boolean) },
    fr(j, b, v) { const it = item(), n = num(v, NaN); if (!(n >= 0)) return toast('Tapez une mesure, par exemple 20.'); edit(() => { const d = (j % 2 ? 1 : -1) * (b - n); if (j < 2) it.x = r1(it.x + d); else it.y = r1(it.y + d) }) },
    move(it, g, vk, x, y, e) { const f = F0(), t = 10 / vk; it.x = Math.round(x); it.y = Math.round(y); if (e !== null) it.e = Math.max(dz(f), Math.round(e)); const L = [snap(f, it, 0, t), snap(f, it, 2, t), e === null ? '' : snap(f, it, 1, t)]; it.x = r1(it.x); it.y = r1(it.y); it.e = r1(it.e || 0); return say(...L, thru(f, it)) },
    lift(it, g, v, vk) { const f = F0(); it.e = clamp(Math.round(v), dz(f), 5000); const t = snap(f, it, 1, 12 / vk); it.e = r1(it.e); return `À ${fr(it.e - dz(f), 1)} mm du sol${t || thru(f, it) ? ', ' + [t, thru(f, it)].filter(Boolean).join(', ') : ''}` },
    tap: e => { const h = V3.temHit(e); pick(h?.id || null) }
  }); H.hud = setHud;
  function clear() { selA = []; selE = null; El.setM(F0(), []); multiA = false; mateA = null; stretchOn = false; fxOn = false }
  function pick(id) { if (id === sel) return red(); sel = id; if (id) clear(); drawM() }
  // une place libre : sur la pièce choisie, sinon sur le plateau ou l'étagère où l'objet tient, sinon à côté du meuble
  function spot(f, it, id) {
    const s = itSize(it, P), man = OBJ[it.o].cat === 'gens', o0 = Bcache(f).off || [0, 0, 0], X0 = isA(f) ? o0[0] : 0, Z0 = isA(f) ? o0[2] : 0; it.r = 0; it.e = dz(f); if (man) { it.r = 180; it.x = r1(X0 + f.W / 2); it.y = r1(Z0 + f.D + s[1] / 2 + 250); return } if (OBJ[it.o].pos === 'plaf') { it.x = X0 + f.W / 2; it.y = Z0 + f.D / 2; it.e = dz(f) + f.H + 600; return }
    const L = boxes(f).filter(q => { const h = q.b[1] - q.a[1]; return h < 80 && h < q.b[0] - q.a[0] && h < q.b[2] - q.a[2] }), me = L.filter(q => q.id === id), oth = list(f).filter(q => q !== it).map(boxO); let b = null;
    for (const q of me.length ? me : L) { const d = q.b[2] - q.a[2], w = q.b[0] - q.a[0]; if (s[0] > w + 60 || s[1] > d + 120) continue; for (const x of [(q.a[0] + q.b[0]) / 2, q.a[0] + s[0] / 2 + 5, q.b[0] - s[0] / 2 - 5]) { it.x = r1(x); it.y = r1(s[1] < d - 20 ? q.b[2] - s[1] / 2 - 10 : q.a[2] + s[1] / 2 + 2); it.e = r1(q.b[1]); const o = boxO(it); if (boxes(f).some(k => !k.fa && ov(o, k, 1.5)) || oth.some(k => ov(o, k, 1.5))) continue; const v = Math.abs(q.b[1] - 850) + (x === (q.a[0] + q.b[0]) / 2 ? 0 : 1); if (!b || v < b.v) b = { v, x: it.x, y: it.y, e: it.e } } }
    if (b) { it.x = b.x; it.y = b.y; it.e = b.e } else { it.x = r1(X0 + f.W + s[0] / 2 + 150 + oth.length * 60); it.y = r1(Z0 + f.D / 2); it.e = dz(f) }
  }
  function add(cat0 = '') {
    const f = F0(), id = cSel(), n = Bcache(f), c = !id && f.kind === 'caisson' && selC.length ? n.cells.find(c => c.path.join() === selC.join()) : null; catalog({ obj: 1, cat0, title: cat0 === 'gens' ? 'Ajouter une personne' : 'Ajouter un objet ou une personne', pick(k, it) { if (k !== 'o') return; if (Fil.tool) Fil.stop(); if (Cf.tool) Cf.stop(); if (cutOn) setCut(''); spot(f, it, id || c?.k); clear(); sel = it.id; mv = '3d'; V3.ex = 0; delete f.obh; last3 = ''; edit(() => (f.ob ||= []).push(it)); setMode('meubles'); toast(OBJ[it.o].cat === 'gens' ? 'Personne ajoutée devant le meuble. Tirez une flèche pour la déplacer.' : 'Tirez une flèche pour déplacer l’objet sur un seul axe.', 4500) } });
  }
  function drop(f, it) { const o = boxO(it), L = boxes(f).filter(q => q.b[1] <= o.a[1] + 1.5 && ov(o, q, 2, 1)); it.e = r1(Math.max(dz(f), ...L.map(q => q.b[1]))) }
  function field(id, val) {
    const [a, k] = id.split('.'); if (!/^tm[vc]?$/.test(a)) return false; const it = item(), f = F0(); if (!it) return true; if (it.lk) return true; const v = num(val, NaN); edit(() => {
      if (a !== 'tm') return objSet(it, a.slice(2), k, val); if (k === 'sz') return objSet(it, '', k, val); if (k === 'n') { if (val.trim()) it.n = val.trim(); else delete it.n; return } if (!Number.isFinite(v)) return; if ('whd'.includes(k)) return objSet(it, '', k, v); const o = boxO(it), z = isA(f) ? Bcache(f).off : [0, 0, 0];
      if (k === 'x') it.x = r1(it.x + v - (o.a[0] - z[0])); if (k === 'y') it.y = r1(it.y + v - (o.a[2] - z[2])); if (k === 'e') it.e = r1(clamp(v, 0, 5000) + dz(f)); if (k === 'r') it.r = ((v % 360) + 360) % 360;
    }); return true;
  }
  function click(d) {
    if (d.oc && item()) { const [k, v] = cut2(d.oc); edit(() => objSet(item(), 'c', k, v)); return true } if (!d.tm) return false; const f = F0(), it = item(); switch (d.tm) {
      case 'add': add(); break; case 'man': add('gens'); break; case 'end': pick(null); break; case 'pick': if (f.obh) edit(() => delete f.obh); if (mv !== '3d') mv = '3d'; pick(d.i); drawM(); break; case 'hide': sel = null; edit(() => { if (f.obh) delete f.obh; else f.obh = 1 }); break; case 'axm': case 'axe': axOn = d.tm === 'axm'; drawM(); red(); break;
      case 'del': if (!it) break; sel = null; edit(() => { f.ob = f.ob.filter(q => q !== it); if (!f.ob.length) delete f.ob }); toast(`« ${itSize(it, P)[3]} » retiré. Vous pouvez annuler.`); break; case 'dup': { const c = clone(it), o = boxO(it); c.id = uid(); delete c.lk; c.x = r1(c.x + o.b[0] - o.a[0] + 20); sel = c.id; edit(() => f.ob.push(c)); break }
      case 'rot': edit(() => it.r = ((it.r || 0) + 90) % 360); break; case 'drop': edit(() => drop(f, it)); break; case 'lk': case 'ls': edit(() => { if (it[d.tm]) delete it[d.tm]; else it[d.tm] = 1 }); break; case 'mir': edit(() => { if (it.mi) delete it.mi; else it.mi = 1 });
    } return true;
  }
  const B_ = (k, i, n, c = '', on) => `<button class="b ${c}${on ? ' on' : ''}" data-tm="${k}"${on === undefined ? '' : ` aria-pressed="${!!on}"`}>${i ? ic(i) : ''}${n}</button>`;
  const bar = () => { const it = item(); return B_('end', '', 'Terminer', 'pri') + (it.lk ? '' : (canSize(it, P) ? axSeg('tm') : '') + B_('ls', 'vtaille', it.ls ? 'Taille bloquée' : 'Bloquer la taille', '', !!it.ls) + B_('rot', 'rot', 'Tourner') + B_('drop', 'bas', 'Poser dessous') + B_('dup', 'copie', 'Dupliquer') + B_('del', 'suppr', 'Supprimer', 'dan')) + B_('lk', 'verrou', it.lk ? 'Débloquer' : 'Bloquer', '', !!it.lk) };
  function form(f) {
    const it = item(), z = itSize(it, P), o = boxO(it), c = isA(f) ? Bcache(f).off : [0, 0, 0], G = [[0, -1, 'à gauche'], [0, 1, 'à droite'], [1, 1, 'au-dessus'], [2, -1, 'derrière']].map(([i, s, n]) => { const g = gap(f, it, i, s); return g && `${fr(g.d)} mm ${n}` }).filter(Boolean), T = hits(f, it);
    objPic(it, z, '#tpic'); return `<h2>${esc(z[3])}</h2><p class="hint">Repère pour la conception. Il ne compte ni dans le débit, ni dans les achats, ni dans la notice.</p><img id="tpic" class="opic" alt="" hidden>${T.length ? `<div class="warn"><p>Traverse ${[...new Set(T.map(q => `« ${esc(q.n)} »`))].slice(0, 3).join(', ')}.</p></div>` : ''}${G.length ? `<p class="hint">Place libre : ${G.join(', ')}.</p>` : ''}<fieldset class="lkf"${it.lk ? ' disabled' : ''}>${objForm(it, z, 'tm')}<div class="g2" style="margin-top:8px">${F('tm.x', 'Depuis la gauche', r1(o.a[0] - c[0]))}${F('tm.e', 'Hauteur au sol', r1((it.e || 0) - dz(f)))}${F('tm.y', 'Depuis l’arrière', r1(o.a[2] - c[2]))}${F('tm.r', 'Rotation (°)', Math.round(it.r || 0))}</div>${F('tm.n', 'Nom', z[3], { t: 1 })}</fieldset><div class="row">${B_('mir', '', 'Retourner gauche ↔ droite')}${B_('end', '', 'Revenir au meuble')}</div>`;
  }
  const panel = f => { const L = list(f); return D('tem', `Objets et personnes${L.length ? ` (${L.length})` : ''}`, `<p class="hint">Placez un micro-ondes, de la vaisselle ou une personne pour juger les dimensions. Ces repères ne comptent ni dans le débit, ni dans les achats, ni dans la notice.</p><div class="row">${B_('add', 'plus', 'Ajouter un objet')}${B_('man', 'humain', 'Ajouter une personne')}${L.length ? B_('hide', 'oeil', f.obh ? 'Montrer' : 'Cacher') : ''}</div>${L.length ? `<div class="plist">${L.map(q => { const z = itSize(q, P); return `<button data-tm="pick" data-i="${esc(q.id)}"><i style="background:${finOf(oCol(q, OBJ[q.o]?.col[0]?.[0]) || 'grisc').c}"></i><b>${q.lk ? ic('verrou') : ''}${esc(z[3])}</b><span>${[z[0], z[2], z[1]].map(v => fr(v)).join(' × ')}</span></button>` }).join('')}</div>` : ''}`) };
  // silhouette dans les vues à plat
  function draw2(d, f, B, v) {
    if (f.obh || !list(f).length || v === 'plat' || cutOn) return d; const o = isA(f) ? B.off : [0, 0, 0], D0 = f.D + (f.wt ? +f.ov || 0 : 0), to = v === 'cote' ? p => [D0 - p[2] + o[2], -(p[1] - o[1])] : v === 'haut' ? p => [p[0] - o[0], p[2] - o[2]] : p => [p[0] - o[0], -(p[1] - o[1])], k = v === 'cote' ? 0 : v === 'haut' ? 1 : 2;
    for (const it of list(f)) { const s = itSize(it, P), L = prims(it, s[0], s[1], s[2]), Q = L.map(p => fitP(L, pPts(p)).map(a => { const q = rotP(a[0], a[2], it.r || 0, [it.x, it.y]); return [q[0], a[1] + (it.e || 0), q[1]] })).map(P_ => ({ z: Math.max(...P_.map(a => a[k])), h: hull(P_.map(to)) })).filter(q => q.h.length > 2).sort((a, b) => a.z - b.z); for (const q of Q) d.poly(q.h, { f: '#8aa3ba', fo: .22, w: .13, c: '#5c7186' }) } return d;
  }
  return { H, item, live, pick, add, field, click, bar, form, panel, draw2, list, boxO, _hits: hits, get sel() { return !!item() }, set sel(v) { sel = v }, get id() { return item()?.id } };
})();
