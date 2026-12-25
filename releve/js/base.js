// Enregistrement dans l'appareil : relevés (texte) et photos (fichiers) séparés, pour que chaque cote s'enregistre aussitôt
const Base = (() => {
  let db = null, secours = { r: new Map(), i: new Map() };
  const pret = new Promise(ok => { try { const q = indexedDB.open('releve', 1); q.onupgradeneeded = () => { q.result.createObjectStore('r', { keyPath: 'id' }); q.result.createObjectStore('i', { keyPath: 'id' }).createIndex('r', 'r') }; q.onsuccess = () => { db = q.result; ok() }; q.onerror = () => ok(); setTimeout(ok, 4000) } catch { ok() } });
  const tx = async (s, m, f, mem) => { await pret; if (!db) return mem(secours[s]); return new Promise((ok, ko) => { const t = db.transaction(s, m), q = f(t.objectStore(s)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error || new Error('écriture refusée')) }) };
  return {
    pret, get durable() { return !!db },
    tous: () => tx('r', 'readonly', s => s.getAll(), m => [...m.values()].map(clone)), lire: id => tx('r', 'readonly', s => s.get(id), m => m.has(id) ? clone(m.get(id)) : undefined),
    ecrire: r => tx('r', 'readwrite', s => s.put(r), m => { m.set(r.id, clone(r)) }), oublier: id => tx('r', 'readwrite', s => s.delete(id), m => { m.delete(id) }),
    photo: id => tx('i', 'readonly', s => s.get(id), m => m.get(id)), garder: i => tx('i', 'readwrite', s => s.put(i), m => { m.set(i.id, i) }), jeter: id => tx('i', 'readwrite', s => s.delete(id), m => { m.delete(id) })
  };
})();
// ---------- photos ----------
const Photos = (() => {
  const urls = new Map();
  // focale équivalente 24x36 lue dans l'EXIF : Équerre s'en sert pour respecter l'échelle dans la photo
  async function focale(file) {
    try {
      const v = new DataView(await file.slice(0, 131072).arrayBuffer()); if (v.getUint16(0) !== 0xffd8) return 0; let p = 2;
      while (p < v.byteLength - 12) { const m = v.getUint16(p), n = v.getUint16(p + 2); if (m === 0xffe1 && v.getUint32(p + 4) === 0x45786966) { const t = p + 10, le = v.getUint16(t) === 0x4949, u2 = o => v.getUint16(t + o, le), u4 = o => v.getUint32(t + o, le), ifd = (o, tag) => { const c = u2(o); for (let i = 0; i < c; i++) { const e = o + 2 + i * 12; if (u2(e) === tag) return e } return 0 }; const x = ifd(u4(4), 0x8769); if (!x) return 0; const f = ifd(u4(x + 8), 0xa405); return f ? u2(f + 8) : 0 } if ((m & 0xff00) !== 0xff00) return 0; p += 2 + n }
    } catch { } return 0;
  }
  const blobDe = (c, q = .86) => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('image')), 'image/jpeg', q));
  async function ajouter(file, r, max = 2200) {
    const F = await focale(file), im = await createImageBitmap(file), k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); im.close();
    const o = { id: uid(), r, blob: await blobDe(c), w: c.width, h: c.height, ...(F ? { f: Math.round(F * Math.hypot(c.width, c.height) / 43.27) } : {}) }; await Base.garder(o); return o;
  }
  async function lire(id) { const p = await Base.photo(id); if (p && !p.blob && p.as) try { const q = await fetch('/_blob/' + encodeURIComponent(p.as)); if (!q.ok) return null; p.blob = await q.blob(); await Base.garder(p) } catch { return null } return p?.blob ? p : null }
  async function url(id) { if (!urls.has(id)) { const p = await lire(id); if (!p) return ''; urls.set(id, URL.createObjectURL(p.blob)) } return urls.get(id) }
  const jeter = async id => { if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id) } await Base.jeter(id) };
  const pret = u => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('image')); i.src = u });
  // image JPEG, annotations comprises
  async function jpeg(id, an = []) {
    const p = await lire(id); if (!p) return null; let blob = p.blob;
    if (an.length) { const im = await pret(await url(id)), c = document.createElement('canvas'); c.width = p.w; c.height = p.h; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.drawImage(await pret('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}">${Annot.svg(an, p)}</svg>`)), 0, 0); blob = await blobDe(c) }
    const b = new Uint8Array(await blob.arrayBuffer()); return { b, w: p.w, h: p.h, f: p.f };
  }
  return { ajouter, url, jeter, jpeg, lire };
})();

// Versions : chaque appareil compte ses enregistrements (r.vv), ce qui dit si une copie descend d'une autre ou si les deux ont changé
const Vers = (() => {
  let dev; try { dev = localStorage.getItem('releve-dev'); if (!dev) localStorage.setItem('releve-dev', dev = uid()) } catch { } dev ||= uid();
  return {
    marque(r) { r.updated = Math.max(Date.now(), (r.updated || 0) + 1); (r.vv ||= {})[dev] = (r.vv[dev] || 0) + 1 },
    cmp(a, b) { if (a.updated === b.updated) return 'egal'; const A = a.vv || {}, B = b.vv || {}; let x = false, y = false; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const d = (A[k] || 0) - (B[k] || 0); if (d > 0) x = true; if (d < 0) y = true } return x && y ? 'div' : x ? 'plus' : y ? 'moins' : a.updated > b.updated ? 'plus' : 'moins' },
    max(a, b) { const v = { ...a.vv }; for (const k in b.vv || {}) v[k] = Math.max(v[k] || 0, b.vv[k]); return v }
  };
})();
// Copie des relevés dans l'espace privé du compte, quand la page y a accès. L'appareil reste la référence : sans réseau, rien ne change.
// Un document par relevé : { u: date de modification, vv: versions, s: relevé compressé, x: supprimé }. Modifié des deux côtés : les deux sont gardés.
const Nuage = (() => {
  let db = null, as = null, me = '', busy = false, encore = false, etat = 'local'; const ecoute = [], pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
  const pack = async o => bytesB64(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('gzip'))), unpack = async s => JSON.parse(new TextDecoder().decode(await pipe(b64bytes(s), new DecompressionStream('gzip'))));
  const supprimes = () => { try { return JSON.parse(localStorage.getItem('releve-sup') || '{}') } catch { return {} } }, photos = r => r.rooms.flatMap(p => p.ph.map(f => f.i));
  const col = () => db.collection(`data/users/${me}/lists/rel`), occupe = () => false; let pris = occupe, remplace = () => { };
  const effacer = async r => { await Base.oublier(r.id); for (const i of photos(r)) await Photos.jeter(i) };
  async function prendre(id, m) { const o = await unpack(m.s); for (const f of o.ph) if (!await Base.photo(f.id)) await Base.garder({ ...f, r: id }); await Base.ecrire(o.r); remplace(id, o.r) }
  async function double(r) { const c = { ...clone(r), id: uid(), name: r.name + ' (copie de cet appareil)', client: r.client ? r.client + ' (copie de cet appareil)' : '' }, M = {}; for (const i of photos(c)) { const p = await Photos.lire(i); if (p) { M[i] = uid(); await Base.garder({ ...p, id: M[i], r: c.id }) } } c.rooms.forEach(p => { p.ph = p.ph.filter(f => M[f.i]); p.ph.forEach(f => f.i = M[f.i]) }); await Base.ecrire(c); return c }
  async function envoyer(r) {
    const ph = []; for (const i of photos(r)) { const p = await Base.photo(i); if (!p) continue; if (!p.as && as && p.blob) { p.as = (await as.upload(p.blob)).id; await Base.garder(p) } ph.push({ id: p.id, w: p.w, h: p.h, ...(p.f ? { f: p.f } : {}), ...(p.as ? { as: p.as } : {}) }) }
    await col().doc(r.id).set({ u: r.updated, vv: r.vv || {}, s: await pack({ r, ph }) });
  }
  async function passe() {
    if (!db) return; if (busy) { encore = true; return } busy = true; etat = 'envoi'; dire();
    try {
      const q = await col().get(); if (q.metadata.fromCache) throw new Error('hors ligne'); const X = supprimes(), D = new Map(q.docs.map(d => [d.id, clone(d.data())]));
      for (const [id, m] of D) {
        const r = await Base.lire(id); if (m.x) { if (!r) continue; if (m.u < r.updated) await envoyer(r); else if (!pris(id)) { await effacer(r); remplace(id, null) } continue }
        if (!r) { if (X[id] >= m.u) await col().doc(id).set({ u: X[id], x: true }); else await prendre(id, m); continue }
        const v = Vers.cmp(r, { updated: m.u, vv: m.vv }); if (v === 'egal') continue; if (v === 'plus') { await envoyer(r); continue } if (pris(id)) continue; if (v === 'div') await envoyer(await double(r)); await prendre(id, m);
      }
      for (const r of await Base.tous()) if (!D.has(r.id)) await envoyer(r); etat = 'ok';
    } catch (e) { console.error(e); etat = e?.code === 'quota_exceeded' ? 'plein' : 'attente' } busy = false; dire(); if (encore) { encore = false; bientotN(500) } else if (etat === 'attente') bientotN(30000)
  }
  let t; const bientotN = (ms = 4000) => { clearTimeout(t); t = setTimeout(passe, ms) }, dire = () => ecoute.forEach(f => f());
  addEventListener('online', () => bientotN(500));
  return {
    get etat() { return etat }, change: f => ecoute.push(f), bientot: () => db && bientotN(), passe, set pris(f) { pris = f }, set remplace(f) { remplace = f }, effacer, supprimes, double,
    supprime(id) { const X = supprimes(); X[id] = Date.now(); try { localStorage.setItem('releve-sup', JSON.stringify(X)) } catch { } bientotN(300) }, unir(m) { const X = supprimes(); for (const i in m || {}) X[i] = Math.max(X[i] || 0, +m[i] || 0); try { localStorage.setItem('releve-sup', JSON.stringify(X)) } catch { } return X },
    async relie(d, u, a) { if (!d || !u) return; db = d; me = u; as = a; await passe(); let un = true; col().onSnapshot(s => { if (un) { un = false; return } if (!s.metadata.fromCache && !busy) bientotN(400) }, () => { etat = 'attente'; dire() }) }
  };
})();
