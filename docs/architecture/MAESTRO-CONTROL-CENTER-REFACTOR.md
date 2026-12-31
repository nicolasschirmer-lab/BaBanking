# DCT — Control Center Maestro
2026-12-31. Référence ad685b73ff6faae8087daecd0ee15e9c8e0c0f19.
## Architecture
maestro-workspace-view : navigation/session ; maestro-recovery-panel : saisie et annulation ; maestro-api-client : transport commun avec liste fermée de routes, GET/POST, bearer, no-store, redirect error.
maestro-supervision-browser : chargement et validation ; maestro-supervision-view : composition ; maestro-supervision-controls : commandes locales single-flight ; maestro-supervision-journal-view : journal ; maestro-agent-telemetry-view : agents et mesures.
Les validateurs de réponse restent spécifiques au domaine. Le serveur demeure responsable des habilitations et de la concurrence.
## Qualification
CI 53004364463 : 472/472 tests réussis, dont 157–160 et 331–332. CI navigateur 53004364465 à confirmer. Tests dédiés journal, télémétrie et commandes encore nécessaires.
## Migration Angular/TypeScript proposée
TECH-MAE-007 : migration progressive sur branche dédiée. Conserver les moteurs métier et contrats API. Créer un shell Angular, service de transport typé, composants autonomes et adaptateur de session ; migrer Reprise en premier, puis Tâches, Anomalies, Pilotage. Comparer les parcours et l'accessibilité avec l'existant. Ne pas remplacer le frontend actuel avant qualification et décision explicite.
Version Angular et outillage à choisir après inspection des dépendances et compatibilité Node. Pas de nouvelle dépendance ni déploiement dans ce commit.
## Risques résiduels
Annuler un POST côté navigateur ne garantit pas son annulation serveur. Une commande non confirmée exige une actualisation. Protection single-flight locale, non distribuée. Synchronisation backlog central restante.
