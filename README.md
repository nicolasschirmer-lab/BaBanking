# BA Banking Assistant — architecture générale 1.0

Application web autonome, modulaire, responsive et installable en PWA sur Android via Chrome, une fois servie en HTTPS. Pas de dépendance npm, pas de serveur métier, pas de clé API.

## Démarrer en local

Décompressez l'archive. Dans le dossier qui contient index.html :
```bash
python3 -m http.server 8000
```
Ouvrez http://localhost:8000 (ne pas ouvrir en file://, les modules JavaScript ont besoin d'un serveur HTTP).
Tests métier : `npm test` (Node.js 18+).

## Déployer sur GitHub Pages

1. Sauvegardez votre ancien dépôt et exportez les données JSON depuis l'ancienne application.
2. Ouvrez le dépôt existant (Ba-BankiingAssistant). Décompressez l'archive puis transférez **le contenu** à la racine de la branche main : index.html, assets/, src/, service-worker.js, manifest.webmanifest, .nojekyll, documentation et tests. Ne déposez pas l'archive ZIP seule et ne placez pas index.html dans un dossier supplémentaire.
3. Committez les fichiers. Dans Settings → Pages, choisissez Deploy from a branch, main, / (root), Save.
4. Attendez la publication puis ouvrez l'URL de Pages. Si une ancienne version est en cache, fermer les onglets, recharger la page ; exporter avant toute suppression de données/caches.
5. Sur Android, ouvrir l'URL HTTPS dans Chrome puis utiliser Installer (ou Ajouter à l'écran d'accueil). Ce projet est une PWA, pas un APK natif.

## Les quatre modules

| Module | Fonctions disponibles |
|---|---|
| EDB & ateliers | Questionnaire par domaine, expression de besoin, catalogue d'exigences, règles, actions, critères |
| UML / BPMN | Éditeur de processus structuré, diagramme visuel simplifié, export Mermaid, XML BPMN sémantique (sans DI), génération de brouillons de spécifications, règles, user stories et critères |
| Boîte à outils | TAEG indicatif, amortissement avec différé partiel, CSV, affacturage/DSO, trames documentaires |
| Outils de recette | Génération de scénarios à partir des exigences et branches du processus, saisie/édition de tests, suivi des statuts, plan et cahier de recette, matrice de traçabilité |

La gestion transversale organise les projets, les tâches, la persistance locale et les imports/exports. Depuis le tableau de bord, chargez le projet de démonstration « Financement des factures » pour parcourir le flux. Dans le module 2, export BPMN XML = structure sémantique, sans coordonnées BPMN-DI ; il ne s'agit pas d'un éditeur BPMN 2.0 complet ni d'un moteur d'exécution. UML est un diagramme d'activité simplifié, pas une suite UML exhaustive.

## Architecture technique

```text
index.html             Shell / navigation et en-tête
assets/                CSS responsive et icônes PWA
src/app.js             Routeur hash, point d'entrée, cycle rendu
src/core/
  store.js             Workspace, données projet, import v0.2, sauvegarde
  ui.js                Composants HTML et exports
  finance.js           Moteurs de calcul indépendants et testables
  workflow.js          Analyse du modèle, générateurs, tests candidats
src/modules/
  dashboard.js         Accueil, projets, tâches
  edb.js               Module 1
  model.js             Module 2
  toolbox.js           Module 3
  testing.js           Module 4
manifest.webmanifest   Métadonnées PWA
service-worker.js      Cache hors ligne des fichiers de l'application
tests/                 Tests unitaires
docs/                  Architecture et contrat d'intégration
```

Pas de dépendance à un CDN : la PWA utilise les ressources locales après le premier chargement. Les liens relatifs fonctionnent dans un sous-chemin de GitHub Pages.

## Précautions

- Les générateurs sont déterministes, à base de règles et de trames. Ils ne sont pas une intelligence artificielle connectée et ne remplacent pas la validation métier.
- Le TAEG est une estimation mathématique sur échéances mensuelles constantes, déblocage unique, frais initiaux et assurance constante. Il ne couvre pas toutes les règles réglementaires, dates exactes, déblocages multiples ou cas contractuels. Le calcul n'est pas certifié. Aucun contrôle d'usure en temps réel.
- L'amortissement utilise un différé partiel (intérêts payés). L'affacturage utilise des hypothèses simplifiées.
- Storage localStorage par origine et navigateur ; pas de serveur, gestion d'identités, chiffrement applicatif ou synchronisation. Ne saisissez jamais de données personnelles, bancaires réelles ou confidentielles ; utilisez des données fictives. Un effacement du navigateur peut supprimer les données.
- La migration v0.2 conserve les projets, tâches et exigences ; les exigences de l'ancien format, non rattachées, sont regroupées dans « Import v0.2 ». Une sauvegarde JSON est recommandée avant remplacement d'une version.
