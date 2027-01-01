# MAE-003 — Protocole interagents

Enveloppe JSON v1 : messageId, projectId, runId, correlationId, sender, recipient, type, payload. Routage centralisé via Maestro, contrôle du contexte et de la disponibilité, rejet des doublons en mémoire, taille maximale de charge utile 65536 caractères JSON, profondeur bornée. Aucun transport, aucune authentification cryptographique, aucun contrôle métier spécifique du payload ; le moteur doit encore vérifier les permissions et preuves. Ne pas exposer ce module comme API publique sans ces contrôles. Tests dans tests/maestro-message.test.js.
