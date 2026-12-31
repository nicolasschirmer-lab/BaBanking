# Suivi audit technique — 2026-12-31

Préconisations validées par le PO. Branche isolée, aucune fusion ni production.

| Action | Priorité | Référence existante | Critère de sortie |
|---|---|---|---|
| Identité OIDC/MFA et isolation serveur | P0 | TECH-MAE-003/004/006 | Tests identité réelle, refus interclient, révocation |
| Adaptateurs agents réels | P0 | TECH-MAE-005 | Exécution autorisée avec preuves et reprise |
| Persistance distribuée et restauration | P0 | TECH-MAE-001/002/012 | ADR SQLite/PostgreSQL, concurrence, restauration vérifiée |
| Migration Angular anomalies, supervision, journal, navigation | P1 | TECH-MAE-007 | Parité et recette navigateur Angular |
| Mutualiser contrats et services | P1 | TECH-MAE-007/011 | Tests de parité et suppression des duplications justifiée |
| Versionner lockfile et npm ci | P1 | TECH-MAE-011 | Build reproductible |
| Qualification indépendante Sentinelle | P1 | TECH-MAE-010/011/012 | Preuves sécurité, charge, endurance et restauration |
| UX responsive et accessibilité | P1 | TECH-MAE-007 | Recette mobile/tablette/desktop |
| Conteneurs, observabilité, exploitation | P2 | TECH-MAE-013/014/015 | Préproduction qualifiée |

Audit intermédiaire tous les cinq incréments qualifiés: comparaison IQC, preuves CI, dette, risques, arbitrages et mise à jour DCT. Notes indicatives précédentes 13,4/20 et 15,1/20 (arrondies, non certifiées). Ne pas assimiler CI verte à qualification indépendante. GO développement, NO-GO production. Réconcilier ces actions avec le registre central BA et Sentinelle avant création de doublons; synchronisation centrale non effectuée par ce commit.
