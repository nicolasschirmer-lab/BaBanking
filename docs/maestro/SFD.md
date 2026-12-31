# Maestro — SFD — Règles détaillées et habilitations
Version 0.1 — index documentaire provisoire, non qualifié.

Source principale : [MAESTRO-PERMISSIONS.md](../architecture/MAESTRO-PERMISSIONS.md).

[Gouvernance documentaire](../architecture/MAESTRO-DOCUMENTATION-GOVERNANCE.md).

Les spécifications détaillées restent à consolider et à qualifier. Aucun déploiement opérationnel attesté.

## Sprint 2 — incrément validation API
Login : jeton hexadécimal 64 caractères et expiration future. Logout : confirmation ok=true, sinon déconnexion non confirmée. Dashboard : compteurs cohérents, tâches uniques et preuve pour verdict déterminé. Anomalies : périmètre, historique et transitions valides. Supervision : statut, historique, agents et métriques conformes; start/stop : confirmation changed booléenne et statut valide. Les réponses invalides ne sont pas restituées.
Preuve : [régression 941](https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52984594860) sur commit 87081ffbe5417206e69bbf508f82064f393fc09d. Recette navigateur et IQC non certifiés lors de cette mise à jour.
