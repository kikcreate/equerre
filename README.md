# Équerre

Application de dessin et de mobilier sur mesure, pour tablette Android et stylet : croquis, plan de pièce, meubles en 3D, plans de fabrication. Elle réunit aussi le suivi de chantier, le stock et le relevé de cotes sur place. Elle fonctionne sans réseau.

## Installer

1. Sur la tablette, ouvrez la page [Releases](https://github.com/kikcreate/equerre/releases/latest) de ce dépôt.
2. Touchez le fichier `Equerre-….apk`, puis ouvrez-le une fois téléchargé.
3. Android demande d'autoriser le navigateur à installer des applications : acceptez, puis touchez Installer.

## Mises à jour

L'application cherche une nouvelle version ici quand elle s'ouvre, au plus toutes les six heures, et la propose. Rien ne s'installe sans confirmation. Le fichier est refusé s'il n'est pas signé avec la même clé que l'application installée. Les projets restent sur l'appareil.

Ne désinstallez pas l'application pour la mettre à jour : cela effacerait les projets.

## Contenu

- `equerre/` : application principale, HTML et JavaScript sans étape de construction
- `suivi/`, `stock/`, `releve/` : les trois autres applications, ouvertes depuis Équerre
- `commun/` : lien entre les quatre applications
- `equerre/android/` : enveloppe Android et `build.sh`

Une nouvelle version porte l'étiquette `vN` et contient un fichier `Equerre-N.apk`, où N est le `versionCode`. La clé de signature et son mot de passe ne sont pas dans ce dépôt.

## Éléments d'autres auteurs

- three.js, licence MIT
- Polices Barlow et Barlow Semi Condensed, SIL Open Font License 1.1 (`equerre/android/polices/OFL.txt`)
