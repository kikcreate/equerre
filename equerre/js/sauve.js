// Sauvegardes automatiques : tout l'atelier (dessins, chantiers, relevés, stock) dans un fichier daté, et récupération projet par projet.
// Android : fichiers dans Téléchargements/Equerre/Sauvegardes, qui restent quand l'application est désinstallée. Ailleurs : base à part de l'appareil.
// Hors de l'appareil : le fichier commun (Android) ou le compte (en ligne), gérés par commun/atelier.js et store.js.
const Sauve = window.Sauve = (() => {
  const N = window.Natif?.sauveListe ? window.Natif : null, H1 = 3600000, J1 = 24 * H1, DOSSIER = 'Téléchargements, dossier Equerre, puis Sauvegardes';
  const lit = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, ecrit = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } };
  const U = p => +new Date(p.updated) || 0, dessins = L => L.filter(p => p.id !== LIBID), pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
  // eq-sv : { t : dernière copie, h : contenu copié, e : échec, r : dernier rappel, i : { copie : [projets] }, k : { copie : [meubles et objets du catalogue] } }
  const memo = () => ({ t: 0, h: '', e: 0, r: 0, i: {}, k: {}, ...lit('eq-sv', {}) }), note = o => ecrit('eq-sv', { ...memo(), ...o });

  // ---------- rangement des copies : ecrire -> identifiant, liste -> [{ id, t, o }] ----------
  let fin = null;
  const natif = {
    async ecrire(b, t) {
      const x = uid(), d = new Date(t), z = n => String(n).padStart(2, '0'); for (let i = 0; i < b.size; i += 393216) N.part(x, bytesB64(new Uint8Array(await b.slice(i, i + 393216).arrayBuffer())));
      const id = await attend(() => N.sauveEcrire(x, `equerre-sauvegarde-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}h${z(d.getMinutes())}.json`)); if (!id) throw new Error('écriture'); return id;
    },
    liste: async () => JSON.parse(N.sauveListe()), suppr: async id => N.sauveSuppr(id),
    async lire(id) { if (!await attend(() => N.sauveLire(id))) throw new Error('lecture'); const t = []; for (let i = 0, s; (s = N.sauvePart(i)); i++) t.push(b64bytes(s)); return new Blob(t).text() }
  };
  const attend = f => new Promise(ok => { const m = setTimeout(() => { fin = null; ok('') }, 180000); fin = v => { clearTimeout(m); fin = null; ok(v) }; f() });
  let db = null; const base = () => db ||= new Promise((ok, ko) => { const r = indexedDB.open('equerre-sauvegardes', 1); r.onupgradeneeded = () => r.result.createObjectStore('c', { keyPath: 'id' }).createIndex('m', ['id', 't', 'o']); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; ko(r.error) } });
  const tx = async (m, f) => { const d = await base(); return new Promise((ok, ko) => { const t = d.transaction('c', m), q = f(t.objectStore('c')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => ko(t.error || q.error) }) };
  const local = {
    async ecrire(b, t) { const id = uid(); await tx('readwrite', s => s.put({ id, t, o: b.size, b })); return id },
    liste: async () => (await tx('readonly', curseur)).L, suppr: id => tx('readwrite', s => s.delete(id)), lire: async id => (await tx('readonly', s => s.get(id))).b.text()
  };
  const curseur = s => { const o = { result: { L: [] } }, q = s.index('m').openKeyCursor(); q.onsuccess = () => { const c = q.result; if (c) { o.result.L.push({ id: c.key[0], t: c.key[1], o: c.key[2] }); c.continue() } }; return o };      // sans charger le contenu des copies
  const R = N ? natif : local, liste = async () => (await R.liste()).sort((a, b) => b.t - a.t);

  // garde les 7 derniers jours, puis une copie par semaine pendant 5 semaines ; la plus récente reste toujours
  const jour = t => new Date(t).toDateString(), sem = t => Math.floor((t / J1 + 3) / 7);
  async function range() {
    const L = await liste(), now = Date.now(), js = new Set(), ss = new Set(), i = memo().i, K = memo().k, g = {}, gk = {}; for (const [k, r] of L.entries()) { const j = jour(r.t), a = now - r.t, garde = !k || a < 2 * J1 || (a < 7 * J1 ? !js.has(j) : a < 42 * J1 && !ss.has(sem(r.t))); js.add(j); if (a >= 7 * J1) ss.add(sem(r.t)); if (garde) { if (i[r.id]) g[r.id] = i[r.id]; if (K[r.id]) gk[r.id] = K[r.id] } else await R.suppr(r.id) } note({ i: g, k: gk });
  }

  // ---------- copie ----------
  let cours = null;
  const copier = force => cours ||= (async () => {
    try {
      if (saveT) await saveNow(); const { blob, index, eq } = await Atelier.copie(memo().h && !force ? h => h !== memo().h : null); if (!blob) { note({ v: Date.now(), e: 0 }); return 'pareil' } if (!eq.length) return 'vide';
      const t = Date.now(), M = memo(), av = (await liste())[0], id = await R.ecrire(blob, t), ids = dessins(eq), cat = Cat.tout(await libLoad()).map(x => x.id); note({ t, v: t, h: index, e: 0, i: { ...M.i, [id]: ids.map(p => p.id) }, k: { ...M.k, [id]: cat } });
      // la copie du jour est remplacée, sauf si elle contient un projet ou un meuble du catalogue supprimé depuis
      if (av && jour(av.t) === jour(t) && M.i[av.id]?.every(x => ids.some(p => p.id === x)) && (M.k[av.id] || []).every(x => cat.includes(x))) await R.suppr(av.id); await range(); return 'ok';
    } catch (e) { console.error(e); note({ e: Date.now() }); return 'echec' } finally { cours = null }
  })();

  // au calme seulement : pas de dessin en cours, pas de fenêtre ouverte, écran non touché depuis 15 secondes
  let geste = 0; for (const n of ['pointerdown', 'pointermove', 'keydown']) addEventListener(n, () => geste = Date.now(), { capture: true, passive: true });
  const calme = () => idle() && !document.hidden && Date.now() - geste > 15000 && Atelier.ici === 'equerre';
  async function passe() {
    if (!calme()) return; const m = memo(), d = Date.now() - Math.max(m.v || 0, m.e); if (d >= 0 && d < (Store.cloud ? 20 : 1) * H1) return; await copier(); if (N && calme()) rappel();
  }
  async function rappel() {                                                        // une tablette cassée emporte aussi ses copies : proposé une fois par semaine tant que rien n'est réglé
    const m = memo(); if (Atelier.commun || Date.now() - m.r < 7 * J1 || !dessins(await Store.list()).length || !calme()) return; note({ r: Date.now() });
    dialog('Protéger vos projets', '<p>Une copie automatique est faite dans l’appareil. S’il casse ou se perd, cette copie part avec elle.</p><p>Choisissez un fichier dans votre Google Drive : Équerre le mettra à jour tout seul.</p><footer><button class="b" data-k="non">Plus tard</button><button class="b pri" data-k="oui">Créer le fichier</button></footer>', d => d.addEventListener('click', e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close(); if (k === 'oui') window.Natif.communChoisir(true) }));
  }
  setTimeout(passe, 45000); setInterval(passe, 60000);

  // ---------- fenêtre ----------
  const ko = o => o < 1e6 ? fr(Math.max(1, o / 1024)) + ' ko' : fr(o / 1048576, 1) + ' Mo';
  async function box() {
    let L = []; try { L = await liste() } catch { } const m = memo(), A = Atelier.commun, dehors = N ? A ? /vérifier/.test(Atelier.etat) ? [0, `Le fichier commun <b>${esc(A)}</b> n’a pas pu être lu ou écrit. Vérifiez la connexion, puis touchez « Régler le fichier commun ».`] : [1, `Le fichier commun <b>${esc(A)}</b> est mis à jour à chaque ouverture et quand vous quittez l’application. ${esc(Atelier.etat.replace('…', ' en cours'))}.`] : [0, 'Rien n’est réglé. Si l’appareil casse, les projets sont perdus. Créez un fichier dans votre Google Drive : il sera mis à jour tout seul.'] : Store.cloud ? [1, 'Vos projets sont aussi dans votre compte.'] : [0, 'Rien. Enregistrez de temps en temps un fichier ailleurs que sur cet appareil.'];
    const dedans = m.e ? [0, 'La dernière copie a échoué. Vérifiez la place libre, puis touchez « Copier maintenant ».'] : L.length ? [1, `Dernière copie : ${esc(when(L[0].t))}. Elle se refait toute seule, ${Store.cloud ? 'une fois par jour' : 'au plus une fois par heure'}, quand quelque chose a changé.`] : [0, 'Aucune copie pour l’instant. La première se fait toute seule après une minute de calme.'], bloc = (t, [ok, s]) => `<div class="warn${ok ? ' ok' : ''}"><p><b>${t}</b></p><p>${s}</p></div>`;
    dialog('Sauvegardes', `${bloc('Dans l’appareil', dedans)}${bloc('Hors de l’appareil', dehors)}<div class="row"><button class="b${dehors[0] ? ' pri' : ''}" data-k="go">Copier maintenant</button>${N ? A ? '<button class="b" data-k="app">Régler le fichier commun</button>' : '<button class="b pri" data-k="cree">Créer le fichier dans Drive</button><button class="b" data-k="lie">J’ai déjà le fichier</button>' : '<button class="b" data-k="out">Enregistrer tous les projets</button>'}<button class="b" data-k="seul">Enregistrer un seul projet</button><button class="b" data-k="in">Ouvrir un fichier de sauvegarde</button></div>
    ${L.length ? `<h2 class="h3">Récupérer un projet</h2><div class="vers">${L.map(r => `<div><p><b>${esc(when(r.t))}</b><br>${m.i[r.id] ? pl(m.i[r.id].length, 'projet') + ', ' : ''}${ko(r.o)}</p><button class="b" data-v="${esc(r.id)}">Voir les projets</button></div>`).join('')}</div>` : ''}<p class="hint">${N ? `Les copies sont dans ${DOSSIER}. Elles restent si l’application est désinstallée : après réinstallation, touchez « Ouvrir un fichier de sauvegarde ».` : 'Ces copies restent dans ce navigateur. Effacer ses données les efface aussi.'}</p>`, d => d.addEventListener('click', async e => {
      const b = e.target.closest('[data-k],[data-v]'); if (!b) return; const k = b.dataset.k; d.close();
      if (b.dataset.v) { toast('Lecture de la copie…', 60000); try { if (cours) await cours; await voir(await R.lire(b.dataset.v)) } catch (x) { console.error(x); toast('Cette copie n’a pas pu être lue.') } return }
      if (k === 'go') { toast('Copie en cours…', 60000); if (cours) await cours; const r = await copier(true); toast({ ok: 'Copie faite.', vide: 'Aucun projet à copier pour l’instant.', echec: 'La copie a échoué. Vérifiez la place libre sur l’appareil.' }[r], 5000); if (r !== 'vide') box() }
      if (k === 'cree') window.Natif.communChoisir(true); if (k === 'lie') window.Natif.communChoisir(false); if (k === 'app') Atelier.appareils(); if (k === 'in') ouvre(); if (k === 'seul') Seul.choix();
      if (k === 'out') { toast('Préparation du fichier…', 60000); try { const { blob } = await Atelier.copie(); $('#toast').classList.remove('on'); offer('Sauvegarde prête', 'equerre-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json', blob) } catch (x) { console.error(x); toast('La préparation a échoué. Réessayez dans un instant.') } }
    }));
  }
  function ouvre() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.hidden = true; document.body.append(i); i.addEventListener('cancel', () => i.remove()); i.onchange = async () => { const f = i.files[0]; i.remove(); if (f) try { toast('Lecture du fichier…', 60000); await voir(await f.text()) } catch (x) { console.error(x); toast('Ce fichier n’est pas une sauvegarde d’Équerre.') } }; i.click() }

  // ---------- récupération ----------
  async function voir(txt) {
    const j = JSON.parse(txt), src = Array.isArray(j?.eq) ? j.eq : Array.isArray(j?.projets) ? j.projets : null; if (!src) throw new Error('format'); if (saveT) await saveNow();
    const L = src.filter(p => okP(p) && /^[\w-]{3,60}$/.test(p.id)), biblio = L.filter(p => p.id === LIBID), D = dessins(L).sort((a, b) => U(b) - U(a)), ici = new Map((await Store.list()).map(p => [p.id, p])), autres = ['re', 'su', 'st'].some(k => j[k]?.length), perdus = biblio[0] ? Cat.absents(biblio[0], await libLoad()) : [];
    const etat = p => { const o = ici.get(p.id); return !o ? 'absent' : U(o) === U(p) ? 'pareil' : U(o) > U(p) ? 'ancien' : 'recent' }, DIT = { absent: 'N’est plus dans l’application', pareil: 'Identique à votre projet actuel', ancien: 'Plus ancien que votre projet actuel', recent: 'Plus récent que votre projet actuel' }, manque = D.filter(p => etat(p) === 'absent');
    $('#toast').classList.remove('on'); dialog('Récupérer', `<p class="hint">Rien n’est perdu en récupérant : si le projet existe encore, son état actuel est gardé dans « Versions ».</p>${manque.length || biblio.length || autres ? `<button class="b pri" data-k="tout" style="white-space:normal;max-width:100%">${manque.length ? `Récupérer tout ce qui manque (${pl(manque.length, 'projet')})` : autres ? 'Compléter chantiers, relevés et stock' : 'Compléter mon catalogue'}</button>` : ''}${biblio[0] ? `<div class="warn ok"><p><b>Mon catalogue de meubles</b></p><p>${pl(Cat.tout(biblio[0]).length, 'élément')} dans cette sauvegarde. ${perdus.length ? `${perdus.length > 1 ? 'Ne sont plus' : 'N’est plus'} dans votre catalogue : ${esc(perdus.slice(0, 6).map(x => x.name || x.n).join(', '))}${perdus.length > 6 ? '…' : ''}.` : 'Rien ne manque dans votre catalogue.'}</p>${perdus.length ? '<div class="row"><button class="b" data-k="cat">Les remettre dans mon catalogue</button></div>' : ''}</div>` : ''}
    <div class="vers">${D.map((p, i) => `<div>${okImg(p.thumb) ? `<img src="${p.thumb}" alt="">` : '<span class="ph"></span>'}<p><b>${esc(p.name)}</b><br>${esc(when(p.updated))}<br>${DIT[etat(p)]}</p>${etat(p) === 'pareil' ? '' : `<button class="b" data-i="${i}">${etat(p) === 'absent' ? 'Récupérer' : 'Revenir à cet état'}</button>`}</div>`).join('') || '<p>Aucun dessin dans cette sauvegarde.</p>'}</div>`, d => d.addEventListener('click', async e => {
      const b = e.target.closest('[data-k],[data-i]'); if (!b) return; d.close(); toast('Récupération…', 60000);
      try {
        if (b.dataset.k === 'cat') { await Cat.reprendre(biblio[0]); toast('Votre catalogue est complété.', 5000, ['Voir', () => Cat.voir()]); return }
        if (b.dataset.i) { const id = await remettre(D[+b.dataset.i]); await openP(await Store.load(id)); return toast('Projet récupéré.') }
        for (const p of manque) await remettre(p); if (perdus.length) await Cat.reprendre(biblio[0]); await Atelier.rendre({ ...j, atelier: 1, eq: biblio, sup: null }); toast(manque.length ? pl(manque.length, 'projet') + (manque.length > 1 ? ' récupérés.' : ' récupéré.') : 'Tout a été complété.', 5000); gallery();
      } catch (x) { console.error(x); toast('La récupération n’est pas allée au bout. Recommencez : ce qui est déjà récupéré le reste.', 7000) }
    }));
  }
  async function remettre(x) {                                                     // l'état repris devient le plus récent, donc il gagne aussi sur les autres appareils, même après une suppression
    const p = cleanP(x), o = await Store.load(p.id).catch(() => null), v = { ...p.vv }; if (o) { await Store.keepVersion(o, 'Avant récupération'); for (const k in o.vv || {}) v[k] = Math.max(v[k] || 0, o.vv[k]) }
    p.vv = v; if (o?.ch && !p.ch) p.ch = o.ch; p.updated = isoD(); if (P?.id === p.id) { clearTimeout(saveT); saveT = null } await Store.save(p); Store.push(p.id); return p.id;
  }
  return { box, copier, remettre, voir, liste, passe, fini: v => fin?.(v) };
})();
