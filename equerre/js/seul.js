// Un seul projet dans un fichier : l'enregistrer, l'envoyer, puis le rouvrir ici ou sur un autre appareil
IC.disq = 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6';
const Seul = (() => {
  const nom = p => `equerre-projet-${slug(p.name)}-${new Date().toISOString().slice(0, 10)}.json`;
  // id absent : le projet ouvert à l'écran
  async function fichier(id) {
    if (!id || id === P.id) { if (saveT) await saveNow(); id = '' } const src = id ? await Store.load(id) : P; if (!src) return toast('Projet introuvable.'); let perdu = 0; const p = clone(src), n = Object.keys(p.imgs || {}).length;
    const b = await Att.run('Fichier du projet', { k: 'seul', u: n || 1 }, async pas => { await pas(p.name, 0, 1); const o = P; let devis = {}; try { P = p; devis = quoteOut() } finally { P = o; cutList(usedFurn(P)) } const q = await withImgs(p); perdu = Object.values(q.imgs).filter(g => !g.src).length; return new Blob([JSON.stringify({ equerre: 1, projet: q, ...devis })], { type: 'application/json' }) }); if (!b) return;
    boite(p, b, n, perdu);
  }
  const taille = o => o < 1e6 ? fr(Math.max(1, o / 1024)) + ' ko' : fr(o / 1048576, 1) + ' Mo';
  function boite(p, b, n, perdu) {
    const f = nom(p); let F_ = null; try { F_ = new File([b], f, { type: 'application/json' }) } catch { } const env = !window.Natif && F_ && navigator.canShare?.({ files: [F_] });
    dialog('Enregistrer ce projet seul', `<div class="warn ok"><p><b>${esc(p.name)}</b></p><p>${[p.furn.length && `${p.furn.length} meuble${p.furn.length > 1 ? 's' : ''}`, p.room.it.length && `${p.room.it.length} élément${p.room.it.length > 1 ? 's' : ''} dans le plan`, n && `${n} image${n > 1 ? 's' : ''}`, taille(b.size)].filter(Boolean).join(', ')}</p></div>${perdu ? `<div class="warn"><p>${perdu > 1 ? `${perdu} images n’ont pas pu être jointes` : 'Une image n’a pas pu être jointe'}. Vérifiez la connexion, puis recommencez.</p></div>` : ''}<p>Le fichier contient ce projet et rien d’autre. Pour le rouvrir : « Mes projets », puis « Ouvrir un fichier projet ».</p><footer>${env ? '<button class="b" data-k="env">Envoyer</button>' : ''}<button class="b pri" data-k="ok">Enregistrer le fichier</button></footer>`, d => d.addEventListener('click', async e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; if (k === 'env') { try { await navigator.share({ files: [F_], title: p.name }); d.close() } catch (x) { if (x.name !== 'AbortError') toast('L’envoi n’est pas possible ici. Enregistrez le fichier, puis joignez-le à votre message.', 6000) } return } d.close(); saveFile(f, b);
    }));
  }
  // choisir lequel, quand on vient de l'écran des sauvegardes
  async function choix() {
    if (saveT) await saveNow(); const L = await projs(); if (!L.length) return toast('Aucun projet enregistré pour l’instant.');
    dialog('Quel projet enregistrer ?', `<div class="cards">${L.map(p => `<div class="card${p.id === P.id ? ' cur' : ''}"><button data-i="${esc(p.id)}">${okImg(p.thumb) ? `<img src="${p.thumb}" alt="">` : '<span class="ph"></span>'}<b>${esc(p.name)}</b><small>${p.id === P.id ? 'Projet ouvert' : esc(when(p.updated))}</small></button></div>`).join('')}</div>`, d => d.addEventListener('click', e => { const i = e.target.closest('[data-i]')?.dataset.i; if (i) { d.close(); fichier(i) } }));
  }
  // ----- rouvrir : le projet s'ouvre toujours ; s'il existe déjà ici, rien n'est remplacé sans demander -----
  const ouvrir = async (p, m) => { await openP(p); toast(m, 4500) }, charge = async id => { const p = await Store.load(id); if (p) await openP(p) };
  async function recoit(x) {
    const p = cleanP(x), ok = typeof x.id === 'string' && /^[\w-]{3,40}$/.test(x.id); if (saveT) await saveNow(); const o = ok && ((await Store.raw(x.id))?.data || (Store.cloud ? await Store.load(x.id).catch(() => null) : null));
    if (!o) { p.id = uid(); await openP(p); touch(); return toast('Projet ouvert.') }
    const v = x.updated === o.updated ? 'egal' : x.vv && Store.cmp(p.vv, o.vv) || 'div'; if (v === 'egal') { await charge(x.id); return toast('Ce projet est déjà ici, identique au fichier. Le voici.', 4500) }
    if (v === 'plus') { p.id = x.id; if (o.ch && !p.ch) p.ch = o.ch; await Store.put(p); Store.push(p.id); if (P?.id === p.id) { clearTimeout(saveT); saveT = null } await charge(p.id); return toast('Projet mis à jour depuis le fichier. L’état d’avant est dans « Versions ».', 5000) }
    dialog('Ce projet est déjà ici', `<p><b>${esc(o.name)}</b></p><p>Dans l’application : ${esc(when(o.updated))}.<br>Dans le fichier : ${esc(when(p.updated))}.</p><div class="mn big"><button class="b" data-k="deux">${ic('copie')}<span><b>Garder les deux</b><small>Le fichier s’ouvre à côté, comme un nouveau projet.</small></span></button><button class="b" data-k="fic">${ic('undo')}<span><b>Reprendre celui du fichier</b><small>Il remplace le projet d’ici, dont l’état est gardé dans « Versions ».</small></span></button><button class="b" data-k="ici">${ic('dossier')}<span><b>Ouvrir celui de l’application</b><small>Le fichier n’est pas utilisé.</small></span></button></div>`, d => d.addEventListener('click', async e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; d.close(); try { if (k === 'deux') { p.id = uid(); p.name += ' (fichier)'; delete p.vv; await ouvrir(p, 'Projet ouvert à côté du premier.'); touch() } if (k === 'fic') { await charge(await Sauve.remettre(x)); toast('Projet repris depuis le fichier.') } if (k === 'ici') await charge(x.id) } catch (y) { console.error(y); toast('Le projet n’a pas pu s’ouvrir.') }
    }));
  }
  return { fichier, choix, recoit };
})();
