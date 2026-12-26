// L'Atelier : Équerre est la page principale, Chantiers, Relevé et Stock s'ouvrent par-dessus dans un cadre plein écran.
// Le lien entre les applis est l'identifiant du chantier (fiche « ch » de Suivi), noté « ch » dans chaque projet, relevé et projet de stock.
const Atelier = window.Atelier = (() => {
  const APPS = { suivi: ['Chantiers', 'Clients, rendez-vous, devis, factures', 'M3 20h18M5 20V10l7-6 7 6v10M10 20v-6h4v6'], releve: ['Relevé', 'Cotes et photos sur place', 'M4 16L16 4l4 4L8 20zM8 12l2 2M11 9l2 2M14 6l2 2'], equerre: ['Équerre', 'Dessin, meubles et plans', 'M5 20V4l15 16zM9 16v-4l4 4z'], stock: ['Stock et achats', 'Panneaux, chutes, liste de courses', 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9'] };
  const cadres = {}, ici = () => boite.dataset.a || 'equerre', svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  document.head.insertAdjacentHTML('beforeend', `<style>#atl iframe{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:40;visibility:hidden;pointer-events:none;background:#e4e7e8}#toast{z-index:60}#atl iframe.on{visibility:visible;pointer-events:auto}.atlm{display:grid;gap:8px}.atlm button{display:flex;align-items:center;gap:14px;text-align:left;min-height:64px;padding:8px 14px;border:1px solid #cfd5d8;border-radius:10px;background:#fff;color:#17212b;font:inherit;cursor:pointer}.atlm button[aria-current=true]{border-color:#1d4f91;box-shadow:inset 0 0 0 1px #1d4f91}.atlm svg{width:30px;height:30px;flex:none;fill:none;stroke:#1d4f91;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.atlm b{display:block;font-size:18px}.atlm small{display:block;color:#566069;font-size:14px}.atlw{display:grid;place-items:center;position:fixed;inset:0;z-index:39;background:#e4e7e8;color:#17212b;font:600 17px Barlow,sans-serif}.atlw[hidden]{display:none}</style>`);
  const boite = document.createElement('div'); boite.id = 'atl'; boite.innerHTML = '<div class="atlw" role="status" hidden>Ouverture…</div>'; document.body.append(boite); const attente = boite.firstChild;

  // ---------- cadres ----------
  function cadre(a) {                                                              // charge une appli une seule fois, visible ou non
    if (a === 'equerre') return Promise.resolve(window);
    return cadres[a] ||= new Promise((ok, ko) => {
      const f = document.createElement('iframe'); f.title = APPS[a][0]; f.dataset.a = a; f.src = a + '/index.html'; const t = setTimeout(() => rate(new Error('délai')), 30000), rate = e => { clearTimeout(t); f.remove(); delete cadres[a]; ko(e) };
      f.onload = async () => { try { const w = f.contentWindow; if (!w.Atl) throw new Error('absente'); await w.Atl.pret; clearTimeout(t); w.Atl.cadre = f; ok(w) } catch (e) { rate(e) } }; boite.append(f);
    });
  }
  async function ouvrir(a, cible) {
    const d = $('#dlg'); if (d.open) d.close();
    if (a === 'equerre') { boite.dataset.a = ''; attente.hidden = true; $$('iframe', boite).forEach(f => f.classList.remove('on')); if (cible) await Atl.aller(cible); return true }
    if (saveT) saveNow(); attente.hidden = false;
    try { const w = await cadre(a); $$('iframe', boite).forEach(f => f.classList.toggle('on', f === w.Atl.cadre)); boite.dataset.a = a; attente.hidden = true; w.focus(); await w.Atl.aller(cible || null); return true }
    catch (e) { console.error(e); attente.hidden = true; toast(`${APPS[a][0]} n’a pas pu s’ouvrir. Réessayez dans un instant.`, 6000); return false }
  }
  function menu() {
    dialog('Mes applis', `<div class="atlm">${Object.entries(APPS).map(([k, [n, s, i]]) => `<button data-k="${k}" aria-current="${k === ici()}">${svg(i)}<span><b>${n}</b><small>${s}</small></span></button>`).join('')}<button data-k="sync">${svg('M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5')}<span><b>Tous mes appareils</b><small>${etatSync()}</small></span></button></div>`, d => d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close(); k === 'sync' ? appareils() : ouvrir(k) }));
  }
  const appel = async (a, f, ...x) => (await cadre(a)).Atl[f](...x);

  // ---------- Équerre vu par les autres applis ----------
  const U = p => typeof p.updated === 'number' ? p.updated : +new Date(p.updated) || 0, fiche = p => ({ id: p.id, n: p.name, im: p.thumb || '', t: U(p) });
  const avec = (p, f) => { const o = P; P = p; try { return f() } finally { P = o } };         // calcule sur un autre projet sans changer celui à l'écran
  const Atl = window.Atl = {
    pret: Promise.resolve(),
    async aller(c) { if (c.id && P?.id !== c.id) { const p = await Store.load(c.id).catch(() => null); if (!p) return toast('Ce dessin est introuvable.'); await openP(p) } if (c.mode) setMode(c.mode) },
    async pour(ch) { return (await Store.list()).filter(p => p.ch === ch && p.id !== LIBID).map(fiche) },
    async tous() { return JSON.stringify((await Store.list()).filter(p => p.id !== LIBID).map(p => ({ id: p.id, n: p.name, t: U(p) }))) },
    async libres() { return (await Store.list()).filter(p => !p.ch && p.id !== LIBID).map(fiche) },
    async lier(id, ch) {
      const pose = p => { if (ch) p.ch = ch; else delete p.ch }; if (P?.id === id) { pose(P); touch(); return saveNow() }
      const p = await Store.load(id); if (!p) throw new Error('absent'); pose(p); p.updated = Date.now(); await Store.save(p); Store.push(id);
    },
    async nouveau({ ch, n, client }) { const p = newP(n || 'Nouveau projet'); p.client = client || ''; if (ch) p.ch = ch; await openP(p); touch(); await saveNow(); return p.id },
    async projet(id) { if (saveT) await saveNow(); const p = await Store.load(id); return p && JSON.stringify(p) },
    async complet(id) { if (saveT) await saveNow(); const p = await Store.load(id); if (!p) return null; const devis = avec(clone(p), () => quoteOut()); return JSON.stringify({ equerre: 1, projet: await withImgs(p), ...devis }) },
    // pièces relevées -> projets d'Équerre, ouverts tout de suite
    async recevoir(txt, ch) { const j = JSON.parse(txt), L = (j.projets || [j.projet]).filter(okP).map(cleanP); for (const p of L) { if (ch) p.ch = ch; p.updated = Date.now(); await Store.put(p); Store.push(p.id) } if (L[0]) { await openP(await Store.load(L[0].id)); setMode('plan') } return L.length },
    async index() { const o = {}; for (const r of await Store.all()) o[r.id] = r.updated + ' ' + JSON.stringify(Object.entries(r.data.vv || {}).sort()); return o },
    async sortir() { if (saveT) await saveNow(); const o = []; for (const m of await Store.list()) { const p = await Store.load(m.id).catch(() => null); if (p) o.push(await withImgs(p)) } return o },
    async entrer(L) {
      const c = { neuf: 0, maj: 0, copie: 0 }; if (saveT) await saveNow(); let rouvre = false; const S = Sup.lire().eq;
      for (const x of L) {
        if (!okP(x) || typeof x.id !== 'string' || !/^[\w-]{3,60}$/.test(x.id) || S[x.id] >= U(x)) continue; const p = cleanP(x), id = p.id = x.id, ouvert = P?.id === id; let o = (await Store.raw(id))?.data; if (!o && Store.cloud) o = await Store.load(id).catch(() => null);
        const max = () => { const v = { ...o.vv }; for (const k in p.vv || {}) v[k] = Math.max(v[k] || 0, p.vv[k]); return v };
        if (!o) { await Store.put(p); Store.push(id); c.neuf++; continue }
        if (id === LIBID) { const u = Cat.unir(o, p); if (!Cat.pareil(u, o) || U(p) > U(o) || !/^(egal|moins)$/.test(Store.cmp(p.vv, o.vv) || 'moins')) { await Store.put({ ...u, vv: max(), updated: Math.max(U(o), U(p)) }); Store.push(id); c.maj += +!Cat.pareil(u, o) } continue }
        const v = Store.cmp(p.vv, o.vv) || 'div'; if (v === 'egal' || v === 'moins') continue; if (U(p) === U(o)) { await Store.put({ ...o, vv: max() }); Store.push(id); if (ouvert) P.vv = max(); continue }
        if (ouvert && !idle()) continue;                                           // en cours de dessin : au prochain passage
        if (v === 'plus') { await Store.put(p); c.maj++; rouvre ||= ouvert } else {                      // modifié des deux côtés : le plus récent garde sa place, l'autre devient une copie, la même sur tous les appareils
          const [g, l] = U(p) > U(o) ? [p, o] : [o, p], nid = (id + '-' + U(l).toString(36)).slice(-60); if (!await Store.raw(nid)) { await Store.put({ ...l, id: nid, name: l.name + ' (autre appareil)' }); Store.push(nid); c.copie++ } await Store.put({ ...g, vv: max() }); rouvre ||= ouvert && g === p; if (ouvert && g === o) P.vv = max();
        } Store.push(id);
      }
      if (rouvre) { const m = mode, p = await Store.load(P.id); if (p) { await openP(p); setMode(m) } } return c;
    }
  };

  // ---------- suppressions : retenues pour qu'un autre appareil ne fasse pas revenir un projet supprimé ----------
  const Sup = (() => {
    let d = null, doc = null; const lire = () => { try { d = JSON.parse(localStorage.getItem('atl-sup')) || d } catch { } d ||= {}; d.eq ||= {}; d.re ||= {}; return d };
    const unir = m => { const o = lire(); let ch = false; for (const k of ['eq', 're']) for (const i in m?.[k] || {}) if (/^[\w-]{3,60}$/.test(i) && !(o[k][i] >= +m[k][i])) { o[k][i] = +m[k][i]; ch = true } if (ch) try { localStorage.setItem('atl-sup', JSON.stringify(o)) } catch { } return ch };
    const envoyer = () => doc?.set(clone(lire())).catch(() => { });
    return { lire, unir: m => { if (unir(m)) envoyer() }, ajoute(k, id) { unir({ [k]: { [id]: Date.now() } }); envoyer() }, async relie(db, me) { try { const r = db.doc(`data/users/${me}/lists/sup/tout`), s = await r.get(); if (s.exists) unir(clone(s.data())); doc = r; if (s.metadata.fromCache !== true && JSON.stringify(s.data() || {}) !== JSON.stringify(lire())) envoyer() } catch { } } };
  })();
  { const rm = Store.remove; Store.remove = async id => { await rm.call(Store, id); Sup.ajoute('eq', id) } }

  // ---------- fichier commun : tout l'atelier dans un seul fichier ----------
  const PARTS = { re: 'releve', su: 'suivi', st: 'stock' };
  async function toutes() { const o = { eq: window }; for (const k in PARTS) o[k] = await cadre(PARTS[k]); return o }
  const range = o => Object.fromEntries(Object.entries(o).sort((a, b) => a[0] < b[0] ? -1 : 1)), index = async W => { const o = {}; for (const k in W) o[k] = range(await W[k].Atl.index()); const s = Sup.lire(); o.sup = { eq: range(s.eq), re: range(s.re) }; return JSON.stringify(o) };
  async function fabriquer(W) {                                                    // écrit morceau par morceau, pour ne pas doubler la mémoire
    const t = [`{"atelier":1,"t":${Date.now()}`]; for (const k in W) { t.push(`,"${k}":[`); (await W[k].Atl.sortir()).forEach((r, i) => t.push((i ? ',' : '') + JSON.stringify(r))); t.push(']') } t.push(`,"sup":${JSON.stringify(Sup.lire())},"index":${await index(W)}}`); return new Blob(t, { type: 'application/json' });
  }
  async function absorber(j, W) {
    if (j?.atelier !== 1) throw new Error('format'); const c = { neuf: 0, maj: 0, copie: 0 }; Sup.unir(j.sup);
    for (const k in W) if (Array.isArray(j[k])) { const r = await W[k].Atl.entrer(k === 'eq' ? j[k] : W[k].JSON.parse(JSON.stringify(j[k]))); for (const q in c) c[q] += r?.[q] || 0 }
    const S = Sup.lire().eq; for (const r of await Store.all()) if (S[r.id] && r.id !== P?.id && U(r.data) <= S[r.id]) await Store.remove(r.id); return c;
  }
  const bilan = c => [[c.neuf, 'nouveau', 'nouveaux'], [c.maj, 'mis à jour', 'mis à jour'], [c.copie, 'gardé en double car modifié des deux côtés', 'gardés en double car modifiés des deux côtés']].filter(q => q[0]).map(q => `${q[0]} ${q[0] > 1 ? q[2] : q[1]}`).join(', ') || 'tout était déjà à jour';
  async function recevoirFichier(txt) { const j = JSON.parse(txt); toast('Lecture du fichier commun…', 60000); const c = await absorber(j, await toutes()); toast('Fichier commun reçu : ' + bilan(c) + '.', 7000) }

  // Android : le même fichier est relu et complété tout seul, par exemple sur Drive, depuis chaque appareil
  let cours = null, rejoue = false, fin = null; const N = window.Natif, auto = () => { try { return N?.communNom?.() || '' } catch { return '' } };
  const etape = f => new Promise(ok => { fin = ok; f(); setTimeout(() => { if (fin === ok) { fin = null; ok(false) } }, 120000) });
  async function lireCommun() { if (!await etape(() => N.communLire())) return null; const t = []; for (let i = 0, s; (s = N.communPart(i)); i++) t.push(b64bytes(s)); return new TextDecoder().decode(await new Blob(t).arrayBuffer()) }
  let dernier = null;
  function synchro(dit) {
    if (!auto()) return Promise.resolve(); if (cours) { rejoue = true; return cours }
    return cours = (async () => {
      try {
        const W = await toutes(), txt = await lireCommun(); if (txt === null) throw new Error('lecture'); let j = null, c = null; if (txt.trim()) { try { j = JSON.parse(txt) } catch { } if (j && j.atelier !== 1) { dernier = 'faux'; return dit && toast('Ce fichier n’est pas un fichier commun d’Équerre. Choisissez-en un autre.', 7000) } }   // un fichier étranger n'est jamais écrasé
        if (j) c = await absorber(j, W); if (saveT) await saveNow();
        if (!j || JSON.stringify(j.index) !== await index(W)) { const b = new Uint8Array(await (await fabriquer(W)).arrayBuffer()), id = uid(); for (let i = 0; i < b.length; i += 393216) N.part(id, bytesB64(b.subarray(i, i + 393216))); if (!await etape(() => N.communEcrire(id))) throw new Error('écriture') }
        dernier = Date.now(); if (c && (c.neuf || c.maj || c.copie)) toast('Appareils synchronisés : ' + bilan(c) + '.', 5000); else if (dit) toast('Tout est à jour.');
      } catch (e) { console.error(e); dernier = 'echec'; if (dit) toast('Le fichier commun n’a pas pu être lu ou écrit. Vérifiez la connexion, rien n’est perdu.', 7000) } finally { cours = null; if (rejoue) { rejoue = false; setTimeout(synchro, 1500) } }
    })();
  }
  const heure = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const etatSync = () => N ? auto() ? cours ? 'Synchronisation…' : typeof dernier === 'number' ? 'Fichier commun à jour à ' + heure(dernier) : dernier ? 'Fichier commun à vérifier' : 'Fichier commun choisi' : 'Projets sur cet appareil seulement' : Store.cloud ? 'Vos projets suivent votre compte' : 'Projets sur cet appareil';
  function appareils() {
    if (N?.communNom) {
      const n = auto(); return dialog('Tous mes appareils', n ? `<p>Cet appareil lit et complète le fichier commun <b>${esc(n)}</b> à chaque ouverture et quand vous quittez l’application.</p><p class="hint">${etatSync()}. Sans réseau, tout reste enregistré ici et part au passage suivant.</p><footer><button class="b" data-k="non">Ne plus utiliser</button><button class="b" data-k="lie">Changer de fichier</button><button class="b pri" data-k="go">Synchroniser maintenant</button></footer>` : `<p>Choisissez un fichier commun, par exemple dans votre Google Drive. Chaque appareil qui utilise ce fichier retrouve tout : dessins, relevés, chantiers et stock.</p><ol class="steps"><li>Sur le premier appareil, touchez « Créer le fichier » et rangez-le dans Drive.</li><li>Sur les autres, touchez « J’ai déjà le fichier » et choisissez le même.</li><li>Avec la version en ligne, ouvrez ou enregistrez ce fichier depuis ce même menu.</li></ol><footer><button class="b" data-k="lie">J’ai déjà le fichier</button><button class="b pri" data-k="cree">Créer le fichier</button></footer>`, d => d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close(); if (k === 'go') { toast('Synchronisation…', 60000); synchro(true) } if (k === 'lie') N.communChoisir(false); if (k === 'cree') N.communChoisir(true); if (k === 'non') { N.communOublier(); dernier = null; toast('Cet appareil n’utilise plus le fichier commun. Vos projets restent ici.', 5000) } }));
    }
    dialog('Tous mes appareils', `<p>${Store.cloud ? 'Dans la version en ligne, tout suit déjà votre compte : dessins, relevés, chantiers et stock.' : 'Vos projets sont enregistrés sur cet appareil.'}</p><p>Pour échanger avec l’application Android, passez par le fichier commun :</p><ol class="steps"><li>« Ouvrir le fichier commun » reprend ici ce qui a été fait dans l’application.</li><li>« Enregistrer » prépare un fichier à ouvrir dans l’application.</li></ol><p class="hint">Seul ce qui a changé est mis à jour. Un dessin modifié des deux côtés est gardé en deux exemplaires.</p><footer><button class="b" data-k="out">Enregistrer</button><button class="b pri" data-k="in">Ouvrir le fichier commun</button></footer>`, d => d.addEventListener('click', async e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close(); if (k === 'in') return choisir(); toast('Préparation du fichier commun…', 60000); try { const b = await fabriquer(await toutes()); $('#toast').classList.remove('on'); offer('Fichier commun prêt', 'atelier-commun.json', b) } catch (x) { console.error(x); toast('La préparation a échoué. Réessayez dans un instant.') }
    }));
  }
  const choisir = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.hidden = true; document.body.append(i); i.addEventListener('cancel', () => i.remove()); i.onchange = async () => { const f = i.files[0]; i.remove(); if (f) try { await aiguiller(await f.text()) } catch (e) { console.error(e); toast('Ce fichier n’a pas pu être lu.') } }; i.click() };
  // un seul point d'entrée pour tous les fichiers des quatre applis
  async function aiguiller(txt) {
    let j; try { j = JSON.parse(txt) } catch { return toast('Ce fichier n’est pas un fichier d’Équerre.') }
    if (j?.atelier === 1) return recevoirFichier(txt); const a = j?.releve ? 'releve' : j?.stockAchats ? 'stock' : j?.suivi ? 'suivi' : ''; if (!a) return lireEq(txt); if (await ouvrir(a)) await appel(a, 'fichier', txt);
  }
  const lireEq = readFileText; readFileText = aiguiller;

  // ---------- branchement ----------
  { const m = $('#menu'), b = document.createElement('button'); b.className = 'ib'; b.id = 'atlb'; b.title = 'Mes applis'; b.setAttribute('aria-label', 'Mes applis'); b.innerHTML = svg('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'); b.onclick = menu; m.before(b) }
  const retEq = window.retour; window.retour = () => {
    const a = ici(); if (a === 'equerre') return retEq?.() || false; const d = $('#dlg'); if (d.open) { d.close(); return true }
    const w = $('iframe.on', boite)?.contentWindow; try { if (w?.retour?.()) return true } catch { } ouvrir('equerre'); return true;
  };
  const parHash = () => { const h = location.hash.slice(1); if (APPS[h] && h !== ici()) ouvrir(h) }; addEventListener('hashchange', parHash); setTimeout(parHash, 0);
  if (window.claude?.use) (async () => { try { const [db, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), me = u && await u.id(); if (db && me) await Sup.relie(db, me) } catch { } })();
  if (N?.communNom) { setTimeout(() => synchro(), 3500); document.addEventListener('visibilitychange', () => setTimeout(() => synchro(), document.hidden ? 0 : 800)) }
  // sauvegardes automatiques (js/sauve.js) : tout l'atelier dans un fichier, si change(contenu) le demande ; rendre() complète sans jamais supprimer ni reprendre les suppressions du fichier
  async function copie(change) { const W = await toutes(), i = await index(W), h = i.length + '-' + [...i].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 7); return change && !change(h) ? {} : { blob: await fabriquer(W), index: h, eq: await Store.list() } }
  const rendre = async j => absorber(j, await toutes());
  return { copie, rendre, get commun() { return auto() }, get etat() { return etatSync() }, ouvrir, menu, signale() { cadres.suivi?.then(w => w.Atl.change?.(), () => { }) }, appel, appareils, synchro, Sup, get ici() { return ici() }, fini: ok => { const f = fin; fin = null; f?.(!!ok) }, choisi: () => { toast('Synchronisation…', 60000); synchro(true) } };
})();
