// Historique : états précédents de chaque projet, gardés sur l'appareil dans une base à part
const Hist = (() => {
  let db = null; const last = {}, open = new Promise(res => { try { const r = indexedDB.open('equerre-versions', 1); r.onupgradeneeded = () => { r.result.createObjectStore('s', { keyPath: 'k' }); r.result.createObjectStore('i', { keyPath: 'k' }) }; r.onsuccess = () => { db = r.result; res() }; r.onerror = () => res(); setTimeout(res, 2500) } catch { res() } });
  const tx = async (st, m, f) => { await open; if (!db) throw new Error('indisponible'); return new Promise((ok, ko) => { const t = db.transaction(st, m), q = f(...st.map(s => t.objectStore(s))); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error) }) };
  const span = id => IDBKeyRange.bound([id], [id, []]), rows = id => tx(['s'], 'readonly', s => s.getAll(span(id)));
  async function keep(P, label = '', named = false) {
    try {
      const t = Math.max(Date.now(), (last[P.id] || 0) + 1), D = { ...P, imgs: {} }; last[P.id] = t; for (const k in P.imgs) { const { src, ...g } = P.imgs[k]; D.imgs[k] = g } const js = JSON.stringify(D), old = await rows(P.id); if (!named && old.length && old.at(-1).js === js) return;
      await tx(['s', 'i'], 'readwrite', (s, i) => { for (const k in P.imgs) if (P.imgs[k].src) i.put({ k: [P.id, k], src: P.imgs[k].src }); return s.put({ k: [P.id, t], t, up: P.updated, label, named, name: P.name, thumb: P.thumb || '', js }) }); await thin(P.id);
    } catch { }
  }
  async function thin(id) {                                                       // 15 dernières, puis une par jour, et toutes celles nommées
    const L = (await rows(id)).reverse(), days = new Set(), out = []; let n = 0; for (const r of L) { if (r.named) continue; const d = new Date(r.t).toDateString(); if (n++ < 15) continue; if (days.has(d) || days.size >= 30) out.push(r.k); else days.add(d) } if (!out.length) return;
    const left = L.filter(r => !out.includes(r.k)), use = new Set(left.flatMap(r => Object.keys(JSON.parse(r.js).imgs))), I = await tx(['i'], 'readonly', i => i.getAllKeys(span(id))); await tx(['s', 'i'], 'readwrite', (s, i) => { out.forEach(k => s.delete(k)); I.forEach(k => use.has(k[1]) || i.delete(k)) });
  }
  return {
    keep, async auto(r, other) { if (other) return keep(r.data, 'Autre fenêtre'); if (Date.now() - (last[r.id] || 0) > 480000) await keep(r.data) },
    async list(id) { try { return (await rows(id)).reverse() } catch { return [] } },
    async get(id, t) { const r = await tx(['s'], 'readonly', s => s.get([id, t])); if (!r) return null; const P = JSON.parse(r.js), I = await tx(['i'], 'readonly', i => i.getAll(span(id))); I.forEach(i => { if (P.imgs[i.k[1]]) P.imgs[i.k[1]].src = i.src }); return P },
    async drop(id, t) { try { await tx(['s'], 'readwrite', s => s.delete([id, t])) } catch { } },
    async wipe(id) { try { await tx(['s', 'i'], 'readwrite', (s, i) => { s.delete(span(id)); return i.delete(span(id)) }) } catch { } }
  };
})();
// Projets : copie locale (IndexedDB) + synchronisation privée du compte + projets partagés
const Store = (() => {
  let idb = null, mem = new Map(), me = null, state = 'local', onState = () => { };
  const open = new Promise(res => {
    try {
      const r = indexedDB.open('equerre', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' });
      r.onsuccess = () => { idb = r.result; res() }; r.onerror = () => res(); setTimeout(res, 2500);
    } catch { res() }
  });
  const tx = (m, f) => new Promise((ok, ko) => { const t = idb.transaction('p', m), q = f(t.objectStore('p')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => ko(t.error) });
  const L = {
    async all() { await open; return idb ? tx('readonly', s => s.getAll()) : [...mem.values()] },
    async get(id) { await open; return idb ? tx('readonly', s => s.get(id)) : mem.get(id) },
    async put(v) { await open; if (idb) await tx('readwrite', s => s.put(v)); else mem.set(v.id, clone(v)) },
    async del(id) { await open; if (idb) await tx('readwrite', s => s.delete(id)); else mem.delete(id) }
  };
  const pipe = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
  const pack = async o => bytesB64(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('gzip')));
  const unpack = async s => JSON.parse(new TextDecoder().decode(await pipe(b64bytes(s), new DecompressionStream('gzip'))));
  const SZ = 180000, base = () => 'data/users/' + me;
  const set = s => { state = s; onState(s) };

  // les photos vont dans l'espace de fichiers, le projet synchronisé ne garde que leur identifiant
  async function strip(P) {
    const c = { ...P, imgs: {} };
    for (const [k, g] of Object.entries(P.imgs || {})) {
      if (!g.as && CAP.assets && g.src) try { g.as = (await CAP.assets.upload(new Blob([b64bytes(g.src.split(',')[1])], { type: 'image/jpeg' }))).id } catch { }
      c.imgs[k] = { w: g.w, h: g.h, as: g.as || null, ...(g.f ? { f: g.f } : {}), ...(g.cx ? { cx: g.cx, cy: g.cy } : {}) };
    } return c;
  }
  async function writeDoc(root, P, meta) {
    const rev = uid(), s = await pack(await strip(P)), n = Math.ceil(s.length / SZ), d = CAP.db.doc(root), old = await d.get();
    for (let i = 0; i < n; i++) await d.collection('c').doc(rev + '-' + i).set({ s: s.slice(i * SZ, (i + 1) * SZ) });
    await d.set({ name: P.name, updated: P.updated, rev, n, thumb: P.thumb || '', ...(P.vv ? { vv: P.vv } : {}), ...(P.ch ? { ch: P.ch } : {}), ...meta });
    const o = old.exists && old.data(); if (o) for (let i = 0; i < o.n; i++) d.collection('c').doc(o.rev + '-' + i).delete().catch(() => { });
    return rev;
  }
  async function readDoc(root) {
    const d = CAP.db.doc(root), m = (await d.get()).data(); if (!m) return null;
    let s = ''; for (let i = 0; i < m.n; i++) { const c = await d.collection('c').doc(m.rev + '-' + i).get(); if (!c.exists) throw new Error('incomplet'); s += c.data().s }
    return { P: await unpack(s), rev: m.rev };
  }
  // versions : chaque appareil compte ses enregistrements, ce qui dit si une copie descend d'une autre
  let dev; try { dev = localStorage.getItem('eq-dev'); if (!dev) localStorage.setItem('eq-dev', dev = uid()) } catch { } dev ||= uid();
  const cmp = (a, b) => { if (!a || !b) return null; let x = false, y = false; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (a[k] || 0) - (b[k] || 0); if (d > 0) x = true; if (d < 0) y = true } return x && y ? 'div' : x ? 'plus' : y ? 'moins' : 'egal' };
  const seen = {}, TAG = ' (copie de cet appareil)', forkName = n => n.includes(TAG) ? n : n + TAG;
  async function fork(r) { const nid = uid(), P = { ...clone(r.data), id: nid, name: forkName(r.name) }; await L.put({ ...r, id: nid, name: P.name, data: P, rev: null, dirty: true }); return nid }
  // « Mon catalogue » n'est jamais mis en double : les deux versions sont réunies, meuble par meuble (catperso.js)
  async function unite(id, r) { const c = await readDoc(base() + '/' + id); if (!c) return null; const v = { ...r.data.vv }; for (const k in c.P.vv || {}) v[k] = Math.max(v[k] || 0, c.P.vv[k]); const D = { ...Cat.unir(r.data, c.P), vv: v, updated: Math.max(+new Date(r.data.updated) || 0, +new Date(c.P.updated) || 0) }; await L.put(rec(id, D, true, c.rev)); return D }
  const rec = (id, c, dirty = false, rev = null) => ({ id, name: c.name, updated: c.updated, thumb: c.thumb, data: c, rev, dirty });
  async function pull(id, r) {                                                    // copie du compte -> appareil
    const c = await readDoc(base() + '/' + id); if (!c) return null; for (const k in c.P.imgs || {}) if (r?.data.imgs?.[k]?.src) c.P.imgs[k].src = r.data.imgs[k].src; if (r) await Hist.keep(r.data, 'Avant réception d’un autre appareil'); await L.put(rec(id, c.P, false, c.rev)); seen[id] = c.P.updated; return c.P;
  }
  async function check(id) {                                                      // deux appareils ont pu écrire en même temps
    if (!CAP.db || !me || busy) return; const r = await L.get(id); if (!r || r.dirty) return; const m = await CAP.db.doc(base() + '/' + id).get(); if (!m.exists || m.metadata.fromCache || m.data().rev === r.rev) return; if (id === LIBID) { await unite(id, r); return push(id) }
    const c = cmp(r.data.vv, m.data().vv); if (c === 'plus') { await L.put({ ...r, rev: m.data().rev, dirty: true }); return push(id) }
    if (c === 'div') { const nid = await fork(r); await pull(id, r); window.onConflict?.(id, nid); return push(nid) } return 'nouveau';
  }
  let busy = null; const again = new Set();
  async function push(id) {                                                       // envoie la copie locale vers le compte
    if (!CAP.db || !me) return;
    if (busy) { again.add(id); return busy }
    set('envoi');
    busy = (async () => {
      const r = await L.get(id); if (!r || !r.dirty) return;
      const cur = await CAP.db.doc(base() + '/' + id).get();
      if (cur.metadata.fromCache) throw new Error('hors ligne');
      if (id === LIBID && cur.exists && cur.data().rev !== r.rev && await unite(id, r)) { again.add(id); return } const stamp = r.updated;
      const rel = cur.exists && cur.data().rev !== r.rev ? cmp(r.data.vv, cur.data().vv) || 'div' : 'plus'; if (rel === 'moins' || rel === 'egal') { await pull(id, r); window.onNewer?.(id); return }
      if (rel === 'div') {                              // modifié ailleurs : on garde les deux
        const nid = await fork(r); await pull(id, r); window.onConflict?.(id, nid); again.add(nid); return;
      }
      const rev = await writeDoc(base() + '/' + id, r.data), now = await L.get(id);
      if (now) await L.put({ ...now, data: { ...now.data, imgs: mergeAs(now.data.imgs, r.data.imgs) }, rev, dirty: now.updated !== stamp });
      else await CAP.db.doc(base() + '/' + id).delete(); setTimeout(() => check(id).catch(() => { }), 5000);
    })();
    try { await busy; set('ok') } catch (e) { set(e?.code === 'quota_exceeded' ? 'plein' : 'attente') }
    busy = null; if (again.size && state === 'ok') { const [a] = again; again.delete(a); return push(a) } again.clear();
  }
  const mergeAs = (a = {}, b = {}) => { for (const k in a) if (b[k]?.as) a[k].as = b[k].as; return a };
  return {
    get state() { return state }, set onState(f) { onState = f }, get cloud() { return !!(CAP.db && me) },
    async connect(userId) { me = userId; if (this.cloud) { set('ok'); for (const r of await L.all()) if (r.dirty) await push(r.id) } },
    async list() {
      const loc = await L.all(), out = new Map(loc.map(r => [r.id, { id: r.id, name: r.name, updated: r.updated, thumb: r.thumb, ch: r.data?.ch }]));
      if (this.cloud) try {
        const q = await CAP.db.collection(base()).get(), seen = new Set();
        q.docs.forEach(d => { const m = d.data(); if (!m.rev) return; seen.add(d.id); const l = out.get(d.id); if (!l || l.updated < m.updated) out.set(d.id, { id: d.id, name: m.name, updated: m.updated, thumb: m.thumb, ch: m.ch }) });
        if (!q.metadata.fromCache) for (const r of loc) if (r.rev && !r.dirty && !seen.has(r.id)) { out.delete(r.id); await L.del(r.id) }
      } catch { }
      return [...out.values()].sort((a, b) => b.updated - a.updated);
    },
    async load(id) {
      const r = await L.get(id);
      if (this.cloud && !(r && r.dirty)) try {
        const m = await CAP.db.doc(base() + '/' + id).get();
        if (m.exists && m.data().rev !== r?.rev) { if (r && id === LIBID) { const D = await unite(id, r); if (D) { setTimeout(() => push(id), 500); return D } } const c = r && cmp(r.data.vv, m.data().vv); if (c === 'plus') { await L.put({ ...r, rev: m.data().rev, dirty: true }); setTimeout(() => push(id), 500) } else { if (c === 'div') { const nid = await fork(r); setTimeout(() => push(nid), 500); toast('Ce projet a été modifié sur deux appareils. Les deux versions sont dans vos projets.', 8000) } const p = await pull(id, r); if (p) return p } }
      } catch (e) { if (!r) throw e }
      if (r) seen[id] = r.updated; return r?.data || null;
    },
    cmp, check, versions: id => Hist.list(id), version: (id, t) => Hist.get(id, t), keepVersion: (P, n) => Hist.keep(P, n, true), dropVersion: (id, t) => Hist.drop(id, t), seen: (id, t) => seen[id] = t,
    async raw(id) { return L.get(id) }, async all() { return L.all() }, async put(P) { const r = await L.get(P.id); if (r) await Hist.keep(r.data, 'Avant import'); await L.put(rec(P.id, clone(P), true, r?.rev || null)); seen[P.id] = P.updated },
    async save(P) { const r = await L.get(P.id); if (r) mergeAs(P.imgs, r.data.imgs); if (r) await Hist.auto(r, seen[P.id] !== undefined && r.updated !== seen[P.id]); P.vv = { ...(r?.data.vv || {}), ...(P.vv || {}) }; P.vv[dev] = Math.max(r?.data.vv?.[dev] || 0, P.vv[dev] || 0) + 1; seen[P.id] = P.updated; await L.put({ id: P.id, name: P.name, updated: P.updated, thumb: P.thumb, data: clone(P), rev: r?.rev || null, dirty: true }) },
    push,
    async remove(id) {
      if (busy) await busy.catch(() => { });
      await L.del(id); await Hist.wipe(id);
      if (this.cloud) { const d = CAP.db.doc(base() + '/' + id), m = (await d.get()).data(); await d.delete(); if (m) for (let i = 0; i < m.n; i++) await d.collection('c').doc(m.rev + '-' + i).delete() }
    },
    async share(P) { await writeDoc('shared/' + P.id, P, {}) },
    async unshare(id) { const d = CAP.db.doc('shared/' + id), m = (await d.get()).data(); await d.delete(); if (m) for (let i = 0; i < m.n; i++) await d.collection('c').doc(m.rev + '-' + i).delete() },
    async isShared(id) { return (await CAP.db.doc('shared/' + id).get()).exists },
    async sharedList() { if (!CAP.db) return []; try { return (await CAP.db.collection('shared').get()).docs.map(d => ({ id: d.id, ...d.data() })) } catch { return [] } },
    async loadShared(id) { return (await readDoc('shared/' + id))?.P }
  };
})();
