#!/bin/bash
# Construit l'application Android à partir des fichiers web. Usage : build.sh dossier_web three.min.js dossier_polices clé.keystore
# Le mot de passe de la clé est lu dans cle.mdp, à côté de la clé, ou dans le fichier nommé par EQUERRE_MDP. Ni la clé ni ce fichier ne vont dans le dépôt.
set -e; cd "$(dirname "$0")"; W=$1; T=$2; F=$3; K=$4; J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out; mkdir -p out/assets/www out/cls; cp -r "$W"/{index.html,css,js} out/assets/www/; for a in commun suivi stock releve; do mkdir -p out/assets/www/$a; for d in index.html css js lien.js atelier.js; do [ ! -e "$W/../$a/$d" ] || cp -r "$W/../$a/$d" out/assets/www/$a/; done; done
cp "$T" out/assets/www/js/three.min.js; cp -r "$F" out/assets/www/polices
sed -i 's#https://fonts.googleapis.com/[^"]*#polices/polices.css#; /preconnect/d' out/assets/www/index.html
sed -i 's#https://fonts.googleapis.com/[^"]*#../polices/polices.css#; /preconnect/d' out/assets/www/{suivi,stock,releve}/index.html
sed -i "s#https://cdnjs[^']*#js/three.min.js#" out/assets/www/js/view3d.js
javac -encoding UTF-8 -nowarn -source 8 -target 8 -bootclasspath $J -d out/cls src/fr/equerre/app/*.java
dalvik-exchange --dex --min-sdk-version=26 --output=out/classes.dex out/cls
aapt package -f -M AndroidManifest.xml -S res -A out/assets -I $J -0 arsc -F out/a.apk
(cd out && aapt add a.apk classes.dex >/dev/null); zipalign -f -p 4 out/a.apk out/b.apk
apksigner sign --ks "$K" --ks-pass "file:${EQUERRE_MDP:-$(dirname "$K")/cle.mdp}" --out out/equerre.apk out/b.apk; apksigner verify -v out/equerre.apk; aapt dump badging out/equerre.apk | head -12
