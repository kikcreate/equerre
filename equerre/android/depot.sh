#!/bin/bash
# Prépare dans un clone (ou un dossier vide) ce qui peut être public, avec l'APK de la version courante, puis contrôle.
# Usage : depot.sh dossier "nouveautés, 700 caractères au plus"
# Seuls les chemins nommés ici partent : jamais la clé, son mot de passe, uploads, exemples ni les autres dossiers du projet.
set -e; P="$(cd "$(dirname "$0")/../.." && pwd)"; A=equerre/android; D=$1; T=$2; CLE=7a91a59070f699d7883da9492351dcca0bd939ac1861cb2638881358dd5283d0
stop() { echo "ARRÊT : $1"; exit 1; }
[ -n "$D" ] && [ -n "$T" ] || stop "usage : depot.sh dossier \"nouveautés\""; [ ${#T} -le 700 ] || stop "texte trop long (${#T} caractères)"
N=$(grep -o 'versionCode="[0-9]*"' "$P/$A/AndroidManifest.xml" | tr -dc 0-9); K="$P/equerre/Equerre-$N.apk"; [ -f "$K" ] || stop "$K n'existe pas"
aapt dump badging "$K" 2>/dev/null | grep -q "^package: name='fr.equerre.app' versionCode='$N' " || stop "l'APK n'est pas la version $N"
[ "$(apksigner verify --min-sdk-version 29 --print-certs "$K" 2>/dev/null | grep -o 'certificate SHA-256 digest: .*' | cut -d' ' -f4)" = "$CLE" ] || stop "l'APK n'est pas signée avec la clé d'Équerre"
mkdir -p "$D"; [ -d "$D/.git" ] && git -C "$D" remote get-url origin | grep -qE '[/:]kikcreate/equerre(\.git)?$' || [ -z "$(ls -A "$D")" ] || stop "$D n'est ni vide ni un clone de kikcreate/equerre"
[ ! -d "$D/.git" ] || [ -z "$(git -C "$D" status --porcelain)" ] || stop "le clone contient des changements non enregistrés"
find "$D" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
for x in equerre/{index.html,css,js} commun/{atelier.js,lien.js} {suivi,stock,releve}/{index.html,css,js} stock/maj-moteur.sh stock/essais $A/{AndroidManifest.xml,build.sh,depot.sh,res,src,polices,three.min.js,README.md}; do mkdir -p "$D/$(dirname $x)"; cp -r "$P/$x" "$D/$x"; done
mv "$D/$A/README.md" "$D/README.md"
mkdir "$D/publication"; cp "$K" "$D/publication/"; python3 -I -c 'import json, sys; print(json.dumps({"n": int(sys.argv[1]), "texte": sys.argv[2]}, ensure_ascii=False))' "$N" "$T" > "$D/publication/version.json"
printf '%s\n' '*.keystore' '*.jks' '*.p12' '*.pem' '*.mdp' '*.apk' '!/publication/Equerre-*.apk' '*.idsig' 'out/' '.env*' 'uploads/' 'home-celine/' > "$D/.gitignore"
cd "$D"; mal=$(find . -path ./.git -prune -o -type f ! -path "./publication/Equerre-$N.apk" \( -iname '*.keystore' -o -iname '*.jks' -o -iname '*.p12' -o -iname '*.pem' -o -iname '*.mdp' -o -iname '*.apk' -o -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.pdf' -o -iname '.env*' \) -print)
txt=$(grep -rIniE '[a-z0-9._%+-]+@(gmail|outlook|hotmail|yahoo|orange|free)\.|ks-pass "?pass:|storepass|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20}|github_pat_' . --exclude-dir=.git --exclude=depot.sh | cut -c1-160 || true)
[ -z "$mal$txt" ] || { echo "À NE PAS PUBLIER :"; echo "$mal"; echo "$txt"; exit 1; }
echo "Dépôt prêt, version $N : $(find . -path ./.git -prune -o -type f -print | wc -l) fichiers, $(du -sh --exclude=.git . | cut -f1)"
