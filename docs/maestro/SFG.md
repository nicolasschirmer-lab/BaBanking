# Maestro — SFG — Fonctions générales
Version 0.1 — index documentaire provisoire, non qualifié.

Source principale : [MAESTRO-WORKFLOW.md](../architecture/MAESTRO-WORKFLOW.md).

[Gouvernance documentaire](../architecture/MAESTRO-DOCUMENTATION-GOVERNANCE.md).

Les spécifications détaillées restent à consolider et à qualifier. Aucun déploiement opérationnel attesté.

## Sprint 2 — incrément validation API
Le tableau de bord, les anomalies et la supervision ne restituent que les données du projet et tenant attendus. Une réponse invalide déclenche un message d'indisponibilité; une absence de droits déclenche un message de refus. La déconnexion locale est maintenue même si la confirmation serveur échoue.
Preuve : [régression 941](https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52984594860) sur commit 87081ffbe5417206e69bbf508f82064f393fc09d. Recette navigateur et IQC non certifiés lors de cette mise à jour.
