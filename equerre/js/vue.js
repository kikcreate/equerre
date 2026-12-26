// La vue reste là où l'utilisateur l'a mise : clavier de la tablette, doigt qui tremble, recadrage du dessin à plat
const Vue = (() => {
  const Z = ['w3', 'msvg', 'psvg'], champ = e => !!e && (e.tagName === 'TEXTAREA' || e.tagName === 'INPUT' && !/^(checkbox|radio|range|color|file|button|submit)$/.test(e.type));
  // ----- clavier : les dessins gardent leur taille, le clavier passe par-dessus -----
  let L = innerWidth, H = innerHeight, on = false; const haut = {};
  const mesure = () => { if (on || innerWidth !== L || innerHeight !== H) return; for (const i of Z) { const h = $('#' + i).clientHeight || $('#' + i).getBoundingClientRect().height; if (h > 2) haut[i] = h } };
  function taille() {
    const k = champ(document.activeElement) && innerWidth === L && innerHeight < H - 120; if (!k) { L = innerWidth; H = innerHeight } if (k === on) return k || mesure(); on = k;
    for (const i of Z) { const e = $('#' + i), s = e.style, v = k && haut[i] && e.getBoundingClientRect().height > 2; s.height = v ? haut[i] + 'px' : ''; s.bottom = v ? 'auto' : '' } if (!k) { for (const i of ['mview', 'pview']) $('#' + i).scrollTop = 0; mesure() }
  }
  addEventListener('focusin', mesure, true); addEventListener('resize', taille);
  // un doigt posé bouge toujours un peu : distance à partir de laquelle c'est un vrai glissé
  const jeu = (e, p) => e.pointerType === 'touch' ? Math.max(p, 10) : p;
  // ----- dessin à plat : gardé tant que le meuble tient dans la place, sous la barre d'outils -----
  // V : vue gardée ; id : ce qui est dessiné ; b : cadre du dessin ; r : place ; haut_ : barre du haut ; f : meuble
  function tient(V, id, b, r, haut_, f) {
    if (!V || V.id !== id || Math.abs(V.w - r.width) > 40 || Math.abs(V.h - r.height) > 60) return false; const x0 = (b.x - V.vb[0]) * V.k, y0 = (b.y - V.vb[1]) * V.k, x1 = x0 + b.w * V.k, y1 = y0 + b.h * V.k, top = mv === 'plat' ? y0 : mv === 'haut' ? -V.vb[1] * V.k : (-f.H - V.vb[1]) * V.k;
    return x0 > -2 && y0 > -2 && x1 < r.width + 2 && y1 < r.height + 2 && top > haut_ - 4 && Math.max((x1 - x0) / r.width, (y1 - y0) / r.height) > .45;
  }
  return { jeu, tient, champ, get clavier() { return on } };
})();
