// Guide : une réponse courte par question, et « Montre-moi » qui ouvre le bon écran et entoure le bouton
IC.guidel = 'M5 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5zM21 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z';
const Guide = (() => {
  // pr : ce qu'il faut avoir sous la main (f meuble, fl assemblage libre, p pièce ou élément choisi, it objet du plan) ; e : bouton à entourer ; d : partie du panneau
  const A = [
    ['Croquis', [
      ['Dessiner au stylet', 'crayon pinceau trait doigt main', 'Dessinez directement avec le stylet. Un doigt déplace la feuille, deux doigts zooment. La pastille règle la taille (glisser de haut en bas) et l’opacité (glisser de côté).', 'croquis', '#puck'],
      ['Afficher tous les outils de dessin', 'barre outils masquer regle symetrie', 'Touchez « Outils », ou posez quatre doigts sur la feuille. Même geste pour les cacher.', 'croquis', '#mini [data-a=bars]'],
      ['Annuler ou rétablir', 'erreur retour arriere', 'Touchez la feuille à deux doigts pour annuler, à trois doigts pour rétablir. Les flèches font la même chose partout dans l’appli.', 'croquis', '#mini [data-a=undo]'],
      ['Dessiner sur une photo', 'image chantier fond', 'Touchez l’appareil photo, choisissez une photo : elle se pose en fond, avec un calque vide au-dessus.', 'croquis', '#mini [data-a=image]'],
      ['Revoir le dessin en vidéo', 'film video partager client', 'Le dessin se refait trait par trait. Choisissez la durée, le format et un titre, puis « Créer la vidéo » pour l’envoyer.', 'croquis', '#mini [data-a=film]']]],
    ['Meubles', [
      ['Créer un meuble', 'modele nouveau catalogue', 'Touchez « Catalogue » et choisissez un modèle. « Assemblage libre » permet de partir de panneaux séparés.', 'meubles', '#mbar [data-x=add]'],
      ['Changer une dimension', 'cote mesure taille largeur hauteur', 'Touchez une cote rouge du dessin et tapez la mesure, ou tirez une poignée bleue. Les autres pièces suivent.', 'meubles', '#mview', { f: 1, v: 'fac' }],
      ['Modifier une seule pièce', 'element etagere porte montant choisir', 'Touchez la pièce dans le dessin ou en 3D. Son panneau s’ouvre à droite, avec sa taille, sa matière et ses découpes.', 'meubles', '#mpanel', { f: 1, p: 1 }],
      ['Étirer dans un sens ou dans l’autre', 'agrandir fleche allonger', 'Choisissez une pièce, touchez « Étirer », puis tirez la flèche du côté à allonger. L’autre côté ne bouge pas.', 'meubles', '[data-ax=stretch]', { fl: 1, p: 1 }],
      ['Découper une pièce', 'decaisse trou encoche passage cable', 'Touchez « Découper », choisissez une forme, puis tracez-la sur la pièce. Vous pouvez ensuite taper ses cotes.', 'meubles', '[data-ax=cut]', { f: 1, v: '3d' }],
      ['Arrondir un angle ou une arête', 'courbe conge chant coin', 'Choisissez la pièce, touchez « Arrondir un angle », puis l’angle à arrondir. Pour le haut ou le bas d’un plateau : « Arrondir les arêtes ».', 'meubles', '[data-cx=coin]', { fl: 1, p: 1 }],
      ['Choisir plusieurs pièces ensemble', 'groupe selection deplacer couleur', 'Touchez « Plusieurs », puis chaque pièce. Elles se déplacent et changent de couleur ensemble.', 'meubles', '[data-ax=multi]', { f: 1, v: '3d' }],
      ['Bloquer une pièce', 'verrou cadenas fixe', 'Choisissez la pièce, puis « Bloquer ». Elle ne bougera plus, même si vous tirez à côté.', 'meubles', '[data-lk]', { f: 1, p: 1, v: '3d' }],
      ['Ajouter mes cotes', 'coter mesurer distance', 'Touchez « Coter », puis deux points. Touchez une cote pour taper sa valeur.', 'meubles', '[data-cf=start]', { f: 1, v: '3d' }],
      ['Choisir la visserie et les équerres', 'vis tourillon lamello assemblage fixation', '« Tout proposer » remplit chaque jonction. Touchez ensuite un point pour changer sa fixation.', 'meubles', 'd:fix', { f: 1 }],
      ['Poser une attache invisible ou démontable', 'clamex tenso cabineo rafix lamello clips innovant cours', 'Dans « Visserie », touchez une jonction : l’appli propose aussi Clamex, Tenso, Cabineo, Rafix ou des clips selon l’épaisseur. « Comment ça marche ? » ouvre la leçon.', 'meubles', 'd:fix', { f: 1 }],
      ['Mettre des pieds réglables', 'verin insert sol niveau', 'Ouvrez « Pieds réglables » : les pieds se placent sous chaque montant, à la hauteur voulue.', 'meubles', 'd:vps', { f: 1 }],
      ['Fixer un meuble au mur', 'cheville suspendre rail equerre placo percer', 'Indiquez votre mur : Équerre propose la pose, les chevilles, le nombre de points et un plan de perçage.', 'meubles', 'd:mur', { f: 1 }],
      ['Éclairer un meuble', 'led ruban spot lumiere fil cable', 'Touchez « Lumières » pour voir l’effet de nuit. Les rubans, les spots et le fil se posent dans la partie du même nom.', 'meubles', '[data-lu=on]', { f: 1, v: '3d' }],
      ['Cacher un ruban LED dans un profilé', 'led guide diffuseur rainure encastre applique angle aluminium', 'Ajoutez un ruban sur une pièce, puis choisissez son profilé. Pour un encastré, « Creuser la rainure » la dessine sur la pièce et sur le plan.', 'meubles', 'd:leds', { f: 1 }],
      ['Mettre un objet ou une personne', 'taille echelle humain vaisselle', 'Touchez « Objets ». Ces repères aident à juger les proportions, sans compter dans le débit.', 'meubles', '[data-tm=add]', { f: 1, v: '3d' }],
      ['Comparer plusieurs versions', 'variante option prix choix client', 'Touchez « Variantes » pour garder la version actuelle et en essayer une autre. L’appli les compare avec leur prix.', 'meubles', '[data-x=vars]', { f: 1 }],
      ['Comprendre les alertes', 'conseil flexion probleme verifier hauteur', 'La pastille en bas de la vue compte les problèmes et les conseils. Touchez-la pour les lire, les corriger ou les ignorer.', 'meubles', '.alr', { f: 1 }],
      ['Dicter une note', 'voix micro parler remarque', 'Touchez « Note dictée », parlez, relisez, enregistrez. Un micro apparaît aussi dans les champs de texte.', 'meubles', '[data-mic=furn]', { f: 1 }]]],
    ['Plan', [
      ['Dessiner la pièce', 'mur dimension forme angle', 'Touchez « Dimensions de la pièce » pour une forme simple, ou « Dessiner » pour tracer les murs.', 'plan', '[data-x=room]', { v: '2d' }],
      ['Ajouter une porte ou une fenêtre', 'ouverture', 'Touchez « Porte ou fenêtre », choisissez le modèle, puis glissez-la sur son mur.', 'plan', '[data-x=open]'],
      ['Placer un meuble ou un objet', 'poser catalogue', 'Touchez « Catalogue » pour un objet ou un modèle, ou « Mes meubles » pour un meuble du projet.', 'plan', '[data-x=obj]'],
      ['Voir la pièce en 3D', 'tourner vue dessous', 'Touchez « 3D ». Glissez à un doigt pour tourner, à deux doigts pour zoomer. On peut passer sous les meubles.', 'plan', '#pbar [data-v="3d"]'],
      ['Montrer l’avant et l’après', 'calque phase travaux', 'Touchez « Calques » : vous pouvez masquer des éléments et comparer deux états de la pièce.', 'plan', '[data-x=cal]'],
      ['Faire une image réaliste', 'rendu client lumiere', 'Touchez « Image réaliste », choisissez la lumière et les matières, puis lancez le calcul.', 'plan', '[data-x=real]']]],
    ['Atelier et client', [
      ['Obtenir le plan de fabrication', 'pdf debit decoupe dxf', 'Touchez « Plan de fabrication » : vues cotées, débit, découpes, perçages et quincaillerie de ce meuble.', 'meubles', '[data-x=fplan]', { f: 1 }],
      ['Obtenir la notice de montage', 'etape monter imprimer telephone', 'Touchez « Notice de montage » : à suivre à l’écran, à imprimer, ou à envoyer sur un téléphone. Débutant ou pro, chacun a son niveau de détail.', 'meubles', '[data-x=notice]', { f: 1 }],
      ['Montrer l’avant et l’après à un client', 'rapport explication changement presentation curseur', 'Dans « Rapport », touchez « Avant / après ». Équerre repère les changements et les explique ; ajoutez vos raisons, puis créez le livret ou la présentation.', 'rapport', '[data-ro=avap]'],
      ['Imprimer des étiquettes', 'numero piece coller', 'Chaque pièce reçoit une étiquette avec son numéro et ses cotes.', 'dossier', '[data-e=etq]'],
      ['Imprimer un gabarit à taille réelle', 'arrondi percage papier echelle', 'Les arrondis, découpes et perçages s’impriment à taille réelle, sur des feuilles à assembler.', 'dossier', '[data-e=gab]'],
      ['Voir la liste de débit et les panneaux', 'optimisation chute', 'Tout est dans « Dossier » : débit, calepinage des panneaux, fournitures et prix.', 'dossier', '#dos'],
      ['Estimer mes heures', 'temps devis duree', 'Le temps est estimé pour chaque meuble. « Reprendre dans le devis » reporte les heures.', 'dossier', '[data-e=tpsr]'],
      ['Faire un devis', 'prix client tva marge', 'Dans « Dossier », saisissez vos prix de fourniture, les heures et la marge, puis « Devis en PDF ».', 'dossier', '[data-e=devis]'],
      ['Composer un rapport avec des images', 'capture page annotation', 'L’appareil photo en haut capture la vue. Placez ensuite les captures dans « Rapport ».', 'rapport', '#rpanel'],
      ['Envoyer le projet', 'partager transmettre fichier', 'Touchez le bouton de partage en haut à droite : PDF, fichier projet ou DXF.', 'croquis', '#send', { bars: 1 }]]]
  ];
  const nrm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' '), ALL = A.flatMap(([g, L]) => L.map(q => ({ g, t: q[0], k: q[1], s: q[2], m: q[3], e: q[4], o: q[5] || {} }))); let ring = null, bub = null, run = 0;
  const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth };
  function prep(q) {
    const o = q.o; if (o.f || o.fl) { if (!P.furn.length && !o.fl) return 'Créez d’abord un meuble : touchez « Catalogue ».'; const f = F0(); if (o.fl && !isA(f)) { const g = P.furn.find(isA); if (!g) return 'Ce bouton apparaît sur un assemblage libre. Créez-en un avec « Catalogue », ou touchez « Décomposer en pièces ».'; cur = g.id } if (cutOn) { cutOn = ''; cutId = null } Tem.sel = null; Fil.stop(); Cf.stop(); selC = []; const F_ = F0(); if (o.v) mv = o.v; else if (o.fl) mv = '3d'; if (o.p) { mv = '3d'; if (isA(F_)) { if (F_.parts.length) selA = [selA.find(i => F_.parts.some(p => p.id === i)) || (F_.parts.find(p => !p.lk) || F_.parts[0]).id]; selE = null } else selE = { f: F_.id, k: Bcache(F_).parts.find(p => p.k && !p.deco)?.k } } else { selA = []; selE = null } }
    if (q.m === 'plan') { Plan.sel = null; if (o.v) pv = o.v } if (q.e.startsWith('d:')) openD[q.e.slice(2)] = true; setMode(q.m); if (o.bars && document.body.classList.contains('zen')) SkUI.act('bars'); return '';
  }
  function target(q) {
    if (q.e.startsWith('d:')) { const e = $(`#mpanel [data-d=${q.e.slice(2)}]`); e?.scrollIntoView({ block: 'start' }); return e } for (const e of $$(q.e)) { if (e.closest('.panel, #dossier') && !e.matches('.panel, #dos')) e.scrollIntoView({ block: 'center' }); else if (e.offsetParent) e.scrollIntoView({ inline: 'nearest', block: 'nearest' }); if (vis(e)) return e } return More.reveal(q.e);
  }
  function show(q, tour) {
    stop(); const why = prep(q), my = ++run; setTimeout(() => {
      if (my !== run) return; const e = why ? $('#mbar [data-x=add]') : target(q); const txt = why || (e ? q.s : q.e === '.alr' ? 'Aucune alerte pour ce meuble : la pastille apparaît en bas de la vue dès qu’il y a quelque chose à vérifier.' : q.e.startsWith('[data-mic') ? 'La dictée n’est pas disponible sur cet appareil. Utilisez le micro de votre clavier dans les champs de texte.' : q.s);
      bub = document.createElement('div'); bub.className = 'gb'; bub.setAttribute('role', 'dialog'); bub.innerHTML = `<b>${esc(q.t)}</b><p>${esc(txt)}</p><div class="row">${tour ? `<span class="gn">${tour.i + 1} sur ${tour.L.length}</span><button class="b" data-g="x">Arrêter</button><button class="b pri" data-g="n">${tour.i + 1 < tour.L.length ? 'Suivant' : 'Terminer'}</button>` : '<button class="b" data-g="l">Retour au guide</button><button class="b pri" data-g="x">Compris</button>'}</div>`; document.body.append(bub);
      bub.onclick = ev => { const k = ev.target.closest('[data-g]')?.dataset.g; if (!k) return; stop(); More.close(); if (k === 'l') box(); if (k === 'n' && tour.i + 1 < tour.L.length) show(tour.L[tour.i + 1], { ...tour, i: tour.i + 1 }) };
      const r = e?.getBoundingClientRect(), W = Math.min(380, innerWidth - 20); bub.style.width = W + 'px'; const h = bub.offsetHeight; if (!r) { bub.style.left = (innerWidth - W) / 2 + 'px'; bub.style.top = '80px'; return }
      const big = r.width > innerWidth * .4 && r.height > innerHeight * .5, x0 = Math.max(4, r.left - 6), y0 = Math.max(4, r.top - 6), x1 = Math.min(innerWidth - 4, r.right + 6), y1 = Math.min(innerHeight - 4, r.bottom + 6); ring = document.createElement('div'); ring.className = 'gr'; Object.assign(ring.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }); document.body.append(ring);
      // place de la bulle : dans l'écran, sans couvrir le bouton entouré ni, si possible, le menu ouvert
      const mx = clamp((x0 + x1) / 2 - W / 2, 10, innerWidth - W - 10), mb = $('.more')?.getBoundingClientRect(), hit = (x, y, r) => Math.max(0, Math.min(x + W, r[2]) - Math.max(x, r[0])) * Math.max(0, Math.min(y + h, r[3]) - Math.max(y, r[1])), sy = clamp((y0 + y1) / 2 - h / 2, 10, innerHeight - h - 10), C = [[mx, y1 + 10], [mx, y0 - h - 10], [x0 - W - 10, sy], [x1 + 10, sy], ...(mb ? [[clamp(mb.left, 10, innerWidth - W - 10), mb.bottom + 10], [clamp(mb.left, 10, innerWidth - W - 10), mb.top - h - 10], [mb.left - W - 10, sy], [mb.right + 10, sy]] : []), [mx, innerHeight - h - 90], [mx, 80]];
      const cost = ([x, y], i) => i + (x < 6 || y < 6 || x + W > innerWidth - 6 || y + h > innerHeight - 6 ? 1e7 : 0) + (big ? 0 : hit(x, y, [x0, y0, x1, y1]) * 20) + (mb ? hit(x, y, [mb.left, mb.top, mb.right, mb.bottom]) * .01 : 0), [x, y] = C.map((c, i) => [cost(c, i), c]).sort((a, b) => a[0] - b[0])[0][1]; bub.style.left = x + 'px'; bub.style.top = y + 'px';
    }, q.o.p || q.e === '.alr' ? 700 : 260);
  }
  function stop() { run++; const on = !!bub; ring?.remove(); bub?.remove(); ring = bub = null; return on }
  const TOUR = ['Dessiner au stylet', 'Afficher tous les outils de dessin', 'Créer un meuble', 'Changer une dimension', 'Comprendre les alertes', 'Voir la pièce en 3D', 'Obtenir le plan de fabrication', 'Voir la liste de débit et les panneaux'];
  const tour = () => { const L = TOUR.map(t => ALL.find(q => q.t === t)).filter(Boolean); show(L[0], { L, i: 0 }) };
  function box(find = '') {
    try { localStorage.setItem('eq-guide', '1') } catch { } const row = q => `<details class="gq"><summary>${esc(q.t)}</summary><p>${esc(q.s)}</p><button class="b pri" data-t="${ALL.indexOf(q)}">${ic('oeil')}Montre-moi</button></details>`;
    dialog('Guide', `<div class="row"><button class="b pri" data-k="tour">${ic('play')}Visite guidée, 8 étapes</button><button class="b" data-k="gest">Gestes et raccourcis</button><button class="b" data-k="cours">${ic('guidel')}Cours : attaches et LED</button></div><label class="f">Que voulez-vous faire ?<input id="gdq" type="search" autocomplete="off" placeholder="arrondir, prix, percer…" value="${esc(find)}"></label><div id="gdl"></div>`, d => {
      const list = () => { const w = nrm($('#gdq', d).value).split(/\s+/).filter(v => v.length > 1), L = w.length ? ALL.map(q => ({ q, n: w.reduce((s, v) => s + (nrm(q.t).includes(v) ? 3 : nrm(q.k).includes(v) ? 2 : nrm(q.s).includes(v) ? 1 : -4), 0) })).filter(q => q.n > 0).sort((a, b) => b.n - a.n).map(q => q.q) : null; $('#gdl', d).innerHTML = L ? L.map(row).join('') || '<p class="hint">Rien trouvé. Essayez un mot plus simple, comme « porte » ou « prix ».</p>' : A.map(([g]) => `<h3 class="h3">${g}</h3>` + ALL.filter(q => q.g === g).map(row).join('')).join('') };
      list(); $('#gdq', d).oninput = list; d.addEventListener('click', e => { const q = e.target.closest('button')?.dataset; if (!q) return; if (q.t !== undefined) { d.close(); show(ALL[+q.t]) } if (q.k === 'tour') { d.close(); tour() } if (q.k === 'gest') { d.close(); help() } if (q.k === 'cours') { d.close(); Cours.open() } });
    });
  }
  // proposé une seule fois
  function first() { try { if (localStorage.getItem('eq-guide')) return; localStorage.setItem('eq-guide', '1') } catch { return } toast('Un guide est dans le menu : il montre où se trouve chaque outil.', 9000, ['Ouvrir', () => box()]) }
  return { box, show, stop, tour, first, ALL, get on() { return !!bub } };
})();
