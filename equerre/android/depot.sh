#!/bin/bash
# Copie dans un dossier vide ce qui peut être public, puis contrôle. Usage : depot.sh dossier_de_destination
# Seuls les chemins nommés ici partent : jamais la clé, son mot de passe, les APK, uploads, exemples ni les autres dossiers du projet.
set -e; P="$(cd "$(dirname "$0")/../.." && pwd)"; D=$1; [ -n "$D" ] || { echo "Usage : depot.sh dossier"; exit 1; }; mkdir -p "$D"
find "$D" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
for x in equerre/{index.html,css,js} commun/{atelier.js,lien.js} {suivi,stock,releve}/{index.html,css,js} stock/maj-moteur.sh stock/essais equerre/android/{AndroidManifest.xml,build.sh,depot.sh,res,src,polices,three.min.js,README.md}; do mkdir -p "$D/$(dirname $x)"; cp -r "$P/$x" "$D/$x"; done
mv "$D/equerre/android/README.md" "$D/README.md"
printf '%s\n' '*.keystore' '*.jks' '*.p12' '*.pem' '*.mdp' '*.apk' '*.idsig' 'out/' '.env*' 'uploads/' 'home-celine/' > "$D/.gitignore"
cd "$D"; mal=$(find . -path ./.git -prune -o -type f \( -iname '*.keystore' -o -iname '*.jks' -o -iname '*.p12' -o -iname '*.pem' -o -iname '*.mdp' -o -iname '*.apk' -o -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.pdf' -o -iname '.env*' \) -print)
txt=$(grep -rIniE '[a-z0-9._%+-]+@(gmail|outlook|hotmail|yahoo|orange|free)\.|ks-pass "?pass:|storepass|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20}|github_pat_' . --exclude-dir=.git --exclude=depot.sh | cut -c1-160 || true)
[ -z "$mal$txt" ] || { echo "À NE PAS PUBLIER :"; echo "$mal"; echo "$txt"; exit 1; }
echo "Dépôt prêt : $(find . -path ./.git -prune -o -type f -print | wc -l) fichiers, $(du -sh --exclude=.git . | cut -f1)"
