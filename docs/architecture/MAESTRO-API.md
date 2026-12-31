# MAE-010 — Contrat API indépendant

Adaptateur local asynchrone v1, GET /v1/dashboard uniquement. Autorisation MAE-006 avant accès aux données, projection MAE-007, erreurs stables sans détails internes. Injection du chargeur de données et de l'horloge. Principal et grant doivent être authentifiés et résolus côté serveur, jamais acceptés directement du client HTTP. Aucun serveur HTTP, transport, authentification, OpenAPI, limitation de débit, audit automatique ni endpoint de mutation à ce stade. Tests : tests/maestro-api.test.js.
