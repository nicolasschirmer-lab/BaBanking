# Maestro — Dossier de conception technique V2
31 décembre 2026 — Référentiel consolidé initial, non qualification de production.

## Architecture
Cible approuvée: ADR-MAESTRO-TARGET-V2.md. Angular/TypeScript → API REST Node.js → moteur modulaire Maestro → adaptateurs agents et persistance. Atlas pilote le portefeuille; BA Assistant centralise exigences, anomalies et livrables; Sentinelle qualifie indépendamment. Les agents ne disposent pas de permissions implicites.

## Existant et cible
| Couche | Existant documenté | Cible / écart |
|---|---|---|
| UI | Shell Angular, tâches, anomalies, reprise; UI historique maintenue | Parité Control Center, supervision, UX, accessibilité, retrait progressif |
| Identité | Sessions locales, politique claims, PKCE, adaptateur fournisseur injecté | Bibliothèque OIDC verrouillée, fournisseur réel, callback lié au navigateur, MFA |
| Transport | Bearer existant; cookie serveur opt-in et transport Angular non raccordé | HTTPS, HttpOnly, SameSite, contrôle Origin, session cookie intégrée |
| Données | SQLite local, snapshots CAS et reçus durables | ADR PostgreSQL, migrations, concurrence distribuée, restauration |
| Agents | Orchestration et simulations | Adaptateurs réels autorisés, file durable, idempotence |
| Exploitation | CI et tests navigateur | Docker, OpenTelemetry, procédures et pilote autorisé |

## Flux et frontières de confiance
Navigateur → API: identité authentifiée et scope autorisé côté serveur; aucun tenant fourni par le client ne constitue une preuve de droit. OIDC: state/nonce/PKCE, échange via bibliothèque maintenue, claims vérifiés, mapping identité interne, cookie opaque. Agents: réservation durable avant émission, reçu avant finalisation, réconciliation sans réémission automatique en cas d'issue inconnue. Audit sans secrets. Aucun effet externe exactement-une-fois garanti.

## Modèle logique cible
Tenant, utilisateur, permission, projet, workflow, exécution, tâche, tentative, reçu, anomalie, événement d'audit. Identifiants et relations tenant/project/run contrôlés; transitions versionnées; schéma physique PostgreSQL non arrêté.

## Traçabilité
TECH-MAE-001/002 persistance/reprise; 003/004/006 identité/isolation/secrets; 005/008 agents/file; 007 Angular; 009 audit; 010/011/012 charge/dépendances/restauration; 013/014/015 exploitation. Voir MAESTRO-TECHNICAL-ROADMAP.md, MAESTRO-ANOMALY-PERSISTENCE.md, ADR-MAESTRO-OIDC-MFA.md, MAESTRO-CONTROL-CENTER-REFACTOR.md.

## Qualification et migration
Audit 07: 519 tests serveur réussis, CI Angular 53011180597 et navigateur 53011180586 réussies sur 4a75d90. Adaptateur fournisseur 90f6270 postérieur, qualification à vérifier. Étapes: identité cookie intégrée, Control Center, supervision, UX, parité fonctionnelle et mobile, retrait historique après qualification. Aucun pourcentage ne vaut mesure exhaustive. DCT à réviser à chaque changement architectural; preuves CI et Sentinelle avant clôture. Synchronisation BA centrale non réalisée. Aucun merge ni déploiement.
