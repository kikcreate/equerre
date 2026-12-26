// Premier script de Suivi, Stock et Relevé : relie l'appli à l'Atelier (commun/atelier.js, chargé par Équerre)
// quand elle est ouverte dans son cadre. Ouverte seule, l'appli marche comme avant.
// Chaque appli reliée pose window.Atl = { pret, aller, pour, libres, lier, index, sortir, entrer }.
const Lien = (() => {
  let A = null; try { A = parent !== window && parent.Atelier || null } catch { }
  const W = A ? parent : window;
  // les services de la plateforme n'acceptent que des objets nés dans la page principale : on les y recrée
  const conv = v => {
    if (typeof v === 'function') return (...a) => v(...a);
    if (v instanceof Blob) return new W.Blob([v], { type: v.type });
    if (ArrayBuffer.isView(v)) return new W.Uint8Array(v);
    if (Array.isArray(v)) return W.Array.from(v, conv);
    if (v && typeof v === 'object') { const o = new W.Object(); for (const k in v) if (v[k] !== undefined) o[k] = conv(v[k]); return o }
    return v;
  };
  const ref = o => o && typeof o === 'object' && (typeof o.onSnapshot === 'function' || typeof o.collection === 'function' && typeof o.doc === 'function');
  const env = o => ref(o) ? pont(o) : o;
  const pont = o => new Proxy({}, { get(_, k) { if (k === 'then') return undefined; const v = o[k]; return typeof v !== 'function' ? env(v) : (...a) => { const r = v.apply(o, a.map(conv)); return r && typeof r.then === 'function' ? r.then(env) : env(r) } } });
  const claude = !A ? window.claude : W.claude?.use ? { use: async n => { const s = await W.claude.use(n); return s && pont(s) } } : undefined;
  // bouton « mes applis », à placer dans la barre du haut
  const bouton = (c = 'ib') => A ? `<button class="${c}" data-atl aria-label="Mes applis" title="Mes applis"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg></button>` : '';
  document.addEventListener('click', e => { if (A && e.target.closest?.('[data-atl]')) { e.preventDefault(); A.menu() } });
  // ancienne adresse d'une appli : elle marche encore, mais ses données restent à part
  if (!A && window.claude?.use && !window.Natif) addEventListener('DOMContentLoaded', () => { const p = document.createElement('p'); p.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:999;margin:0;padding:10px 14px;border-radius:10px;background:#1d3a5f;color:#fff;font:600 15px/1.35 Barlow,sans-serif;box-shadow:0 4px 18px #0006;display:flex;gap:12px;align-items:center'; p.innerHTML = '<span style="flex:1">Cette appli est maintenant dans Équerre, reliée aux trois autres. <a style="color:#fff" href="https://claude.ai/artifact/MDmKNFr7oLzcubXHA6q9w7">Ouvrir Équerre</a></span><button style="min-height:44px;padding:0 12px;border:1px solid #fff8;border-radius:8px;background:none;color:#fff;font:inherit">Fermer</button>'; p.querySelector('button').onclick = () => p.remove(); document.body.append(p) });
  // micro à côté des champs de texte, quand la dictée d'Équerre est disponible
  if (A) addEventListener('DOMContentLoaded', () => { try { W.Di?.watch(document) } catch { } });
  return { A, claude, bouton };
})();
