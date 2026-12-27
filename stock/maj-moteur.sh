#!/bin/bash
# Recopie le calcul des pièces d'Équerre. Usage : maj-moteur.sh numéro_de_version_d_Équerre ; puis relancer la comparaison des modèles.
set -e; cd "$(dirname "$0")/js/moteur"; E=../../../equerre/js; for f in core furniture assembly joints; do cp $E/$f.js $f.js; done
# phases d'un meuble (etapes.js) : calculs seuls. Bcache, gardé par Équerre dans un autre fichier, est ici sans mémoire.
{ echo "var Bcache = f => build(f);"; cat $E/etapes.js; } > etapes.js; node --check etapes.js
# mécanismes : pièces et quincaillerie. Ces fichiers se chargent sans l'écran d'Équerre ; ELAS (élasticité du bois) vient de plus.js. Un nouveau fichier de mécanismes s'ajoute à MEC.
MEC="pesanteur entrainement mecanismes pedale detecteur ralentir verins tables portes coins van-mecas"
{ grep '^const ELAS = ' $E/plus.js; for f in $MEC; do cat $E/$f.js; echo; done; } | sed '/const h0 = hardware; hardware = Bs/s/Math.round(c \* 10) \/ 10/Math.round(c * 1000) \/ 1000/' > mecanismes.js; node --check mecanismes.js; [ "$(grep -c '^const ELAS = ' mecanismes.js)" = 1 ] || { echo "ELAS introuvable dans plus.js"; exit 1; }
{ echo "// Extrait de catalog.js d'Équerre par maj-moteur.sh : matières ajoutées au catalogue"; echo "const MOTEUR = $1;"; sed -n '/^Object.assign(MATS, {/,/^});/p' $E/catalog.js; echo "// surface d'un contour, de plan.js : les découpes de panneaux s'en servent"; grep '^const area = ' $E/plan.js
  echo "// laqué de couleur libre, de motifs.js"; grep '^Object.setPrototypeOf(MATS, ' $E/motifs.js
  echo "// meubles présents seulement dans le calque « Avant », de phases.js"; echo 'const Ph = (() => {'; grep '^  const oldQ = ' $E/phases.js; echo '  return { old };'; echo '})();'
  # longueur exacte ici : fournitures() arrondit le total du projet, comme Équerre
  echo "// rubans LED des meubles, de decor.js"; echo '(() => {'; grep '^  const CAB = ' $E/decor.js; for x in strips lamps jack wires; do sed -n "/^  function $x(/,/^  }\$/p" $E/decor.js; done; grep '^  function zones(' $E/decor.js; grep '^  const hw = Bs' $E/decor.js | sed 's|Math.ceil(m / 100) / 10|m / 1000|; s|Math.ceil(v\[0\] / 100) / 10|v[0] / 1000|; s|Math.ceil(w / 100) / 10|w / 1000|'; grep '^  const h0 = Jt.hw' $E/decor.js; echo '})();'; } > matieres.js
[ "$(grep -c 'n:' matieres.js)" -gt 0 ] || { echo "Matières introuvables dans catalog.js"; exit 1; }
[ "$(grep -c '^const area = ' matieres.js)" = 1 ] || { echo "Fonction area introuvable dans plan.js"; exit 1; }
for m in 'Object.setPrototypeOf(MATS, ' '  const oldQ = .* old = ' '  function strips(' '  function lamps(' '  function wires(' '  function jack(' '  const CAB = ' '  function zones(' '  const hw = Bs.* m / 1000, ' '  const h0 = Jt.hw'; do [ "$(grep -c "^$m" matieres.js)" = 1 ] || { echo "Introuvable dans Équerre : $m"; exit 1; }; done
node --check matieres.js
