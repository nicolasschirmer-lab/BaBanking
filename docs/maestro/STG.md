# Maestro — STG — Architecture cible et migration
Version 0.1 — index documentaire provisoire, non qualifié.

Source principale : [MAESTRO-TYPESCRIPT-MIGRATION.md](../architecture/MAESTRO-TYPESCRIPT-MIGRATION.md).

[Gouvernance documentaire](../architecture/MAESTRO-DOCUMENTATION-GOVERNANCE.md).

Les spécifications détaillées restent à consolider et à qualifier. Aucun déploiement opérationnel attesté.

## Sprint 2 — incrément validation API
Les chargeurs navigateur valident les sept réponses API via un module partagé, avant restitution. Les composants autonomes conservent leurs gardes locales; les invariants métier restent dans le moteur. Migration Angular non réalisée.
Preuve : [régression 941](https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52984594860) sur commit 87081ffbe5417206e69bbf508f82064f393fc09d. Recette navigateur et IQC non certifiés lors de cette mise à jour.
