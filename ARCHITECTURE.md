# Architecture générale et contrat d'extension

## Principes

Le routeur hash dans src/app.js instancie un module à partir de la route. Chaque module exporte render(ctx, tab) (HTML) et bind(ctx, tab) (événements). Tous les modules utilisent un unique workspace. Chaque modification est validée via ctx.commit(message), qui persiste localement puis rafraîchit l'écran, sans couplage direct entre modules. ctx.project pointe vers le projet sélectionné.

## Flux fonctionnel

```mermaid
flowchart LR
  A[EDB et ateliers] --> B[Exigences et règles]
  B --> C[Modèle UML / BPMN]
  C --> D[Spécifications et user stories]
  D --> E[Catalogue de règles]
  B --> F[Cas de recette]
  C --> F
  E --> F
  F --> G[Matrice de traçabilité]
  H[Boîte à outils] --> A
  H --> C
  H --> F
```

La boîte à outils reste indépendante et aide chaque phase. Les liens exigence → test reposent sur ref. Les branches du processus portent RG-ID-N lors de l'import dans le catalogue et de la génération directe des cas de décision. Les cas générés depuis le catalogue utilisent la référence exacte. Règle de gestion ou test généré est un brouillon à vérifier.

## Modèle de données JSON

Workspace v1 : { version: 1, activeProject: string|null, projects: Project[] }.
Project : {id, name, client, domain, createdAt, workshop, requirements[], model, tests[], tasks[]}.
workshop : {domain, subject, participants, objectives, context, scope, constraints, questionnaire, expression}.
requirements[] : {id, ref, type, text, priority}.
model : {kind: 'BPMN'|'UML', title, source}. Source = lignes ID | type | libellé | acteur | sorties.
tests[] : {id, idTest, ref, scenario, preconditions, steps, expected, actual, status}.
tasks[] : {id, title, due, status}.
Les identifiants sont stables à l'intérieur du workspace. Les exports utilisent des formats ouverts JSON, Markdown, CSV, Mermaid et XML BPMN.

## Créer un sous-module

1. Créer src/modules/nouveau.js et implémenter render/bind.
2. Importer le module dans src/app.js et ajouter la route.
3. Ajouter un lien de navigation dans index.html.
4. Si nécessaire, faire évoluer le schéma versionné et tester la migration dans src/core/store.js.
5. Ajouter les nouveaux fichiers au service worker et incrémenter CACHE à chaque déploiement.
6. Écrire des tests unitaires des fonctions pures et vérifier l'affichage mobile.

## Trajectoire future

- Éditeur graphique BPMN 2.0/UML plus complet (BPMN-DI, lanes, participants, imports, validations).
- Moteur de règles plus structuré : conditions, priorités, sources, version et approbation.
- Connecteur IA sécurisé via un backend avec authentification, contrôle des données et gestion des clés, si nécessaire.
- Authentification, contrôle d'accès, chiffrement, audit et stockage serveur avant usage en entreprise.
- Génération DOCX/XLSX et exigences de conformité spécifiques après qualification.

## État réel de l'entrée V3 (audit 31/12/2026)
Le contrat décrit ci-dessus concerne les modules historiques non raccordés à l'entrée publique actuelle. index.html charge app.js et editor.js ; la clé de stockage active est ba-v2 ({projects,active}), et le diagramme utilise une clé séparée par projet. L'incrément Sentinelle ajoute un backlog optionnel sur chaque projet, conserve docs et identifiants, et calcule les décisions documentaires à la demande via src/core/pilotage.js. L'interface pilotage-ui.js n'utilise pas le store historique. Une convergence des deux modèles reste à concevoir et tester sans perte de données.

## Registre multiprojet — contrat de provenance R84 (candidat REC)
Les sources GitHub restent limitées aux dépôts explicitement autorisés sous nicolasschirmer-lab et aux liens de fichiers/commits figés par SHA-40, tickets/PR et preuves Actions. REGULA, MERCURE et FACTELIA sont ajoutés à l'allowlist après vérification de leurs documents sources. Le champ optionnel roadmapLabel conserve les phases textuelles (R0, S0, S1-S2, transverse) sans modifier le type entier du champ roadmapSprint. Validateurs JS et SQLite alignés sur ces formes; synchronisation préserve roadmapLabel. Voir docs/qa/portfolio-registry-84-rec.md. Aucun déploiement ni qualification indépendante implicite.

## Proposition — classification multiprojet des exigences (02/01/2027)
Le module legacy conserve ses références EXG/RG/CA/DEC/ACT, mais la cible INGENELION expose EXM/EXF/EXNF/EXT/EXR et identifiants stables, projections EDB/SFG/SFD/STG/STD et traçabilité ; aucune API ni migration n'est activée par cet addendum.
Voir [roadmap et dossier de conception candidats](docs/architecture/EDB-CLASSIFICATION-ROADMAP.md). Aucun changement de code, fusion, qualification ou déploiement.
