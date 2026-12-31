# MAE-007 — Projection tableau de bord

Projection pure par tenant/projet : nombre de runs par état, actifs, proportion qualifiée sur tous les runs (null si aucun), disponibilité déclarée des agents. Refus des runs hors périmètre, doublons et états inconnus. Aucun accès aux données externes, aucun écran ni intégration Atlas à ce stade. Le serveur doit authentifier le périmètre, fournir des agents autorisés et des données fiables. Tests : tests/maestro-dashboard.test.js.
