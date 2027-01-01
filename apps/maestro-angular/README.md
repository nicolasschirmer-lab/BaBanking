# Maestro Angular — TECH-MAE-007
Workspace Angular 21 / TypeScript 5.9, Node.js 24 LTS, indépendant du frontend historique. Sur `feature/maestro-convergence`, les dépendances npm sont verrouillées.

## Exécution locale
Depuis `apps/maestro-angular` avec Node.js 24 :
```sh
npm ci --no-audit --no-fund
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```
Le workflow `Maestro Angular build` exécute ces contrôles sur la branche de convergence. Les rapports et le build sont archivés par GitHub Actions. Le serveur Playwright est local et sert uniquement le bundle compilé.

## Périmètre et limites
Shell, diagnostic de reprise, tâches, anomalies, adaptateurs session et contrats API typés. L'interface de production, le fournisseur d'identité réel et l'interface de connexion cookie HttpOnly ne sont pas raccordés. Aucun traitement métier n'est exécuté par le shell. Le service API accepte explicitement le mode cookie sans jeton JavaScript, ou le mode Bearer sans cookie ambiant ; aucun basculement automatique. Le résolveur cookie `resolveCookieProjectContext(projectId)` demande au serveur le tenant autorisé, sans jeton JavaScript ni identifiant tenant fourni par l'UI. Le serveur requiert une session active et l'habilitation dashboard:read sur le projet. Le coordinateur cookie `CookieAuthCoordinatorService` sérialise login/logout et annule les lectures obsolètes, conserve uniquement tenant/projet/expiration en mémoire, et expose un état non confirmé si une révocation échoue. Il attend une assertion issue d'un adaptateur de confiance. Le shell et ses trois modules utilisent le mode cookie par défaut, avec un mode Bearer explicite injectable pour compatibilité. Chaque nouvelle session cookie produit une identité de requête locale distincte, même pour le même projet. Aucun jeton JavaScript dans ce mode. Le shell reste non connecté sans véritable adaptateur de connexion ; les commandes restent désactivées et une déconnexion non confirmée est signalée. Les réponses annulées ou hors contexte sont rejetées. Les contrôles UI sont complémentaires aux contrôles d'autorisation serveur. Les tests navigateur actuels couvrent le shell non authentifié sur desktop et mobile émulé, pas l'intégralité des parcours authentifiés.
Consulter `../../docs/qa/MAESTRO-ANGULAR-BROWSER-QUALIFICATION.md` pour les preuves et limites. Pas de déploiement, fusion ni qualification opérationnelle.

## Refactoring des lectures
`ScopedReadState<T>` mutualise la gestion des lectures (annulation, cycle de chargement, refus des réponses et erreurs hors contexte, réinitialisation et messages). Chaque module garde sa propre instance et conserve ses filtres, son contrat et sa restitution métier. Les contrôles d'autorisation restent côté serveur. Les tests de non-régression et la recette navigateur doivent rester verts à chaque changement.

## Refactoring HTTP
`maestroJsonRequest` centralise les appels relatifs `/api/maestro`, l'allowlist d'endpoints, le choix explicite GET/POST, la séparation cookie/Bearer/anonyme, l'absence de cache et de redirection, les contrôles d'annulation et le décodage JSON. Les adaptateurs conservent leurs validations métier et leurs erreurs spécifiques. Le mode Bearer historique n'envoie plus de cookies ambiants même lors du login/logout. Aucun changement de contrat serveur.
