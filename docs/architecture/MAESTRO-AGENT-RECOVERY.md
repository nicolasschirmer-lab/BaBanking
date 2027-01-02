# Reprise des missions agents après interruption — MAE-020

Décision d'architecture : aucun redémarrage ne relance automatiquement une mission ayant franchi l'état running. Un appel de reprise explicite, réservé à un appelant serveur de confiance, nécessite une politique `authorizeRecovery` distincte (refus par défaut), limitée à l'agent, au tenant et projet exacts. Le mandat de mission reste également obligatoire.

| État durable | Action |
|---|---|
| reserved | Peut être remis en file si lookup/execute demeurent autorisés; CAS existante lors du claim. |
| running | Rapprochement nécessaire, jamais réexécuté automatiquement. Peut encore être en cours sur une autre instance. |
| completed | Non réexécuté, non listé par la reprise. |
| mandat expiré/révoqué | Non remis en file et aucune donnée de mission restituée. Comptage agrégé des refus seulement. |

Pages bornées 1..256, curseur SQLite, index de périmètre et file respectant maxPending; une page traite au maximum la capacité disponible. Reprise itérative explicite avec nextCursor/hasMore. Absence de preuve ne signifie ni succès ni échec. Les mandats n'accordent pas implicitement de droit de liste.

Ce module n'effectue ni réparation destructive, ni annulation d'une action externe ni décision de réconciliation. Aucun endpoint HTTP d'administration n'est ajouté. Un superviseur authentifié doit appeler recover et tracer sa décision; le journal durable de cette décision, la convergence multiprocessus et les preuves réelles restent à qualifier. Les contrôles CAS, de révocation et de résultats ne constituent pas une atomicité distribuée.

Tests : tests/maestro-agent-recovery.test.js (réouverture SQLite et serveur local simulé, refus de périmètre, pagination, capacité et absence de réexécution). NO-GO exploitation. Aucun merge vers main, aucun déploiement.
