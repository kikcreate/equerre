// Fiches : tout est en mémoire, copié sur l'appareil (IndexedDB) et synchronisé dans l'espace privé du compte.
// Une fiche = { k: genre, id, v: contenu, u: date de modification, d: à envoyer, x: supprimée }
const KINDS = ['ch', 'cl', 'rv', 'dc', 'ph', 'rg'];                               // chantiers, clients, rendez-vous, devis-factures, photos, réglages
const Store = (() => {
  const M = new Map(), key = (k, id) => k + '/' + id; let idb = null, me = '', state = 'local', ready = false, onChange = () => { }, onState = () => { };
  const set = s => { if (s !== state) { state = s; onState(s) } };
  const open = name => new Promise(res => { try { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => { r.result.createObjectStore('r'); r.result.createObjectStore('i') }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); setTimeout(() => res(null), 3000) } catch { res(null) } });
  const tx = (db, s, m, f) => new Promise((ok, ko) => { if (!db) return ok(); const t = db.transaction(s, m), q = f(t.objectStore(s)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error) });
  const mem = new Map();                                                          // images si l'appareil refuse IndexedDB
  let full = false; const write = r => tx(idb, 'r', 'readwrite', s => s.put(r, key(r.k, r.id))).catch(() => { if (!full) { full = true; toast('Cet appareil n’a plus de place pour enregistrer. Libérez de l’espace.', 8000) } });
  const nameOf = id => 'suivi' + (id ? '-' + id : '');

  async function load() { M.clear(); for (const r of await tx(idb, 'r', 'readonly', s => s.getAll()) || []) M.set(key(r.k, r.id), r) }
  function put(k, v) { const o = M.get(key(k, v.id)), r = { k, id: v.id, v: clone(v), u: Math.max(Date.now(), (o?.u || 0) + 1), d: true }; M.set(key(k, v.id), r); write(r); kick(); return r.v }
  function del(k, id) { const o = M.get(key(k, id)); if (!o) return; const r = { k, id, x: true, u: Math.max(Date.now(), o.u + 1), d: true }; M.set(key(k, id), r); write(r); kick() }

  // ---------- synchronisation : la fiche modifiée en dernier l'emporte ----------
  const path = k => `data/users/${me}/lists/${k}`;
  function merge(k, id, m) {
    const o = M.get(key(k, id)), locked = k === 'dc' && m.v?.em && !o?.v?.em && !m.x;      // une facture émise l'emporte toujours sur son brouillon
    if (o && !locked) { if (o.u === m.u) { if (o.d) { o.d = false; write(o) } return false } if (o.u > m.u) { if (!o.d) { o.d = true; write(o) } return false } if (o.v?.em && !m.v?.em && !m.x) { o.u = m.u + 1; o.d = true; write(o); return false } }
    const r = { k, id, u: m.u, d: false, ...(m.x ? { x: true } : { v: m.v }) }; M.set(key(k, id), r); write(r); return true;
  }
  const seen = new Set();
  function watch() {
    for (const k of KINDS) CAP.db.collection(path(k)).onSnapshot(q => {
      let ch = false; for (const d of q.docs) { const m = d.data(); if (m && m.u) ch = merge(k, d.id, clone(m)) || ch }
      if (!q.metadata.fromCache) { seen.add(k); if (seen.size === KINDS.length) { ready = true; kick(1) } } if (ch) onChange();
    }, () => set('attente'));
  }
  let timer, busy = false;
  function kick(ms = 700) { clearTimeout(timer); if (CAP.db && me) { if ([...M.values()].some(r => r.d)) set('envoi'); timer = setTimeout(flush, ms) } }
  async function flush() {
    if (busy || !ready) return; busy = true; let bad = null;
    try {
      for (const r of [...M.values()].filter(r => r.d)) {
        if (r.k === 'ph' && !r.x && !r.v.as && CAP.assets) { const b = await image(r.id); if (b) { const a = await CAP.assets.upload(b); const c = M.get(key('ph', r.id)); if (!c.x) { c.v = { ...c.v, as: a.id }; write(c) } } }
        const c = M.get(key(r.k, r.id)), u = c.u; await CAP.db.doc(path(c.k) + '/' + c.id).set(c.x ? { u, x: true } : { u, v: clone(c.v) });
        const n = M.get(key(r.k, r.id)); if (n.u === u) { n.d = false; write(n) }
      }
    } catch (e) { bad = e }
    busy = false; const left = [...M.values()].some(r => r.d);
    if (bad) { set(bad.code === 'quota_exceeded' ? 'plein' : 'attente'); clearTimeout(timer); timer = setTimeout(flush, 20000) } else if (left) kick(50); else set('ok');
  }
  addEventListener('online', () => kick(300));

  // ---------- photos : le fichier reste sur l'appareil, une copie va dans l'espace du compte ----------
  const image = async id => mem.get(id) || await tx(idb, 'i', 'readonly', s => s.get(id)).catch(() => null), urls = new Map();
  async function putImage(id, blob) { if (idb) try { await tx(idb, 'i', 'readwrite', s => s.put(blob, id)); return } catch { } mem.set(id, blob) }
  async function url(p) { if (urls.has(p.id)) return urls.get(p.id); const b = await image(p.id), u = b ? URL.createObjectURL(b) : p.as ? '/_blob/' + encodeURIComponent(p.as) : ''; if (u) urls.set(p.id, u); return u }
  async function dropImage(p) { mem.delete(p.id); await tx(idb, 'i', 'readwrite', s => s.delete(p.id)).catch(() => { }); if (p.as && CAP.assets) CAP.assets.delete(p.as).catch(() => { }) }

  return {
    async start() { let id = ''; try { id = localStorage.getItem('suivi-compte') || '' } catch { } me = ''; idb = await open(nameOf(id)); this.opened = id; await load() },
    async connect(id) {                                                           // chaque compte a sa propre base sur l'appareil
      if (!CAP.db || !id) return; if (this.opened !== id) {
        const anon = !this.opened, old = [...M.values()], from = idb; idb = await open(nameOf(id)); await load(); this.opened = id;
        if (anon) for (const r of old) { if (!M.has(key(r.k, r.id))) { r.d = true; M.set(key(r.k, r.id), r); await write(r) } if (r.k === 'ph') { const b = await tx(from, 'i', 'readonly', s => s.get(r.id)); if (b) await putImage(r.id, b) } }
        if (anon) { await tx(from, 'r', 'readwrite', s => s.clear()); await tx(from, 'i', 'readwrite', s => s.clear()) } try { localStorage.setItem('suivi-compte', id) } catch { } onChange();
      } me = id; set('envoi'); watch();
    },
    // relit les devis et factures sur le serveur, pour numéroter sans doublon ; faux si la connexion manque
    async fresh() { if (window.Natif) return false; if (!CAP.db || !me) return !Lien.claude?.use; try { const q = await Promise.race([CAP.db.collection(path('dc')).get(), new Promise((_, ko) => setTimeout(ko, 9000))]); if (q.metadata.fromCache) return false; for (const d of q.docs) { const m = d.data(); if (m?.u) merge('dc', d.id, clone(m)) } return true } catch { return false } },
    // échange par le fichier commun : même règle que la synchronisation, puis envoi vers le compte
    fiches: () => [...M.values()], entrer(k, id, m) { const o = M.get(key(k, id)); if (o && o.u === m.u || !merge(k, id, m)) return 0; const n = M.get(key(k, id)); n.d = true; write(n); return o ? 2 : 1 }, async photo(p) { let b = await image(p.id); if (!b && p.as) try { const q = await fetch('/_blob/' + encodeURIComponent(p.as)); if (q.ok) b = await q.blob() } catch { } return b }, envoyer: () => kick(),
    all: k => [...M.values()].filter(r => r.k === k && !r.x).map(r => r.v), get: (k, id) => { const r = M.get(key(k, id)); return r && !r.x ? r.v : null }, put, del, putImage, image, url, dropImage,
    get state() { return state }, get cloud() { return !!(CAP.db && me) }, set onChange(f) { onChange = f }, set onState(f) { onState = f }
  };
})();
