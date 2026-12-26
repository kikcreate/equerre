// Lecture des fichiers d'Équerre : projet, sauvegarde de plusieurs projets, ou liste de débit CSV
// matières posées sur un seul élément, dans le meuble ou dans ses cases
const matPo = f => { const o = [], go = n => { if (!n) return; for (const u of Object.values(n.po || {})) o.push(u?.m); (n.k || []).forEach(go) }; go({ po: f.po }); go(f.tree); return o };
function lireProjet(q) {                                                         // projet Équerre -> pièces et quincaillerie par meuble
  if (!q || !Array.isArray(q.furn)) throw new Error('format');
  P = q; try {
    // Ep.use : meuble à phases (etapes.js), la phase choisie dans Équerre, sinon le meuble terminé
    // dj : meuble déjà existant ; Ph.old : seulement dans le calque « Avant ». Ni débités ni achetés (même liste que usedFurn dans Équerre, donc mêmes repères)
    const L = q.furn.filter(f => !f.dj && !(q.room?.it && Ph.old(q, f))).map(f => Ep.use(f)).map((f, i) => { for (const m of [f.mat, f.fm, f.wm, ...(f.parts || []).map(p => p.m), ...(f.extra || []).map(p => p.m), ...matPo(f)]) if (m && !MATS[m]) MATS[m] = { n: String(m), c: '#c8c2b6', g: 0 }; return { f, B: Bcache(f), q: Math.max(1, f.q || 1), name: f.name || 'Meuble ' + (i + 1) } });
    cutList(L);                                                                  // pose les mêmes repères que dans les plans d'Équerre
    const p = [], h = []; L.forEach(({ f: meuble, B, name }, f) => {
      const M = new Map(); for (const x of B.parts) { if (x.deco || x.old) continue; const e = M.get(x.rep); e ? e.q++ : M.set(x.rep, { r: String(x.rep), f, n: x.n, L: x.L, l: x.l, e: x.e, m: x.m, q: 1, ch: x.ch || '', ...(solid(x) || x.m === 'alu' || x.m === 'verre' ? { s: 1 } : {}), ...(x.biais ? { b: 1 } : {}), ...(x.dc ? { dc: x.dc } : {}) }) }
      p.push(...M.values()); for (const x of M.values()) if ((x.m === 'alu' || x.m === 'verre') && !solid(x)) h.push([`${x.n} en ${mat(x.m).n.toLowerCase()}, ${fr(x.L, 1)} × ${fr(x.l, 1)} × ${fr(x.e, 1)} mm`, x.q, 'pce', f]); hardware([{ f: meuble, B, q: 1, name }]).forEach(([n, k, u]) => h.push([n, k, u, f]));
    });
    const { pl, pw, prix } = q.opt || {}; return { k: 'prj', n: q.name || 'Projet', client: q.client || '', sid: q.id || '', src: 'equerre', mo: MOTEUR, meubles: L.map(x => ({ n: x.name, q: x.q })), p, h, opt: { pl: pl || 2800, pw: pw || 2070 }, prix: prix || {}, ...(q.ch ? { ch: q.ch } : {}) };
  } finally { P = null }
}
function lireCSV(txt, nom) {
  const L = txt.replace(/^\ufeff/, '').split(/\r?\n/).map(l => { const o = []; let c = '', g = false; for (let i = 0; i < l.length; i++) { const k = l[i]; if (g) { if (k === '"') { if (l[i + 1] === '"') { c += '"'; i++ } else g = false } else c += k } else if (k === '"') g = true; else if (k === ';') { o.push(c); c = '' } else c += k } o.push(c); return o });
  if (!/^Rep/.test(L[0][0]) || L[0].length < 9) throw new Error('format'); const parN = Object.fromEntries(Object.entries(MATS).map(([k, m]) => [normal(m.n), k])), meubles = [], p = [], h = []; let hw = false;
  for (const r of L.slice(1)) {
    if (r[0] === 'Quincaillerie') { hw = true; continue } if (r.length < 4 || !r[0]) continue;
    if (hw) { h.push([r[0], num(r[3], 0), r[4] || 'pce']); continue }
    let f = meubles.findIndex(m => m.n === r[1]); if (f < 0) f = meubles.push({ n: r[1], q: 1 }) - 1; const [q, a, b, e] = r.slice(3, 7).map(v => num(v, 0)); p.push({ r: r[0], f, n: r[2], L: a, l: b, e, m: parN[normal(r[7])] || /^laqué (#[0-9a-f]{6})$/i.exec(r[7])?.[1] || r[7], q, ch: r[8] || '', ...(e > 40 || r[2] === 'Pied' ? { s: 1 } : {}), ...(r[9] === 'oui' ? { b: 1 } : {}), ...(r[10] ? { dc: r[10].split(' ; ') } : {}) });
  }
  if (!p.length) throw new Error('vide'); return { k: 'prj', n: nom.replace(/(-debit)?( ?\(\d+\))?\.csv$/i, '').replace(/-/g, ' ') || 'Projet', client: '', sid: '', src: 'csv', mo: MOTEUR, meubles, p, h, opt: {}, prix: {} };
}
// renvoie { projets:[…] } ou { sauvegarde:[documents] }
function lireFichier(nom, txt) {
  if (/^\s*[\[{]/.test(txt)) {
    const o = JSON.parse(txt); if (o.stockAchats) { const d = o.docs.filter(v => v && typeof v.id === 'string' && /^[\w-]{1,60}$/.test(v.id) && ['pan', 'chu', 'qui', 'prj', 'man', 'mat', 'set', 'coc', 'jrn'].includes(v.k)); return { sauvegarde: d } }
    const L = (o.projets || (o.projet ? [o.projet] : o.furn ? [o] : [])).filter(p => p.id !== 'biblio-perso'); if (!L.length) throw new Error('format'); const projets = []; for (const p of L) { const r = lireProjet(p); if (r.p.length || L.length === 1) projets.push(r) } return { projets };
  }
  return { projets: [lireCSV(txt, nom)] };
}
