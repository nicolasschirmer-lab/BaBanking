# MAE-020 — Délégation granulaire, lecture limitée

Incrément S2-03/S2-04. Délégation explicite côté serveur, adossée à une habilitation directe active. L'administration doit autoriser l'opération `delegate` ou `delegation:revoke` et le périmètre exact. La délégation n'est pas une attribution de rôle global.

- Même tenant, projet, action et, pour `task:read`, runId/key/agent. Aucune délégation récursive, aucun auto-mandat, aucun pilotage start/stop, écriture, correction, qualification, déploiement ou coût.
- Expiration obligatoire, plafond de 24 h (choix conservateur technique); refus à l'instant d'expiration. Les deux identités doivent être actives. Une désactivation suspend le droit; une réactivation peut le rendre à nouveau effectif tant qu'il n'est pas expiré/révoqué. La révocation du parent invalide définitivement les enfants même si le parent est réattribué.
- SQLite privé : délégation et journal immuable par opération dans une transaction; pagination et lecture d'audit autorisée par projet. Le journal conserve les faits et échéances, non les secrets de session ni les données collectées.
- Résolution dans `findGrants` existant, appliquée aussi après collecte asynchrone d'anomalies via son garde existant. Les grants directs restent distincts. Aucune délégation possible sans vérificateur d'identité active.
- Runtime expose `delegateGrant`, `revokeDelegation`, `delegationHistory` aux appelants serveur de confiance. Aucun endpoint HTTP d'administration, aucune UI, aucun agent externe ni identité réelle raccordée dans cet incrément. La politique de délégation doit être explicitement déployée et qualifiée par environnement.

Tests : `tests/maestro-delegation.test.js`. Vérifier CI, concurrence, réactivation et procédures de révocation avant exploitation. NO-GO opérationnel inchangé. Aucun merge vers main, aucun déploiement.
