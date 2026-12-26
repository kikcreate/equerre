// Calculs : matières, plan de découpe (chutes d'abord), besoins des projets, liste de courses
const REG0 = { ks: 4, af: 10, mc: 120, ml: 300, pl: 2800, pw: 2070, ch: 10 };
const reglages = () => ({ ...REG0, ...(Db.get('reglages') || {}) });
const mat = m => MATS[m] || (Db.get(m)?.k === 'mat' ? Db.get(m) : { n: String(m), c: '#c8c2b6', g: 0 });
const memeMat = (a, b) => a === b || normal(mat(a).n) === normal(mat(b).n);          // matière d'Équerre et matière saisie sous le même nom
const memeEp = (a, b) => Math.abs(a - b) < .3;
const normal = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
const trouveQui = (n, L = Db.tout('qui')) => { const k = normal(n); return L.find(q => normal(q.n) === k) || L.find(q => (q.al || []).some(a => normal(a) === k)) };

// Découpe guillotine d'un groupe (même matière, même épaisseur).
// dispo : supports du stock [{ t:'chu'|'pan', L, l, q, … }], achat : formats à acheter ; x = sens du fil
function decouper(pieces, dispo, achat, o, fil) {
  const aire = b => b.L * b.l, bord = b => b.t === 'chu' ? 0 : o.af, util = b => [b.L - 2 * bord(b), b.l - 2 * bord(b)];
  const sens = p => fil ? [[p.L, p.l]] : [[p.L, p.l], [p.l, p.L]];
  const ordre = [...dispo].sort((a, b) => (a.t === 'pan') - (b.t === 'pan') || aire(a) - aire(b)), formats = [...achat].sort((a, b) => (a.prix > 0 && b.prix > 0 ? a.prix - b.prix : 0) || aire(a) - aire(b));
  let mieux = null;
  for (const tri of [(a, b) => b.l * b.L - a.l * a.L, (a, b) => b.L - a.L || b.l - a.l, (a, b) => b.l - a.l || b.L - a.L]) for (const regle of [0, 1, 2]) {
    const reste = new Map(ordre.map(b => [b, b.q])), bins = [], gros = [];
    for (const p of [...pieces].sort(tri)) {
      let best = null; const essai = s => s.libre.forEach((r, i) => sens(p).forEach(([a, b]) => { if (a <= r.w + .01 && b <= r.h + .01) { const sc = Math.min(r.w - a, r.h - b); if (!best || sc < best.sc) best = { s, i, a, b, sc } } }));
      bins.forEach(essai);
      if (!best) {
        const va = b => { const [W, H] = util(b); return sens(p).some(([a, c]) => a <= W + .01 && c <= H + .01) }, src = ordre.find(b => reste.get(b) > 0 && va(b)) || formats.find(va); if (!src) { gros.push(p); continue }
        if (reste.has(src)) reste.set(src, reste.get(src) - 1); const [W, H] = util(src), s = { src, t: reste.has(src) ? src.t : 'buy', L: src.L, l: src.l, it: [], libre: [{ x: bord(src), y: bord(src), w: W, h: H }] }; bins.push(s); essai(s);
      }
      const { s, i, a, b } = best, r = s.libre.splice(i, 1)[0], K = o.ks; s.it.push({ r: p.r, n: p.n, f: p.f, x: r.x, y: r.y, w: a, h: b });
      const rw = r.w - a - K, rh = r.h - b - K; if (regle === 1 || (!regle && rw * r.h > rh * r.w)) { rw > 20 && s.libre.push({ x: r.x + a + K, y: r.y, w: rw, h: r.h }); rh > 20 && s.libre.push({ x: r.x, y: r.y + b + K, w: a, h: rh }) } else { rh > 20 && s.libre.push({ x: r.x, y: r.y + b + K, w: r.w, h: rh }); rw > 20 && s.libre.push({ x: r.x + a + K, y: r.y, w: rw, h: b }) }
    }
    const som = t => bins.filter(b => b.t === t).reduce((a, b) => a + aire(b), 0), garde = bins.reduce((a, b) => a + Math.max(0, ...b.libre.map(r => r.w * r.h)), 0), note = [gros.length, som('buy'), som('pan'), som('chu'), -garde];
    if (!mieux || compare(note, mieux.note) < 0) mieux = { bins, gros, note };
  }
  mieux.bins.forEach(b => b.garde = b.libre.filter(r => Math.min(r.w, r.h) >= o.mc && Math.max(r.w, r.h) >= o.ml).map(r => ({ ...r, w: Math.floor(r.w), h: Math.floor(r.h) })));
  return mieux;
}
const compare = (a, b) => { for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1e-6) return a[i] - b[i]; return 0 };

// pièces et quincaillerie d'un projet, quantités de meubles comprises
const qMeuble = (p, f) => p.meubles[f]?.q ?? 1;
const pieces = p => p.p.filter(x => !x.s).flatMap(x => Array(x.q * qMeuble(p, x.f)).fill(x));
function metresChant(p) {                                                        // chants par matière et largeur, marge comprise
  if (p.sansChant) return []; const M = {}, k = 1 + reglages().ch / 100;
  for (const x of p.p) { if (x.s || !x.ch || /^mdf/.test(x.m) || x.m === 'pin') continue; const a = /4 c/.test(x.ch) ? [2, 2] : [+(x.ch.match(/(\d) ?L/)?.[1] || 0), +(x.ch.match(/(\d) ?l/)?.[1] || 0)], m = (a[0] * x.L + a[1] * x.l) / 1000 * x.q * qMeuble(p, x.f); if (m) { const n = `Chant ${mat(x.m).n}, pour ${fr(x.e, 1)} mm`; M[n] = (M[n] || 0) + m } }
  return Object.entries(M).map(([n, m]) => [n, Math.ceil(m * k), 'm']);
}
function fournitures(p) { const M = new Map(), plus = (n, q, u) => { const e = M.get(n); e ? e[1] += q : M.set(n, [n, q, u]) }; for (const [n, q, u, f] of p.h) plus(n, q * (f == null ? 1 : qMeuble(p, f)), u); metresChant(p).forEach(c => plus(...c)); return [...M.values()].map(([n, q, u]) => [n, /^(Ruban LED|Profilé LED|Câble pour LED)/.test(n) ? Math.ceil(q * 10 - 1e-6) / 10 : /^(Axe|Arbre) en acier/.test(n) ? Math.round(q * 10 + 1e-6) / 10 : Math.round(q * 100) / 100, u]) }

const stockReel = () => ({ chu: Db.tout('chu').map(c => ({ ...c, t: 'chu' })), pan: Db.tout('pan').map(p => ({ ...p, t: 'pan' })), qui: new Map(Db.tout('qui').map(q => [q.id, q.q || 0])) });
// plan d'un projet sur un stock S ; S est modifié (sorties et nouvelles chutes) pour le projet suivant
function planifier(p, S) {
  const o = reglages(), G = new Map(); for (const x of pieces(p)) { const k = x.m + '|' + x.e; G.has(k) || G.set(k, []); G.get(k).push(x) }
  const out = [], quiL = Db.tout('qui');
  for (const [k, ps] of G) {
    const m = ps[0].m, e = ps[0].e, ok = b => memeMat(b.m, m) && memeEp(b.e, e) && b.q > 0, refs = S.pan.filter(b => memeMat(b.m, m) && memeEp(b.e, e));
    const std = { t: 'pan', m, e, L: p.opt?.pl || o.pl, l: p.opt?.pw || o.pw, prix: p.prix?.[k] || 0 };
    const r = decouper(ps, [...S.chu.filter(ok), ...S.pan.filter(ok)], refs.length ? [...refs, std] : [std], o, mat(m).g);
    r.bins.forEach(b => { if (b.t !== 'buy') b.src.q--; b.garde.forEach(g => S.chu.push({ t: 'chu', id: null, m, e, L: g.w, l: g.h, q: 1, de: p.n })) });
    out.push({ m, e, k, bins: r.bins, gros: r.gros, n: ps.length });
  }
  const H = fournitures(p).map(([n, q, u]) => { const it = trouveQui(n, quiL), a = it ? S.qui.get(it.id) : 0, pris = Math.max(0, Math.min(q, a)); if (it) S.qui.set(it.id, a - pris); return { n, q, u, it, pris, manque: Math.round((q - pris) * 100) / 100 } });
  return { G: out, H };
}
const actifs = () => Db.tout('prj').filter(p => p.st === 'todo').sort((a, b) => a.rang - b.rang);

// Tous les projets à faire, dans l'ordre, puis ce qu'il faut acheter
function calculer() {
  const S = stockReel(), plans = {}, A = new Map(), quoi = (key, base, q, why) => { const e = A.get(key) || { key, ...base, besoin: 0, why: [] }; e.besoin += q; e.why.includes(why) || e.why.push(why); A.set(key, e) };
  for (const p of actifs()) {
    const pl = plans[p.id] = planifier(p, S);
    for (const g of pl.G) for (const b of g.bins) if (b.t === 'buy') quoi(`p:${g.m}|${g.e}|${b.L}|${b.l}`, { t: 'pan', it: b.src.id ? Db.get(b.src.id) : null, m: g.m, e: g.e, L: b.L, l: b.l, prix: b.src.prix || 0, four: b.src.four || '', lot: 1, u: 'panneau' }, 1, p.n);
    for (const h of pl.H) if (h.manque > 0) quoi(h.it ? 'q:' + h.it.id : 'h:' + normal(h.n), { t: 'qui', n: h.it?.n || h.n, it: h.it, prix: h.it?.prix || p.prix?.['q:' + h.n] || 0, four: h.it?.four || '', lot: h.it?.lot || 1, u: h.it?.un || h.u }, h.manque, p.n);
  }
  for (const b of S.pan) if (b.min > 0 && b.q < b.min) quoi(`p:${b.m}|${b.e}|${b.L}|${b.l}`, { t: 'pan', it: Db.get(b.id), m: b.m, e: b.e, L: b.L, l: b.l, prix: b.prix || 0, four: b.four || '', lot: 1, u: 'panneau' }, b.min - b.q, 'stock minimum');
  for (const it of Db.tout('qui')) { const r = S.qui.get(it.id); if (it.min > 0 && r < it.min) quoi('q:' + it.id, { t: 'qui', n: it.n, it, prix: it.prix || 0, four: it.four || '', lot: it.lot || 1, u: it.un }, it.min - r, 'stock minimum') }
  for (const m of Db.tout('man')) quoi('m:' + m.id, { t: 'man', n: m.n, man: m, it: null, prix: m.prix || 0, four: m.four || '', lot: 1, u: m.un || 'pce' }, m.q, 'ajouté à la main');
  const achats = [...A.values()].map(a => { const lots = Math.ceil(a.besoin / a.lot - 1e-9); return { ...a, n: a.t === 'pan' ? `${mat(a.m).n}, ${fr(a.e, 1)} mm` : a.n, lots, q: Math.round(lots * a.lot * 100) / 100, cout: a.prix * lots } });
  return { plans, achats, reste: S.qui };
}

// dessin d'un support et de ses pièces (écran et PDF) : 90 mm de large sur le papier
function dwgSupport(b, m, S = b.L / 90) {
  const d = new Dwg(S), c = mat(m).c; d.rect(0, 0, b.L, b.l, { f: '#ffffff', w: .4 });
  const t = (x, y, w, h, L, col) => { const v = h > w * 1.15, long = v ? h : w, court = v ? w : h; for (const [s, k] of L) { const z = Math.min(3.4, court / S * .5, k); if (z < 1.5) continue; if (textW(s, z * S) > long * .94) continue; d.text(x + w / 2 + (v ? z * S * .35 : 0), y + h / 2 + (v ? 0 : z * S * .35), s, z, { r: v ? -90 : 0, c: col }); return } };
  for (const i of b.it) { d.rect(i.x, i.y, i.w, i.h, { f: shade(c, lum(c) < .35 ? 2.4 / 1.5 : 1.35), w: .22 }); const dm = `${fr(i.w)} × ${fr(i.h)}`; t(i.x, i.y, i.w, i.h, [[`${i.r}  ·  ${dm}`, 3.4], [`${i.r}  ·  ${dm}`, 2.5], [String(i.r), 3.4], [String(i.r), 2]], '#111111') }
  for (const g of b.garde || []) { d.rect(g.x, g.y, g.w, g.h, { w: .25, c: '#1d4f91', dash: [1.4, 1] }); t(g.x, g.y, g.w, g.h, [[`Chute ${fr(g.w)} × ${fr(g.h)}`, 3], [`${fr(g.w)} × ${fr(g.h)}`, 2.4]], '#1d4f91') }
  return d;
}
const lum = h => { const v = parseInt(h.slice(1), 16); return ((v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11) / 255 };
const svgPlein = d => d.svg(.4).replace(/ width="[^"]*mm" height="[^"]*mm"/, '');
