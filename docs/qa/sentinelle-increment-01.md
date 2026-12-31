# Sentinelle — incrément 01 (31/12/2026)

Périmètre : BaBanking uniquement. Référence main 1ac412328d1bb6b3c8954ebe82b86c0778fc0ff3. Baseline : 55/55 Node localement.

## Audit
- L'application réellement chargée utilise index.html, app.js, editor.js et localStorage ba-v2. Les modules EDB/modèle/recette structurés et store.js v1 existent mais ne sont pas raccordés. Ne pas les supprimer ni prétendre les avoir migrés.
- Les modules frottement policy/ledger/queue et recettes sont préservés.
- Le changement de projet de l'éditeur laissait les spécifications et la sélection précédentes visibles.

## Traçabilité
| Ticket | Incrément | Vérification |
|---|---|---|
| SNT-01 | Cartographie du frontend actif ; moteur pur pilotage réutilisable | Audit, tests Node |
| SNT-02 | Backlog par projet, priorité, dépendances, critères, un résultat de test par exigence | Tests Node et E2E |
| SNT-03 | GO documentaire dérivé : périmètre non vide, 100 % terminé et réussi avec preuve, dépendances satisfaites | Tests Node et E2E |
| SNT-04/05 | Correction isolation éditeur et garde de qualification | Tests de régression et capitalisation |
| SNT-06 | Vue portefeuille dans l'onglet Sentinelle | E2E, trois tailles prévues |
| SNT-07 / BA-QUIZ-01 | Création volontaire du pilote ARCANA, sept exigences issues de #4 | Tests Node/E2E |
| BA-QUIZ-02 | Persistance, sélection, export JSON du projet actif | E2E |

Les dépendances proposées et priorité P1 du pilote restent une hypothèse de planification, non validée métier. Le pilote ne développe ni ne qualifie le compagnon QR.
## Limites
- Modes observateur/assistant/autonome, orchestration réelle de campagnes, preuves automatiques, anomalies structurées, édition/suppression d'exigences et import projet restent à faire ; une seule preuve déclarative par exigence. GO documentaire ≠ homologation de production.
- Stockage local navigateur, pas de synchronisation multiutilisateur ni contrôle d'accès. Aucun test de déploiement.
- Sauvegarde existante non reconnue : refuse de démarrer et conserve les données ; aucune réparation destructive automatique.
- Aucune fusion automatique ; qualification de branche après CI, tests anti-régression et revue.
