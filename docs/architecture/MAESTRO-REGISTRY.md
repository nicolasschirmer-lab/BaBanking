# MAE-001 — Registre des agents

Module JavaScript autonome, sans dépendance, compatible avec le socle actuel. API : createRegistry, defaultRegistry, register, get, list, setAvailable, can. Disponibilité fausse par défaut : elle ne prouve pas une connexion réelle. Permissions déclaratives, refus par défaut ; le futur moteur doit les vérifier avant chaque action. Pas de permission de fusion. Registre en mémoire, sans persistance, journal ni exécution externe. MAE-002 : moteur de workflow et traçabilité par projet/run. Tests : tests/maestro-registry.test.js.
