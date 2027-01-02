# DCT SELF-HEALING / Quote-to-Cash — cible non implémentée
## États
RECEIVED → TRIAGED → QUOTE_PENDING ou COVERED → AUTHORIZED → RUNNING → QUALIFYING → DELIVERY_AUTHORIZED → DELIVERED → BILLING → CLOSED. PAUSED_BUDGET, FAILED, CANCELLED possibles; reprise sur avenant accepté et réservation valide. Refus par défaut.
## Contrats proposés
POST /v1/incidents (202, idempotency key); GET /v1/incidents/{id}; GET /v1/incidents/{id}/fix; GET /v1/incidents/{id}/qualification; POST /v1/incidents/{id}/feedback. Mercure: devis versionnés, acceptation, avenants, réservation, règlement, facture, avoir. Contrats OpenAPI détaillés à produire.
## Données et événements
Identifiants tenant, incident, produit, version, contrat, devis/version, autorisation sponsor, réservation, candidat SHA, preuve qualification, digest artefact. Outbox transactionnelle, consommateurs idempotents, retries bornés, contrôle de concurrence et audit. Aucun accès direct interbases. Webhooks signés, protection rejeu et SSRF.
## Sécurité
Rapports non fiables, filtrage secrets, sandbox sans privilège, accès temporaires Citadel, aucune instruction issue des logs exécutée directement. Artefact signé par service de livraison autorisé après verdict indépendant lié au digest. Consentement client avant installation ou partage de connaissance.
## Recette
Tests doublons, concurrence, devis périmé, refus client, absence sponsor, dépassement, crash/reprise, isolation, secrets, signature altérée, version incompatible, échec qualification, rollback, facture unique, garantie et avoir. IQC mesure latence, coût, taux de résolution, régression, couverture et maintenabilité. Aucun résultat revendiqué.
