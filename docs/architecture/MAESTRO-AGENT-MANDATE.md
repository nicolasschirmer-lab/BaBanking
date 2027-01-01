# MAE-020 — incrément missions agents, mandat exact

Le mandat opérationnel est distinct de la délégation utilisateur de lecture. Il n'est jamais accordé implicitement par celle-ci.

- Registre SQLite privé, décision d'administration injectée (refus par défaut), attribution explicite par agent + tenant + projet + anomalie + version + opération. Les rôles existants Architecte/Éclaireur/Sentinelle/Maestro sont conservés.
- Seules les phases submit/reserve/execute/complete/lookup sont autorisées pour cette mission exacte. Échéance obligatoire, maximum 1 h (choix technique conservateur). Pas de renouvellement ni de réactivation silencieuse du même mandat expiré/révoqué. Nouvelle version et décision de réconciliation nécessaires avant nouveau travail.
- Journal transactionnel d'attribution/révocation, scope de lecture et pagination. Ne contient ni jeton ni preuve de mission. La politique de contrôle peut être injectée dans les adaptateurs/serveurs agents existants ; aucune autorisation générale du scheduler ou du déploiement.
- Après une soumission ou collecte asynchrone, nouveau contrôle de droit. Si une soumission a possiblement eu lieu, état incertain, pas de relance. Après le handler et la signature, recontrôle avant enregistrement ; une révocation ne peut annuler une action déjà effectuée, la mission demeure à réconcilier.
- Tests locaux simulés : mandat exact, refus hors périmètre, expiration, persistance, révocation pendant handler/signature/transport, exécution locale idempotente. Aucun fournisseur, compte externe ou droit de production engagé. Aucune atomicité distribuée entre le registre d'autorisation, la mission et les effets externes n'est revendiquée ; les interleavings multiprocessus, reprise après révocation et configuration opérationnelle restent à qualifier. NO-GO exploitation.

Tests : tests/maestro-agent-mandate.test.js. Aucun merge vers main, aucun déploiement.
