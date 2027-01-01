# DCT MAESTRO — Réservation atomique
Version 0.1 — 2027-01-01 — candidat non qualifié

Migrations 008–010 : acquisition et état RESERVED dans une transaction; confirmation register_execution sans insertion; claim optimiste revision=0; retrait des droits d'acquisition historique aux rôles runtime. Le propriétaire conserve les droits internes. Le connecteur utilise acquire_registered_lease. Les réservations historiques orphelines restent bloquées, sans libération automatique.

Qualification : atomic_reservation.sql, concurrency.sh (agent, environnement, travail), lease_roles.sql, execution_state.sql, atomic_execution_release.sql, orphan_inventory.sql. CI candidate 1ac9323 : run 53158018124 en cours lors de la rédaction. Aucun PASS global déclaré.

Risques ouverts : propriétaire SECURITY DEFINER à privilèges minimaux, preuve d'arrêt authentifiée par runner réel, réconciliation des orphelins historiques, intégration MERCURE, audit PQC-READY, vérification des contrats d'adaptateur et qualification SENTINELLE. Aucun déploiement ni fusion ni engagement financier.
2027-01-01: candidate 33ad85a74840a823c0c07cbba75eef74c5f88468, run 53159947382 PASS all dedicated Node and SQL steps including concurrency, roles, execution state, atomic release, orphan inventory and reservation. BA regression 53159947163 PASS. Anomaly corrected and verified on this scope. Browser and Angular pending at observation; independent Sentinelle verdict and production hardening remain pending. No merge/deployment.

## Restricted function ownership
Migration 011 transfers eight SECURITY DEFINER functions to a NOLOGIN, non-superuser role with explicit table permissions and no schema CREATE after migration. Candidate eb9e773a2451dfcc04b13e94be2682032eda1f0a: dedicated CI 53160137874, Angular 53160137904, regression 53160137975 and browser 53160138064 all PASS. Independent qualification and real runner remain pending. Historical orphan leases remain held; no automatic release on TTL. No merge or deployment.

## Orphan assessment
Candidate 0cd7073c83a05ed9581ae74301abd7cb99be2aa1: dedicated CI 53160582524, regression 53160582587, browser 53160582514, Angular 53160582706 all PASS. The read-only adapter and assessment service hold every historical orphan, even on verified STOPPED observation. Next design: durable evidence bound to token/work/agent/environment and execution identity, independent authorization, replay protection, audit, atomic recheck and release. No release on expiry or caller boolean. Real observer and independent Sentinelle qualification pending. No merge/deployment.
