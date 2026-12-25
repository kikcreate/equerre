# Équerre

Application de dessin et de mobilier sur mesure, pour tablette Android et stylet : croquis, plan de pièce, meubles en 3D, plans de fabrication. Elle réunit aussi le suivi de chantier, le stock et le relevé de cotes sur place. Elle fonctionne sans réseau.

## Installer

1. Sur la tablette, ouvrez le dossier [publication](https://github.com/kikcreate/equerre/tree/main/publication) de ce dépôt.
2. Touchez le fichier `Equerre-….apk`, puis le bouton de téléchargement, et ouvrez-le une fois téléchargé.
3. Android demande d'autoriser le navigateur à installer des applications : acceptez, puis touchez Installer.

## Mises à jour

L'application cherche une nouvelle version ici quand elle s'ouvre, au plus toutes les six heures, et la propose. Rien ne s'installe sans confirmation. Le fichier est refusé s'il n'est pas signé avec la même clé que l'application installée. Les projets restent sur l'appareil.

Ne désinstallez pas l'application pour la mettre à jour : cela effacerait les projets.

## Contenu

- `equerre/` : application principale, HTML et JavaScript sans étape de construction
- `suivi/`, `stock/`, `releve/` : les trois autres applications, ouvertes depuis Équerre
- `commun/` : lien entre les quatre applications
- `equerre/android/` : enveloppe Android et `build.sh`
- `publication/` : version proposée aux tablettes, `version.json` (`{"n": 13, "texte": "Nouveautés"}`) et `Equerre-N.apk`, où N est le `versionCode`. Ce qui arrive ici sur `main` est proposé à toutes les tablettes.

`equerre/android/depot.sh` prépare le contenu du dépôt et contrôle l'APK. La clé de signature et son mot de passe ne sont pas dans ce dépôt.

## Éléments d'autres auteurs

- three.js, licence MIT
- Polices Barlow et Barlow Semi Condensed, SIL Open Font License 1.1 (`equerre/android/polices/OFL.txt`)
