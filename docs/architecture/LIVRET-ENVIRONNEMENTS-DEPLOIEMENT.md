# Livret transverse — environnements et déploiement

**Version :** 0.1 — 01/01/2027  
**Statut :** préconisation Tech Lead documentée ; infrastructure cible non provisionnée ; qualification et budget à valider avant engagement.  
**Périmètre :** portefeuille BA Banking Assistant ; application proportionnée aux besoins de chaque produit, exceptions motivées dans un ADR/DCT.

## 1. Objet et principes

Référentiel unique pour la gestion des environnements, la promotion des versions, les preuves de qualification, les responsabilités et l'exploitation. Ce livret complète la [Bible d'architecture](BIBLE-ARCHITECTURE-CIBLE-2027.md) et la [roadmap technique](ROADMAP-TECHNIQUE-2027.md). GitHub est la source de vérité ; Atlas a vocation à rendre ce livret consultable selon la [gouvernance documentaire](ATLAS-GOVERNANCE-DOCUMENTS.md), sans source concurrente. La synchronisation Atlas est une cible, non un service déclaré opérationnel.

Cinq environnements logiques ne signifient pas cinq serveurs. Mutualiser les ressources sans mutualiser les identités, secrets, bases, droits et données entre environnements. Minimiser les coûts et la surface d'attaque ; aucun achat, installation distante ou déploiement en production n'est autorisé par le présent document.

## 2. Matrice de référence

| Environnement | Finalité | Données | Déclenchement et contrôle |
|---|---|---|---|
| DEV | Développer, déboguer et tester localement | Synthétiques | Développeur ; tests rapides |
| INT | Intégration continue et contrôles automatiques | Fixtures, services jetables | Branche/PR ; build, tests, audit, preuves CI |
| REC | Recette métier indépendante et qualification Sentinelle | Synthétiques ou jeux anonymisés validés ; jamais une copie brute PROD | Déploiement d'un candidat identifié ; scénarios métier et non-régression |
| PREPROD | Répétition du déploiement, reprise, performance et sécurité | Synthétiques représentatives, configuration proche PROD sans secrets ou données PROD | Après qualification REC ; vérification rollback et configuration |
| PROD | Exploitation réelle | Données autorisées selon classification et contrat | Autorisation explicite, preuve de promotion, surveillance et retour arrière |

Les environnements CI éphémères ne constituent pas une recette persistante. L'inventaire réel est maintenu par projet ; aucune colonne n'est déclarée opérationnelle sans preuve.

## 3. Topologie cible proportionnée

- DEV : poste/environnement local ; INT : GitHub Actions et runners isolés.
- REC + PREPROD : premier VPS mutualisé proposé, avec isolation par projet et environnement (réseaux, comptes de service, volumes/bases, secrets, autorisations, quotas). PREPROD est séparée logiquement de REC ; si la criticité le justifie, séparation physique.
- PROD : second VPS indépendant proposé comme point de départ ; dimensionnement, sauvegardes, sécurité, disponibilité et coût à valider. Un serveur unique ne fournit pas de haute disponibilité ; prévoir redondance selon les exigences du produit.
- Applications statiques (MODELION S0) : hébergement des artefacts statiques possible sans base ou backend. Ne pas imposer Docker ou une instance dédiée si inutile.
- Services applicatifs : Docker et orchestration simple adaptés au besoin ; Traefik proposé pour routage HTTPS. Noms DNS à définir après décision d'hébergement. Pas de Kubernetes systématique.
- Infrastructure as Code, configurations versionnées sans secrets, paramètres et credentials isolés. Sauvegardes chiffrées, restauration testée, seuils et rétention définis par produit.

## 4. Chaîne de promotion et exigences de preuve

1. DEV → INT : branche de travail, PR, compilation reproductible, tests unitaires/integration/contrats, audit des dépendances ; refus en cas de contrôle bloquant.
2. INT → REC : construire un artefact identifiable (commit + digest ou version), publier dans un registre autorisé, déployer ce même artefact, paramètres externes ; recette métier et Sentinelle.
3. REC → PREPROD : qualification indépendante du candidat, anomalies bloquantes résolues, preuves conservées ; smoke tests, sécurité, charge adaptée, restauration et rollback.
4. PREPROD → PROD : décision explicite de mise en production, autorisation métier et technique, fenêtre de déploiement, contrôle des paramètres/secrets/données, sauvegarde si applicable ; smoke tests, surveillance.
5. Retour arrière : artefact précédent vérifié, stratégie compatible avec les changements de schéma (ne pas promettre un rollback destructeur), décision et incident documentés. Les migrations sont un changement séparé à tester et autoriser.

Ne jamais reconstruire silencieusement le candidat entre environnements ; identifier aussi la configuration et les migrations. Les exceptions techniques (ex. paramétrage frontend à la compilation) exigent ADR, reconstruction traçable et nouvelle qualification. Fusion et publication ne sont pas synonymes : aucune fusion avant qualification, aucun déploiement réel sans autorisation. Les droits d'approbation et protections GitHub seront vérifiés selon les possibilités du dépôt et du plan avant configuration.

## 5. Rôles et outils

| Composant | Rôle cible |
|---|---|
| GitHub | Code, PR, CI/CD, versions et preuves |
| CITADEL | Identités et habilitations applicatives ; séparation des tenants et environnements lorsque requis |
| Maestro | Orchestration de workflows autorisés, reprise et contrôle des tâches |
| Sentinelle | Qualification indépendante, verdict, anomalies et preuve liée au commit/artefact |
| Éclaireur | Scénarios de recette et automatisation navigateur/mobile |
| Architecte / Tech Lead | ADR, DCT, standards, exceptions et risques |
| Atlas | Inventaire, consultation documentaire, supervision et historique |
| BA Banking Assistant | Registre des projets, exigences, PBI, tests, anomalies, qualifications |
| OpenTelemetry | Traces, métriques et journaux sans données sensibles |
| Product Owner | Arbitrages métier, dépenses, feu vert de mise en production |

Ces rôles sont cibles ; leur intégration réelle est conditionnée aux interfaces effectivement livrées et qualifiées. Sentinelle ne reçoit pas de verdict fictif au titre d'une CI verte.

## 6. Inventaire initial vérifié — MODELION

Au 01/01/2027, [PR #1](https://github.com/nicolasschirmer-lab/modelion/pull/1) en brouillon, [CI du candidat](https://github.com/nicolasschirmer-lab/modelion/actions/runs/53076515413) réussie. DEV (moteur + console Angular et tests locaux) et INT (CI, PostgreSQL jetable, Chromium) opérationnels pour le candidat observé. REC, PREPROD, PROD : **à créer**, aucun déploiement réel. Le [rapport de qualification](../qa/modelion-foundation-2027-01-01.md) distingue les preuves techniques de la qualification indépendante encore requise.

Pour chaque projet, enregistrer : environnement, état constaté, URL d'accès si autorisée, artefact/commit/digest, configuration versionnée, propriétaire, données autorisées, preuve du dernier déploiement, dernier verdict Sentinelle, risques et procédure de rollback. Ne pas déduire l'état des 18 autres projets de celui de MODELION.

## 7. Roadmap de réalisation

Rattachement aux références existantes RT-014 (CI/CD, Docker, observabilité), ARCH-2027-012 (IaC), RT-006 (qualification Sentinelle), RT-010 (identités/isolation), ARCH-2027-008 (FinOps), RT-009 (supervision Atlas). Pas de création de PBI doublons.

- Lot A : inventaire vérifié des projets, matrice des besoins, modèles de pipeline et preuves ; aucune dépense.
- Lot B : choix d'hébergement et dimensionnement, budget et risques ; solliciter l'accord du PO avant souscription.
- Lot C : pilote MODELION statique en REC puis PREPROD, qualification, rollback et journal d'artefacts ; validation du pilote avant extension.
- Lot D : services avec base et IAM, tests d'isolation, sauvegardes et restauration ; généralisation progressive.
- Lot E : production indépendante par criticité après décisions, contrôles et autorisation spécifiques ; supervision, FinOps, procédure d'incident.

## 8. Critères d'acceptation transverses

Inventaire sans statut inventé ; environnement reproductible ; secrets et accès séparés ; artefact traçable et identique ; tests et preuves consultables ; qualification indépendante ; incidents et rollback testés ; coûts plafonnés et autorisés ; production bloquée par défaut. Révision du livret lors de chaque ADR significatif, changement de topologie ou de politique de qualification. Verser les historiques dans Atlas selon la politique d'archivage.
