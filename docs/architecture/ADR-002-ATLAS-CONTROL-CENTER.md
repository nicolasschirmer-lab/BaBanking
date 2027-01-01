# ADR-002 — Atlas / Maestro Control Center

Statut : architecture cible proposée, intégration non réalisée.

Atlas : bureau de pilotage global. Maestro : orchestration et administration technique. BA Banking Assistant : exigences, backlog, recette. Intégration par API versionnée et authentifiée, sans couplage direct des bases. Atlas présente les vues consolidées ; Maestro reste utilisable indépendamment. Le serveur central conserve l'historique, pas le poste administrateur seul.

Backlog : MAE-012 historique permanent ; MAE-013 console multiclient ; MAE-014 inventaire ; MAE-015 déploiement distant signé et autorisé ; MAE-016 rollback ; MAE-017 télémétrie minimale ; MAE-018 licences ; MAE-019 intégration Atlas.

Sécurité : isolation clients, rôles, MFA administrateur, journal d'audit, mises à jour signées, déploiement progressif, autorisation client, aucune collecte métier par défaut. Pas de prise de contrôle arbitraire des postes. Qualification Sentinelle avant diffusion. Contrats Atlas et hébergement à vérifier avant implémentation.
