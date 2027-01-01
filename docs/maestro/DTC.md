# Maestro — DTC — Architecture et décisions
Version 0.1 — index documentaire provisoire, non qualifié.

Source principale : [MAESTRO-DOCUMENTATION-GOVERNANCE.md](../architecture/MAESTRO-DOCUMENTATION-GOVERNANCE.md).

[Gouvernance documentaire](../architecture/MAESTRO-DOCUMENTATION-GOVERNANCE.md).

Les spécifications détaillées restent à consolider et à qualifier. Aucun déploiement opérationnel attesté.

## Décision d'architecture — frontières de validation
Centraliser les contrats de transport API dans src/contracts/maestro-api-validation.js. Les chargeurs navigateur valident avant restitution. Supprimer les doublons internes au chargeur de supervision, mais conserver les gardes de périmètre des composants autonomes et les contrôles métier du moteur. Ne pas confondre validation de transport et invariants métier. Cette séparation prépare Angular sans coupler les composants à HTTP.
Preuve : commit 87081ffbe5417206e69bbf508f82064f393fc09d, [régression 941 réussie](https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52984594860). Recette navigateur non confirmée. IQC non mesuré.
