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

## Extension supervision et sécurité — 31 décembre 2026
- Navigateur : maestro-dashboard-browser.js, requêtes même origine, jeton non persisté, annulation et contrôle de périmètre. Navigation existante non raccordée.
- HTTP : maestro-dashboard-server.js et maestro-dashboard-http.js, GET dashboard, Bearer, no-store, erreurs neutralisées. Serveur local testé ; HTTPS et hébergement non configurés.
- Sécurité : maestro-security-runtime.js assemble identité externe injectée, utilisateurs et habilitations SQLite, sessions opaques en mémoire, administration et audit. Autorisation administrative injectée ; aucun fournisseur réel configuré. Révocation mono-instance via service administratif ; pas d'interruption des requêtes en cours.
- Persistance : tables maestro_users, grants et grant_audit ; transactions et politique de fichiers privés partagées. Journal d'habilitations paginé et cloisonné.
- Qualification : 338 tests réussis, zéro échec (52961535646) ; couverture Maestro lignes 99,07 %, branches 92,62 %, fonctions 99 %. GO tests automatisés, NO-GO exploitation.
- Risques ouverts : identité réelle, politique administrative, HTTPS, intégration UI, recette mobile, cycle de fermeture, concurrence et multi-instance, workflows réels. Priorité Architecte : durcir la composition et les chemins d'erreur avant raccordement.


## Sprint 1 — autonomie et supervision (2026-12-31)
- Cycle des anomalies : planification, réservation et claim SQLite atomiques, collecte automatique des preuves, validation et transition conditionnées aux habilitations. Aucun renvoi automatique après résultat incertain.
- Transport externe HTTPS : configuration par agent, jeton injecté, redirections interdites, délai par défaut 15 s, preuve limitée à 64 Kio. Vérificateurs de preuves obligatoires pour les agents configurés.
- Supervision : API authentifiée, périmètre tenant/projet, missions réservées/engagées/terminées, disponibilité inconnue tant que non mesurée.
- Télémétrie : événements submit/lookup, durée, résultat, date ; rétention maximale 10 000 événements par projet ; aucune conservation de jeton ou contenu de preuve. Échec de journalisation signalé sans réexécution. Taux de réussite technique distinct du résultat métier.
- Qualification confirmée : 391/391 tests de régression (run 52976655738), couverture réussie (52976655752), recette navigateur précédente réussie (52976655749). Recette dédiée télémétrie run 52976818600 encore en cours lors de la rédaction.
- Limites : agents et réseau simulés, aucun endpoint externe opérationnel qualifié, vérification réelle des preuves à configurer, pas de déploiement. GO technique limité aux scénarios réussis ; NO-GO opérationnel.


## AUD-MAESTRO-1 — isolation des preuves et reprise durable
Défauts reproduits : `reconcileTask` ne corrélait pas directement tenantId, et lisait l'objet de preuve initial après vérification asynchrone ; le store validait key/project/run mais pas tenantId. Le contrat de rapprochement requiert maintenant tenantId dans le périmètre et la preuve, rejette les divergences avant vérification, capture une copie de la preuve et transmet une autre copie au vérificateur. `record` requiert les quatre champs TASK_SCOPE_FIELDS pour confirm/request_retry; un blocage ne constitue pas un reçu d'exécution. Compatibilité : les appelants directs doivent fournir tenantId, aucune valeur permissive. Commits d4887991f87bb80ef7ca206c4b9f5e8eb2671cc9, 1e7f724e075ab98662ef251206a40dade00179e2, a8c3956abdedb519e18edad6c5bf27be96219354 et ecbbf1dd18496d0326fc70f56445000ddc5db115. Résultat local : 10/10 tests ciblés Node 24.24.0, dont deux nouveaux tests échouant avant correction; état, historique et tentatives préservés en cas de preuve étrangère. CI complète, connecteurs réels et recette indépendante non attestés pour cette version. GO local; NO-GO exploitation. PBI ouverte.


## AUD-MAESTRO-1 — revalidation et périmètre stable du gestionnaire de tâches
Le gestionnaire capture les quatre champs d'identité du périmètre avant premier appel asynchrone, contrôle l'agent demandé si présent et copie l'état lu. Après rapprochement et avant écriture du résultat, revalide l'autorisation de rapprochement ; révocation => PERMISSION_CHANGED sans modification durable ni réémission. La version CAS du magasin reste obligatoire ; l'autorisation injectée et l'effet externe ne sont pas transactionnellement atomiques, aucune garantie de révocation instantanée distribuée. Commits 33c909129065555d1f7249974f75549d960fdbff et f9279a3cfc240569eb309b962ec6f81604652735. Deux défauts reproduits avant correction. 34/34 tests locaux ciblés Node 24.24.0 incluant gestionnaire, SQLite, restauration, dispatch et orchestrateur simulé. Après révocation la tâche reste en cours/à rapprocher ; le client voisin reste inchangé si l'appelant modifie son objet pendant la recherche. CI complète et recette indépendante non attestées pour cette version. GO local; NO-GO exploitation. PBI ouverte.


## AUD-MAESTRO-1 — dispatch : périmètre figé et réservation encore active
Le dispatcher capture les quatre champs d'identité au début, contrôle l'agent demandé et conserve un état de référence. Avant émission, après la revérification d'autorisation, contrôle à nouveau tentative et réservation courante (version, statut running, agent, périmètre). Si une autre décision a supersédé la réservation, aucune soumission externe ; état à rapprocher. L'idempotencyKey reste stable par périmètre. Les opérations du store et du transport ne sont pas atomiques : un risque de concurrence distribuée demeure, à traiter par protocole du transport réel. Correctif 8a8215919bebde6958f7a2260eb88a35ce232319 et tests aa7e2dcfa03d6e2f293f92fdceba613d649a4a6b. Deux défauts reproduits avant correction. 36/36 tests locaux ciblés Node 24.24.0 : mutation du client et réservation supersédée pendant autorisation avec véritable SQLite et transport injecté; non-régression des autres scénarios. CI complète et recette indépendante non attestées pour cette version. GO local; NO-GO exploitation. PBI ouverte.


## Sécurité identité et sessions — S2-01 / MAE-020
L'identité vérifiée (issuer, subject) est capturée avant le mapping asynchrone serveur ; le principal de session (id, tenantId) est capturé avant vérification d'activité. Une horloge non entière, négative, non finie ou entraînant un dépassement à l'émission est refusée. Après vérification d'activité, le registre revérifie présence et échéance de la session ; une révocation ou expiration intervenue pendant le contrôle entraîne un refus. Le registre est toujours en mémoire locale, identité/vérification injectées ; aucune garantie de révocation distribuée ni de connexion à un IdP de production. Commits 9c40f40fa79a115df421cb27b494214a755d521b, 94769713709cc76869db9d565ab667e794b40d05, 7ef1b09908a89ba245b665ed26f6bdde6202bcb8 et 0f7c0b0f28c22ac73cd4451924edffbbc7fb8d21. Résultat local : 31/31 tests ciblés Node 24.24.0, dont 4 nouveaux tests; 3 cas du registre reproduits en échec avant correction. Runtime de sécurité/délégation testé localement. CI complète et recette indépendante non attestées pour cette version. GO local; NO-GO exploitation.
