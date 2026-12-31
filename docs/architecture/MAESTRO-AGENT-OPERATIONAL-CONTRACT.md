# Contrat opérationnel des agents Maestro

Chaque agent dispose d'une identité et d'un endpoint HTTPS distincts. Aucun secret dans le dépôt. POST /submit accepte une mission durablement réservée (202), POST /lookup retourne 204 en attente ou 200 avec preuve. La clé d'idempotence est le tuple JSON tenant/projet/anomalie/version/opération. Le serveur doit réserver cette clé atomiquement avant toute action et conserver le résultat après redémarrage. Une soumission dupliquée ne doit jamais relancer l'action.

La preuve contient tenantId, projectId, anomalyId, expectedVersion, operation, agent, idempotencyKey, actor, receipt, at, outcome. Elle doit être authentifiée et liée à l'identité de l'agent et au résultat réel. Le vérificateur doit refuser les preuves falsifiées, réutilisées ou hors périmètre. Une absence de preuve ne justifie jamais une relance.

## Portes de qualification
- Identités distinctes et habilitations minimales.
- Exécution réelle sur projet de test isolé, sans fusion ni publication.
- Diagnostic, correction, recette négative puis positive, qualification indépendante, clôture.
- Redémarrage entre soumission et collecte, absence de double exécution.
- Preuves authentifiées, historique et télémétrie vérifiables.

## État
Contrat proposé, client HTTPS développé ; aucun serveur externe ni secret opérationnel configuré. Le choix du fournisseur et de l'hébergement reste ouvert. NO-GO opérationnel tant que les portes ne sont pas franchies.
