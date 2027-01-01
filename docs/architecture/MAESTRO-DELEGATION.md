# MAE-020 — Délégation granulaire, lecture limitée

Incrément S2-03/S2-04. Délégation explicite côté serveur, adossée à une habilitation directe active. L'administration doit autoriser l'opération `delegate` ou `delegation:revoke` et le périmètre exact. La délégation n'est pas une attribution de rôle global.

- Même tenant, projet, action et, pour `task:read`, runId/key/agent. Aucune délégation récursive, aucun auto-mandat, aucun pilotage start/stop, écriture, correction, qualification, déploiement ou coût.
- Expiration obligatoire, plafond de 24 h (choix conservateur technique); refus à l'instant d'expiration. Les deux identités doivent être actives. Une désactivation suspend le droit; une réactivation peut le rendre à nouveau effectif tant qu'il n'est pas expiré/révoqué. La révocation du parent invalide définitivement les enfants même si le parent est réattribué.
- SQLite privé : délégation et journal immuable par opération dans une transaction; pagination et lecture d'audit autorisée par projet. Le journal conserve les faits et échéances, non les secrets de session ni les données collectées.
- Résolution dans `findGrants` existant, appliquée aussi après collecte asynchrone d'anomalies via son garde existant. Les grants directs restent distincts. Aucune délégation possible sans vérificateur d'identité active.
- Runtime expose `delegateGrant`, `revokeDelegation`, `delegationHistory` aux appelants serveur de confiance. Aucun endpoint HTTP d'administration, aucune UI, aucun agent externe ni identité réelle raccordée dans cet incrément. La politique de délégation doit être explicitement déployée et qualifiée par environnement.

Tests : `tests/maestro-delegation.test.js`. Vérifier CI, concurrence, réactivation et procédures de révocation avant exploitation. NO-GO opérationnel inchangé. Aucun merge vers main, aucun déploiement.


## MAE-020 — contrôle de l'échéance par la politique d'autorisation
L'échéance `expiresAt` est capturée avant l'appel à authorize, incluse dans la demande `delegate`, et seule la valeur ainsi autorisée est enregistrée. Le plafond technique de 24 h et la validation à la date courante restent appliqués transactionnellement. Une politique peut imposer une échéance plus courte. Deux défauts reproduits avant correction. Commits 98c3cb616ed2517bfcf5fcd928596b811739a2d8, 129a38dbbfc52879ba71f6ffb714836a95eeff68. Résultat local : 20/20 tests ciblés Node 24.24.0, dont deux nouveaux cas : modification d'entrée lors de l'autorisation, politique de durée plus restrictive. Runtime de sécurité et lecture déléguée locaux testés ; pas d'IdP réel ni de recette indépendante. GO local ; NO-GO exploitation. CI de cette version en cours/non attestée.


## MAE-020 — résolution des délégations concurrentes
Deux défauts reproduits : un droit expiré pendant le contrôle d'identité du délégant et un droit enfant révoqué par une seconde connexion SQLite pendant ce contrôle pouvaient ressortir d'un instantané obsolète. Le périmètre est figé, les candidats et identités sont contrôlés, puis les délégations et parents actifs sont relus à une date fraîche, sans réintroduire de nouveaux candidats. Les grants directs restent distincts et les contrôles de session en amont/aval demeurent indispensables ; pas de garantie atomique distribuée après retour. Commits e452be00841a43f450abd01f6211b83a648e20ad et 9999f789e7f6aa42ff4d3606ba51d86a348edc77. Résultat local : 22/22 tests ciblés Node 24.24.0, les deux preuves négatives échouaient avant correction. CI globale et recette indépendante non attestées pour cette version. GO local; NO-GO exploitation.
