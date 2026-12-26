// Mon catalogue : meubles et objets de l’utilisateur, rangés dans ses dossiers, communs à tous ses projets.
// Gardé dans le projet « biblio-perso » (joints.js) : furn = meubles, objs = objets, comme avant. Ajouts, tous facultatifs :
//   dos = [{ id, n }] dossiers ; rng = { id : { d : dossier, t : date } } pour un meuble, un objet ou un dossier ; sup = { id : date } retirés.
// Un meuble de projet venu du catalogue garde f.lb = identifiant du modèle, pour pouvoir le mettre à jour.
IC.dossierp = 'M3 6h6l2 2h10v11H3z'; IC.ranger = 'M3 6h6l2 2h10v11H3zM12 10v6M9 13h6';
const Cat = (() => {
  const DER = 'eq-catd', own = (o, k) => o && Object.hasOwn(o, k) ? o[k] : null, T = (L, id) => own(L.rng, id)?.t || 0, dos = L => (L.dos || []).filter(d => d && typeof d.id === 'string'), par = (a, b) => String(a).localeCompare(String(b), 'fr', { numeric: true });
  const nom = x => x.name || x.n || 'Sans nom', dOf = (L, id) => { const d = own(L.rng, id)?.d; return d && dos(L).some(q => q.id === d) ? d : '' }, tri = L => [...dos(L)].sort((a, b) => par(a.n, b.n)), tout = L => [...(L.furn || []), ...(L.objs || [])];
  const der = v => { try { if (v === undefined) return localStorage.getItem(DER) || ''; localStorage.setItem(DER, v) } catch { } return '' };

  // une modification à la fois, toujours à partir de ce qui est enregistré
  let file = Promise.resolve();
  const change = fn => file = file.catch(() => { }).then(async () => { const L = await libLoad(); fn(L, Date.now()); L.updated = Date.now(); await Store.save(L); Store.push(LIBID); return L });
  const rate = e => { console.error(e); toast('Enregistrement impossible. Vérifiez la place libre sur l’appareil.', 5000) };
  const pose = (L, id, d, t) => (L.rng ||= {})[id] = { d: d || '', t };
  // deux appareils : chaque meuble garde sa version la plus récente, et ce qui a été retiré après ne revient pas
  function unir(a, b) {
    const sup = {}, rng = {}; for (const L of [a, b]) for (const k in L.sup || {}) sup[k] = Math.max(sup[k] || 0, +L.sup[k] || 0);
    const lot = k => { const M = new Map(); for (const L of [a, b]) for (const x of L[k] || []) { const o = M.get(x.id); if (!o || T(L, x.id) > T(o.L, x.id)) M.set(x.id, { L, x }) } return [...M.values()].filter(({ L, x }) => !(sup[x.id] >= T(L, x.id))).map(({ L, x }) => { const r = own(L.rng, x.id); if (r) rng[x.id] = r; return x }) };
    return { ...a, furn: lot('furn'), objs: lot('objs'), dos: lot('dos'), rng, sup };
  }
  const sig = L => JSON.stringify([[...tout(L), ...dos(L)].map(x => x.id + ' ' + T(L, x.id) + ' ' + (dOf(L, x.id) || '')).sort(), Object.keys(L.sup || {}).sort()]);
  const pareil = (a, b) => sig(a) === sig(b);

  // ---------- ranger ----------
  const choix = (L, d) => `${Sx('ctd', 'Dossier', d, [['', 'Sans dossier'], ...tri(L).map(q => [q.id, q.n]), ['+', 'Nouveau dossier…']])}<label class="f" id="ctnl" hidden>Nom du nouveau dossier<input id="ctn" autocomplete="off" placeholder="Meubles bas, Salle de bains…"></label>`;
  const suit = d => { const s = $('#ctd', d), m = () => { $('#ctnl', d).hidden = s.value !== '+'; $('#ctn', d).required = s.value === '+'; if (s.value === '+') $('#ctn', d).focus() }; s.addEventListener('change', m) };
  // dossier choisi dans la fenêtre, créé au besoin ; un nom déjà pris reprend le dossier existant
  const lu = d => ({ v: $('#ctd', d).value, n: $('#ctn', d).value.trim().slice(0, 80) }), manque = (q, d) => { if (q.v !== '+' || q.n) return false; $('#ctn', d).value = ''; $('form', d).reportValidity(); return true };
  function cree(L, n, t) { const o = dos(L).find(q => plain(q.n) === plain(n)); if (o) return o.id; const id = uid(); (L.dos ||= []).push({ id, n }); pose(L, id, '', t); return id }
  const ou = (L, q, t) => q.v === '+' ? cree(L, q.n, t) : dos(L).some(x => x.id === q.v) ? q.v : '';
  async function fenetre({ k, x, n, src, dossier, fini }) {                          // k : furn ou objs ; src : modèle d'origine encore au catalogue
    const L = await libLoad(), d0 = dossier ?? (src ? dOf(L, src.id) : der());
    dialog('Ranger dans mon catalogue', `<form class="catf">${src ? `<p>Ce meuble vient de votre modèle « ${esc(nom(src))} ». Vous pouvez remplacer ce modèle, ou garder les deux.</p>` : ''}<label class="f">Nom<input id="ctm" value="${esc(n)}" autocomplete="off"></label>${choix(L, d0)}<p class="hint">Il sera proposé dans tous vos projets : « Catalogue », puis « Mon catalogue ».</p><footer>${src ? '<button type="button" class="b" data-k="new">Ajouter à côté</button><button class="b pri">Remplacer le modèle</button>' : '<button class="b pri">Ranger</button>'}</footer></form>`, d => {
      suit(d); const va = async maj => {
        const q = lu(d), name = $('#ctm', d).value.trim().slice(0, 200) || n; if (manque(q, d)) return; d.close(); let id = maj ? src.id : uid(), dd = '';
        try { const N = await change((L, t) => { const A = L[k] ||= [], c = { ...clone(x), id, [k === 'furn' ? 'name' : 'n']: name }, i = A.findIndex(o => o.id === id); if (i >= 0) A[i] = c; else A.push(c); pose(L, id, dd = ou(L, q, t), t) }); der(dd); fini?.(id); toast(`« ${name} » est rangé dans ${dd ? '« ' + dos(N).find(o => o.id === dd).n + ' »' : 'votre catalogue'}.`, 6000, ['Voir', () => voir(dd)]) } catch (e) { rate(e) }
      }; $('form', d).onsubmit = e => { e.preventDefault(); va(!!src) }; const b = $('[data-k=new]', d); if (b) b.onclick = () => va(false);
    });
  }
  async function meuble(f, dossier) {
    const c = clone(f); delete c.vs; delete c.vn; delete c.lb; c.q = 1; const L = await libLoad();
    return fenetre({ k: 'furn', x: c, n: f.name, dossier, src: f.lb && L.furn.find(q => q.id === f.lb), fini: id => { const p = P?.furn.find(q => q.id === f.id); if (p) { p.lb = id; if (!sharedView) touch() } } });
  }
  function objet(it) { const s = itSize(it, P); return fenetre({ k: 'objs', n: s[3], x: { o: it.o, w: s[0], d: s[1], h: s[2], ...(it.c ? { c: clone(it.c) } : {}), ...(it.v ? { v: clone(it.v) } : {}), ...(it.mi ? { mi: 1 } : {}) } }) }
  const voir = d => { tplAct = null; tplDialog({ start: 'p', dos0: d || '' }) };

  // ---------- onglet « Mon catalogue » de la fenêtre catalogue (direct.js) ----------
  const quoi = (L, { furn, objs }) => [...(furn ? L.furn || [] : []).map(x => ['f', x]), ...(objs ? L.objs || [] : []).map(x => ['o', x])].sort((a, b) => par(nom(a[1]), nom(b[1])));
  const cle = (L, [k, x]) => 'l' + x.id + '.' + T(L, x.id);
  const carte = (L, [k, x], mk) => { const c = cle(L, [k, x]); mk[c] = () => k === 'f' ? { B: build(clone(x)) } : { it: x, w: x.w, d: x.d, h: x.h }; return `<div class="card"><button data-l${k === 'f' ? 'b' : 'o'}="${esc(x.id)}"><span class="ph" data-th="${esc(c)}"></span><b>${esc(nom(x))}</b><small>${[x.W || x.w, x.H || x.h, x.D || x.d].map(v => fr(v)).join(' × ')}</small></button><button class="ib" data-lm="${esc(x.id)}" aria-label="Ranger, renommer ou retirer ${esc(nom(x))}">${ic('points')}</button></div>` };
  const cartes = (L, A, mk) => `<div class="cards">${A.map(q => carte(L, q, mk)).join('')}</div>`;
  const cherche = (L, w, ok, vu) => w.length ? quoi(L, vu).filter(([, x]) => ok(nom(x) + ' ' + (dos(L).find(d => d.id === dOf(L, x.id))?.n || '') + ' ' + (x.o ? OBJ[x.o]?.[0] || '' : ''))) : [];
  const puces = (L, d) => [['', 'Tout'], ...tri(L).map(q => [q.id, q.n])].map(([k, n]) => `<button data-cd="${esc(k)}" class="${k === d ? 'on' : ''}" aria-pressed="${k === d}">${k ? ic('dossierp') : ''}${esc(n)}</button>`).join('') + `<button data-cdn>${ic('plus')}Nouveau dossier</button>`;
  function corps(L, d, vu, mk) {
    const A = quoi(L, vu), D = dos(L).find(q => q.id === d), f = vu.furn && !vu.sans && mode === 'meubles' && F0(), barre = (f ? `<button class="b pri" data-cr>${ic('ranger')}Ranger « ${esc(f.name)} » ici</button>` : '') + (D ? '<button class="b" data-cren>Renommer le dossier</button><button class="b" data-csup>Supprimer le dossier</button>' : ''), h = barre ? `<div class="row">${barre}</div>` : '';
    if (D) { const S = A.filter(([, x]) => dOf(L, x.id) === d); return h + (S.length ? cartes(L, S, mk) : `<p>Ce dossier est vide.</p>`) }
    if (!A.length && !dos(L).length) return h + `<p>Rangez ici les ${vu.furn ? 'meubles' : 'objets'} que vous voulez réutiliser d’un projet à l’autre.</p>${f ? '' : `<p class="hint">${vu.furn ? 'Dans « Meubles », touchez « Ranger », à côté de « Catalogue ».' : 'Dans « Plan », choisissez un objet, puis touchez « Ranger dans mon catalogue ».'}</p>`}`;
    const R = tri(L).map(q => [q, A.filter(([, x]) => dOf(L, x.id) === q.id)]), S = A.filter(([, x]) => !dOf(L, x.id)); return h + R.map(([q, S]) => `<h2 class="sh">${esc(q.n)}</h2>${S.length ? cartes(L, S, mk) : '<p class="hint">Dossier vide.</p>'}`).join('') + (S.length ? (R.length ? '<h2 class="sh">Sans dossier</h2>' : '') + cartes(L, S, mk) : '');
  }
  // un appui dans l'onglet ; retour(dossier) rouvre la fenêtre catalogue au même endroit
  function clic(s, L, d, retour) {
    if (s.cr !== undefined) { meuble(F0(), d || undefined); return true }
    if (s.cdn !== undefined) { ask('Nouveau dossier', 'Nom du dossier', '', async n => { n = n.trim().slice(0, 80); if (!n) return retour(d); let id = ''; try { await change((L, t) => { id = cree(L, n, t) }); der(id) } catch (e) { rate(e) } retour(id) }); return true }
    if (s.cren !== undefined) { const D = dos(L).find(q => q.id === d); ask('Renommer le dossier', 'Nom du dossier', D.n, async n => { n = n.trim().slice(0, 80); if (n) try { await change((L, t) => { L.dos = dos(L).map(q => q.id === d ? { ...q, n } : q); pose(L, d, '', t) }) } catch (e) { rate(e) } retour(d) }); return true }
    if (s.csup !== undefined) { const D = dos(L).find(q => q.id === d), n = tout(L).filter(x => dOf(L, x.id) === d).length; confirmBox('Supprimer ce dossier ?', `« ${D.n} » sera supprimé.${n ? ` ${n > 1 ? `Les ${n} éléments qu’il contient restent` : 'L’élément qu’il contient reste'} dans votre catalogue, sans dossier.` : ''}`, 'Supprimer', async () => { try { await change((L, t) => { L.dos = dos(L).filter(q => q.id !== d); (L.sup ||= {})[d] = t; for (const x of tout(L)) if (own(L.rng, x.id)?.d === d) pose(L, x.id, '', t); if (L.rng) delete L.rng[d] }); if (der() === d) der('') } catch (e) { rate(e) } retour('') }); return true }
    if (s.lm) { fiche(L, s.lm, () => retour(d)); return true } return false;
  }
  function fiche(L, id, retour) {
    const x = tout(L).find(q => q.id === id), k = x.o ? 'n' : 'name';
    dialog(nom(x), `<form class="catf"><label class="f">Nom<input id="ctm" value="${esc(nom(x))}" autocomplete="off"></label>${choix(L, dOf(L, id))}<footer><button type="button" class="b dan" data-k="del">${ic('suppr')}Retirer du catalogue</button><button class="b pri">Enregistrer</button></footer></form>`, d => {
      suit(d); $('form', d).onsubmit = async e => { e.preventDefault(); const q = lu(d), n = $('#ctm', d).value.trim().slice(0, 200); if (manque(q, d)) return; d.close(); try { await change((L, t) => { const o = tout(L).find(o => o.id === id); if (!o) return; if (n) o[k] = n; pose(L, id, ou(L, q, t), t) }) } catch (e) { rate(e) } retour() };
      $('[data-k=del]', d).onclick = async () => { d.close(); const K = x.o ? 'objs' : 'furn', v = clone(x), dd = dOf(L, id); try { await change((L, t) => { L[K] = (L[K] || []).filter(o => o.id !== id); if (L.rng) delete L.rng[id]; (L.sup ||= {})[id] = t }); retour(); defaire(K, v, dd, retour) } catch (e) { rate(e) } };
    });
  }
  // une fenêtre ouverte couvre les messages : l'annulation est proposée dans la fenêtre
  function defaire(K, v, dd, retour) { setTimeout(() => { const c = $('#dlg[open] #clist'); if (!c) return; const b = document.createElement('div'); b.className = 'warn ok catu'; b.innerHTML = `<p>« ${esc(nom(v))} » est retiré du catalogue. Vos projets ne changent pas.</p><button class="b">Annuler</button>`; b.lastChild.onclick = async e => { e.stopPropagation(); try { await change((L, t) => { (L[K] ||= []).push(v); pose(L, v.id, dd, t) }) } catch (e) { rate(e) } retour() }; c.before(b) }, 60) }

  // ---------- récupération depuis une sauvegarde (sauve.js) ----------
  const absents = (B, L) => { const h = new Set(tout(L).map(x => x.id)); return tout(B).filter(x => x && typeof x.id === 'string' && !h.has(x.id)) };
  // ce qui manque revient, même retiré exprès depuis ; ce qui est là ne change pas
  const reprendre = B => change((L, t) => { for (const K of ['furn', 'objs']) for (const x of B[K] || []) if (absents(B, L).includes(x)) { const d = dOf(B, x.id), D = d && dos(B).find(q => q.id === d); if (D && !dos(L).some(q => q.id === d)) { const o = dos(L).find(q => plain(q.n) === plain(D.n)); if (o) { (L[K] ||= []).push(x); pose(L, x.id, o.id, t); continue } (L.dos ||= []).push({ id: D.id, n: String(D.n) }); pose(L, D.id, '', t) } (L[K] ||= []).push(x); pose(L, x.id, d, t) } });
  return { unir, pareil, meuble, objet, voir, quoi, cartes, cherche, puces, corps, clic, tout, absents, reprendre };
})();
const libSave = f => Cat.meuble(f), libObj = it => Cat.objet(it);
