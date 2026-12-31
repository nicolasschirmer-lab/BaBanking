# PORT-004 — Synchronisation SQLite et recette des consommateurs
31/12/2026 — incrément de recette locale, non déployé. PR #20, base Sentinelle #9.

## Architecture et exploitation
- Git reste la source de vérité. Le manifeste privé désigne des instantanés ordinés, commits immuables et SHA Git de blobs récupérés par un connecteur autorisé. Le contrôle de SHA vérifie les octets, pas une signature de commit ni l'autorité du manifeste.
- SQLite v2 ajoute le journal `sync_runs`. La migration explicite v1 → v2 est transactionnelle; conserver une sauvegarde v1. Aucun secret ou fichier SQLite dans Git.
- Import en une transaction: continuité, dates, validation, empreintes et absence de divergence. Rejeu du même état sans nouvelle révision; échec d'un élément = rollback intégral. Les échecs source/conflit identifiables sont journalisés sans contenu ni secret. Les erreurs avant identification d'un espace ou les erreurs de stockage ne sont pas garanties dans ce journal.
- API loopback conservée. Le client de service Node accepte uniquement 127.0.0.1, GET, jeton distinct par consommateur, timeout, pas de redirection et limite de réponse. Aucun jeton dans le navigateur.
- Les adaptateurs partagent le contrat BA/Maestro/Atlas; la recette les exécute réellement en HTTP. Ce n'est pas encore le branchement des interfaces graphiques ou du moteur de Maestro dans leurs branches propres. Aucun hôte persistant, exposition publique ou pipeline permanent SQLite.

## Commandes de recette (depuis la racine)
```sh
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 migrate
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 sync --manifest /chemin/prive/manifest.json
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 verify
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 sync-history --workspace portefeuille
python -m unittest portfolio_server.test_portfolio portfolio_server.test_sync
npm test
```
Manifeste JSON: `workspaceId`, `expectedCurrent`, `entries` (liste de `revision`, `commit`, `blobSha`, `file` local basename .js/.json). Récupérer les octets bruts au commit via un accès Git autorisé. Aucun appel réseau exécuté par le synchroniseur. `expectedCurrent` contrôle les nouvelles insertions, le rejeu strictement identique de la révision actuelle reste idempotent.
Après démarrage local de l'API avec droits privés, définir uniquement côté processus serveur `PORTFOLIO_ORIGIN`, `PORTFOLIO_WORKSPACE`, `PORTFOLIO_TOKEN_BA`, `PORTFOLIO_TOKEN_MAESTRO`, `PORTFOLIO_TOKEN_ATLAS`, puis `node scripts/portfolio-recipe.mjs`.

## Preuves de qualification
- Copie réelle de la sauvegarde v0.3 migrée v2; source rev1 vérifiée au commit 01c69543f5d195303a60323cfce4573909205c6a, rev2 au commit ab95f2f98b9ac959c5ffa744b7e365bd7245a1d6. SHA des blobs conformes.
- Lot réel: UNCHANGED, révisions 2 → 2, zéro insertion, un journal. Intégrité SQLite OK.
- Trois sessions HTTP locales, identité différente, chacune révision 2, 11 projets et 111 PBI; revalidation 304 effective. Serveur éteint après recette. Test d'un jeton Atlas incorrect: refus 401 sur jeu isolé.
- 73 tests Node locaux + 36 tests Python locaux (dont 13 nouveaux), tous réussis. Ces chiffres couvrent les fichiers matérialisés, pas une CI distante ni une qualification navigateur.
- GO recette technique locale pour synchronisation/transport. NO-GO livraison publique: passerelle authentifiée, stockage permanent, orchestration de sync, intégration UI, CI et E2E restent à qualifier. Le planificateur Git existant n'assure pas encore la synchronisation SQLite.

## Qualification navigateur — registre V24, 31/12/2026
- Site professionnel : 34 éléments documentés, sources Git immuables, rattachement local et absence de qualification implicite vérifiés sur desktop, tablette et mobile (run 52989397562).
- Campagne initiale : 60/69 ; neuf assertions obsolètes sur les messages de validation crédit et affacturage. Correction des assertions, sans modification des règles de calcul.
- Commit qualifié : 4f386b9f7f9652727ab4941cee753040f5a5dc9f. Non-régression : [PASS](https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52989684947). Navigateur : [69/69 PASS](https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52989684966).
- IQC : taux de réussite navigateur 86,96 % → 100 % (+13,04 points), indicateur de recette uniquement. UX, sécurité, performance et maintenabilité non mesurées exhaustivement ; aucun IQC composite certifié. La correction des assertions ne constitue pas une amélioration mesurée de la fiabilité du produit.
- GO technique du périmètre navigateur testé ; NO-GO publication et exploitation SQLite permanente. Aucun merge ni déploiement.
