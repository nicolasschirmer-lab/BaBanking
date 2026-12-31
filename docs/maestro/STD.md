# Maestro — STD — Contrats API et DTO
Version 0.1 — index documentaire provisoire, non qualifié.

Source principale : [MAESTRO-API-CONTRACTS.md](../architecture/MAESTRO-API-CONTRACTS.md).

[Gouvernance documentaire](../architecture/MAESTRO-DOCUMENTATION-GOVERNANCE.md).

Les spécifications détaillées restent à consolider et à qualifier. Aucun déploiement opérationnel attesté.

## Incrément sprint 2 — contrats API
Les sept routes login, logout, dashboard, anomalies, supervision, start et stop sont raccordées aux validateurs partagés dans src/contracts/maestro-api-validation.js. Les contrôles de périmètre utilisent le tenant et projet attendus du navigateur. Les réponses invalides sont refusées. La déconnexion locale reste effective même si l'accusé serveur est invalide.
Régression : fixture dashboard incomplète corrigée, test de compteurs incohérents ajouté. Commit 11124505250d74a131cfd0b2b81ebaa808508ca6 : [campagne 937 réussie](https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52984424449). [Recette navigateur](https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52984424392) en cours lors de la rédaction. Qualification globale et IQC non certifiés.
