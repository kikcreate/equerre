// Données : un document par article. Copie sur l'appareil (IndexedDB) + espace privé du compte, le même sur tous les appareils.
// v null + sale false : marque de suppression datée, gardée pour qu'un autre appareil ne fasse pas revenir la fiche
// k : pan (panneau), chu (chute), qui (quincaillerie), prj (projet), man (achat ajouté à la main), mat (matière perso), set, coc (achats cochés), jrn
const Db = (() => {
  const R = new Map(); let idb = null, col = null, vu = false, busy = false, etat = 'local', timer = null; const pile = [], ecoute = [];
  const ouvert = new Promise(ok => { try { const r = indexedDB.open('stock-achats', 1); r.onupgradeneeded = () => r.result.createObjectStore('d', { keyPath: 'id' }); r.onsuccess = () => { idb = r.result; ok() }; r.onerror = () => ok(); setTimeout(ok, 2500) } catch { ok() } });
  // les écritures d'une même action partent dans une seule transaction : tout est gardé, ou rien
  let lot = null; const garder = (id, rec) => { if (!lot) { lot = new Map(); queueMicrotask(vider) } lot.set(id, rec) };
  function vider() { const L = lot; lot = null; if (!idb) return; try { const s = idb.transaction('d', 'readwrite').objectStore('d'); L.forEach((rec, id) => rec ? s.put({ id, ...rec }) : s.delete(id)) } catch { } }
  const dire = () => ecoute.forEach(f => f());
  const setEtat = e => { if (e !== etat) { etat = e; dire() } };
  // écrit en mémoire et sur l'appareil, puis vers le compte
  function poser(id, v) { const u = Math.max(Date.now(), (R.get(id)?.u || 0) + 1), rec = { v: v ? { ...v, id, u } : null, u, sale: true }; R.set(id, rec); garder(id, rec) }
  async function envoyer() {
    if (!col || !vu || busy) return; busy = true; let ko = null;
    for (const [id, r] of [...R]) { if (!r.sale) continue; setEtat('envoi'); try { await col.doc(id).set(r.v || { k: 'sup', u: r.u }); if (R.get(id) === r) { r.sale = false; garder(id, r) } } catch (e) { ko = e; break } }
    busy = false; if (ko) { setEtat(ko.code === 'quota_exceeded' ? 'plein' : 'attente'); clearTimeout(timer); timer = setTimeout(envoyer, 15000) } else if ([...R.values()].some(r => r.sale)) envoyer(); else setEtat('ok');
  }
  function recevoir(s) {
    if (s.metadata.fromCache) return; vu = true; const la = new Set(); let ch = false;
    for (const d of s.docs) { la.add(d.id); const v = d.data(), r = R.get(d.id); if (r && (r.sale ? r.u >= (v.u || 0) : r.u === v.u)) continue; const n = { v: v.k === 'sup' ? null : clone(v), u: v.u || 0, sale: false }; R.set(d.id, n); garder(d.id, n); ch = true }
    for (const [id, r] of R) if (!r.sale && !la.has(id)) r.sale = true;                // absente du compte : jamais envoyée là, on l'y met
    if (etat !== 'envoi') setEtat('ok'); if (ch) dire(); envoyer();
  }
  addEventListener('online', () => envoyer());
  return {
    get etat() { return etat }, change: f => ecoute.push(f),
    async ouvrir() { await ouvert; if (idb) await new Promise(ok => { const q = idb.transaction('d').objectStore('d').getAll(); q.onsuccess = () => { q.result.forEach(({ id, ...r }) => R.set(id, r)); ok() }; q.onerror = ok }); dire() },
    async connecter(db, moi) { if (!db || !moi) return; col = db.collection(`data/users/${moi}/lists/stock`); setEtat('attente'); col.onSnapshot(recevoir, () => { col = null; setEtat('local') }) },
    get: id => R.get(id)?.v || null,
    tout: k => [...R.values()].map(r => r.v).filter(v => v && (!k || v.k === k)),
    // échange par le fichier commun : la modification la plus récente l'emporte
    fiches: () => [...R].map(([id, r]) => ({ id, u: r.u, v: r.v })), entrer(L) { let n = 0; for (const { id, u, v } of L) { const r = R.get(id); if (r && r.u >= u) continue; const q = { v: v ? { ...v, id, u } : null, u, sale: true }; R.set(id, q); garder(id, q); n++ } if (n) dire(); envoyer(); return n },
    // une action = plusieurs documents changés d'un coup, annulable. L = [[id, document ou null]]
    faire(titre, L) { pile.push({ titre, L: L.map(([id]) => [id, R.get(id)?.v ? clone(R.get(id).v) : null]) }); if (pile.length > 40) pile.shift(); L.forEach(([id, v]) => poser(id, v)); if (titre) noter(titre); dire(); envoyer() },
    poser(id, v) { poser(id, v); dire(); envoyer() },                             // sans annulation : réglages, cases cochées
    get annulable() { return pile.at(-1)?.titre }, annuler() { const a = pile.pop(); if (!a) return; a.L.forEach(([id, v]) => poser(id, v)); noter('Annulé : ' + a.titre); dire(); envoyer(); return a.titre }
  };
  function noter(s) { const j = R.get('journal')?.v; poser('journal', { k: 'jrn', l: [{ t: Date.now(), s }, ...(j?.l || [])].slice(0, 200) }) }
})();
