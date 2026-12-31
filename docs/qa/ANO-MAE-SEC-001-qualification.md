# ANO-MAE-SEC-001 — qualification du scénario de persistance sécurisé

CI 53040758471, job 164239340849 : échec du test 279 PERMISSION_INACTIVE_GRANT. Cause : fixture sans revoked:false. Correctif ab1920ebad73753b6016defd94f99cc8839f97f4, aucun assouplissement du moteur.

CI 53040879885 : logs vérifiés, test 279 réussi (68,784 ms), 673/673 tests Node du dépôt, zéro échec, zéro ignoré, durée 5274,64 ms. Le scénario vérifie une réparation signée avec clé réelle, HTTP simulé, SQLite réouvert, indisponibilité simulée du second agent, réservation maintenue sans renvoi. Navigateur en cours au relevé.

Statut : correction vérifiée en CI, qualification indépendante restante. Pas de preuve de crash réel du nouveau circuit, pas de conservation de l'enveloppe signée complète, pas d'agent distant réel. Ticket #29 reste ouvert. Aucune fusion ni production.
