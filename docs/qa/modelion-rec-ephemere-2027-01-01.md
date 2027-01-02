# Sentinelle — recette indépendante MODELION S0.2
Date : 01/01/2027. Candidat MODELION [8477fd29](https://github.com/nicolasschirmer-lab/modelion/commit/8477fd29b5befb71570ec8be00a70b65af1a64ee) ; artefact INT 18375609133, commit de test 1554432e2e22dfd15d7d5d3c199d8a3853c66335, arbre identique au head 8c3d98ac746671ff604b3cbc1d5db1a7eed64678 ; SHA-256 ZIP 5d3ed4d626ba57da0c112d343298cd7f39ed3235a55f3b28b26c7141236f7211, TAR 9c6a61b277e35a3936f0327ee83b2f3c965753d1693bfb8fc1b755d27a21177c.

## Preuves indépendantes
Dépôt Sentinelle, [PR #1](https://github.com/nicolasschirmer-lab/sentinelle/pull/1), commit 52c27f7521687af77317d3f5004ee67665d987a9. [Run push 53078302466](https://github.com/nicolasschirmer-lab/sentinelle/actions/runs/53078302466) et [run PR 53078303904](https://github.com/nicolasschirmer-lab/sentinelle/actions/runs/53078303904) terminés SUCCESS, acquisition inter-dépôt réelle, pas de rebuild MODELION. Contrôle du ZIP, TAR, manifeste et fichiers ; HTTP réel sur loopback 2/2, vérificateur 9/9, Chromium 5/5 sans échec, skip ni flaky. [Archive de preuves 18377027083](https://github.com/nicolasschirmer-lab/sentinelle/actions/runs/53078302466/artifacts/18377027083) récupérée par le connecteur, SHA-256 ZIP 05f5b55baafd8cf05a55b34148b8450a202a50881cedbe12f4f3fad350e0e126 vérifié ; integrity.json PASS, http.json PASS, browser.json 5 expected, 0 unexpected, 0 skipped, 0 flaky.

| Scénario | Verdict |
|---|---|
| SNT-MOD-01 : modèle métier 1:1, DDL, fichier SQL | PASS |
| SNT-MOD-02 : collision de nom, provenance, UQ et référence | PASS |
| SNT-MOD-03 : colonne système refusée, export préservé | PASS |
| SNT-MOD-04 : N:N, clé composite, viewport mobile | PASS |
| SNT-MOD-05 : JSON invalide/surdimensionné, modèle préservé | PASS |

## Décision de périmètre
REC technique éphémère sur artefact exact : **PASS**. Qualification globale / autorisation de fusion ou déploiement : **NON ACCORDÉE**. La CI producteur a déjà exécuté un PostgreSQL réel, mais la campagne indépendante n'exécute pas encore le DDL sur PostgreSQL ; tester aussi la concurrence d'import spécifique. Les quatre anomalies restent ouvertes pour clôture formelle, leur rejeu observable est consigné sans écraser leurs statuts source. Le pilote Sentinelle lui-même reste en PR brouillon, aucun GO automatique. Pas de REC persistante, PREPROD ou PROD, pas de dépense.
Registre rev51 : 19 projets, 440 éléments, références SNT-03/AUD-SENTINELLE-1 et MOD-008 / quatre anomalies enrichies par liens et contrôles observés. Pas de nouveau PBI ni modification de priorités métier.
