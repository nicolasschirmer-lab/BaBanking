# MAE-014 — Inventaire des installations

Registre en mémoire par tenant : identifiant installation, version déclarée, plateforme, horodatage. Rejet des rapports anciens ou dupliqués ; distinction rapport récent, périmé ou horodatage futur. Comparaison exacte à une version cible : une version différente n'est pas nécessairement obsolète. Aucun accès aux données métier. Authentification des installations, horloge serveur, persistance, catalogue des versions supportées, signatures et intégration Atlas restent nécessaires. Aucun déploiement distant. Tests : tests/maestro-inventory.test.js.
