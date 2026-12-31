# Maestro — Dossier de conception technique
Révision 1 — 31 décembre 2026 — branche feature/maestro-registry.

## Architecture existante
- Journal durable : maestro-workflow-journal.js, reconstruction des workflows et déduplication des événements.
- Tâches : maestro-task-store.js, SQLite local privé, clé composite tenant/projet/run/tâche, transactions, version optimiste, historique et commit immuable.
- Orchestration : maestro-task-manager.js, maestro-dispatch.js, maestro-task-recovery.js et maestro-task-reconciliation.js.
- Connecteurs : maestro-agent-adapter.js, maestro-github-runtime.js, transport, client, source, collector, archive, ZIP et receipt.
- Politiques communes : scope, SQLite, GitHub et classification des erreurs.
- Diagnostic : registre d'anomalies, sans raccordement opérationnel complet du nouveau réducteur.

## Cycle de vie
pending -> running (claim atomique) -> reconcile (preuve manquante ou résultat incertain) -> completed (preuve vérifiée).
Le rapprochement peut aussi confirmer directement une tâche running. Une demande de relance n'autorise pas une nouvelle exécution. Le commit est associé avant prise en charge et ne peut être remplacé.
Le verdict controlResult success/failure est distinct de la fin d'exécution. Il est conservé dans la décision de rapprochement depuis b7a8ee6 ; absence de verdict = indéterminé, jamais GO implicite. Restitution et tests dédiés à réaliser.

## Sécurité
Autorisations avant claim et avant soumission ; isolation par tenant/projet/run/tâche ; aucun retry automatique après soumission incertaine ; preuves liées au workflow, commit et run GitHub ; téléchargement borné et sans propagation du token vers le stockage externe. SQLite privé, transactions et journalisation. Les workflows de contrôle utilisent des permissions en lecture seule.

## Qualification
Référence 80c927a : 311 tests dépôt réussis, couverture Maestro lignes 99,72 %, fonctions 99,09 %, branches 93,41 %. Cinq composants critiques dépassent 90 % de branches. Mesures CI SQLite : création 1,551 ms, lecture 0,027 ms, claim 0,963 ms, historique 0,038 ms par opération. Historique court uniquement ; concurrence et mémoire non qualifiées.
Voir ../maestro-qualification-2026-12-31.md.
Ces preuves ne qualifient pas automatiquement les modifications ultérieures.

## Architecture cible et travaux restants
Assembler store, runtime, adapters, manager et dispatcher avec résolution du commit depuis le store ; contrôler les droits d'accès à chaque opération ; conserver et restituer le verdict qualité ; intégrer les diagnostics au registre durable ; qualifier la reprise et les accès concurrents.
Les workflows GitHub actuels exécutent des contrôles automatisés, pas des agents IA autonomes. Leur déclenchement réel reste bloqué tant que les workflows ne sont pas disponibles sur la branche par défaut. Ne pas modifier main sans autorisation. La branche de déclenchement reste mutable ; le contrôle du SHA ne rend pas le workflow lui-même immuable.
Qualification opérationnelle NO-GO. Aucune fusion ni publication.
