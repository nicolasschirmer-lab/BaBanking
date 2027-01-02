# CITADEL — Suivi de qualification Sentinelle / portefeuille
Date : 2027-01-01. Qualification candidate, revue indépendante non effectuée.

## Preuves CITADEL
- PR brouillon : https://github.com/nicolasschirmer-lab/citadel/pull/25 ; commit 29df22f8c26fdf784888a1e9b7d74e0d3226a7ed, base migration/backlog, aucun merge.
- CIT-002 (ticket historique #6) : backend HTTP de vivacité, 9 tests de référence puis 14/14 tests locaux (Node 24.24.0). Endpoint métier fermé. CIT-003/004/006 : contributions partielles.
- CI Node PR : https://github.com/nicolasschirmer-lab/citadel/actions/runs/53072376896 — success, étapes npm ci et npm test confirmées.
- CI PostgreSQL PR : https://github.com/nicolasschirmer-lab/citadel/actions/runs/53072376885 — success, démarrage Docker, migration du rôle runtime, test SQL et teardown confirmés. Ne démontre pas l'intégration HTTP/DB ni la sécurité de toutes les fonctions futures.
- Dossier de preuve : https://github.com/nicolasschirmer-lab/citadel/blob/29df22f8c26fdf784888a1e9b7d74e0d3226a7ed/docs/QUALIFICATION-2027-01-01.md ; la mention CI en attente dans ce dossier correspond à son état avant GitHub Actions, complétée par le commentaire de la PR.

## Synchronisation BA
Révision 43 → 44 : 18 projets et 421 éléments préservés (CITADEL : 48 PBI + épic). Pas de clôture. Cinq statuts documentés. Les anciens liens de branche non conformes ont été remplacés par des sources à SHA, sans modifier la signification des autres PBI. Le schéma Python ne supportait pas priorityRank, parent et sprint 0 ; le validateur JS/Python acceptent désormais les sources immuables CITADEL, et vérifient les références parentes, les rangs et le sprint 0. Le registre local candidat est valide par les deux moteurs ; pas de mise à jour d'une base SQLite de production ou d'activation du flux fédéré.

## Non-régression BA
164/164 tests Node et 39/39 tests Python exécutés localement sur la copie du code BA à 6b1efdb9785f5006155ec79f123c67822c51079f avec cet incrément. Le premier lancement Node avait échoué uniquement par absence de deux fichiers web dans la copie partielle ; après récupération des fichiers GitHub exacts, les 164 tests ont réussi. Navigateur E2E et CI distante BA non attestés ici.

## Décision de qualification
GO recette technique limitée (backend et isolation SQL testée). NO-GO fusion, déploiement, accès métier ou annonce de qualification complète. Build Angular et lockfile Angular, OIDC/MFA, autorisations, provisioning et tests de bout en bout restent à réaliser. Revue indépendante Sentinelle exigée ; aucun résultat de revue ni statut d'approbation n'est inventé.
