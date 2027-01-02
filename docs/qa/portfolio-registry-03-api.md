# PORT-003 — Référentiel central SQLite et contrat API
Date : 31/12/2026. Prototype local, branche feature/portfolio-registry / PR #20, non fusionnée. SQLite privé, pas d'hébergement permanent.

## Architecture et source de vérité
Le fichier Git data/portfolio-registry.js reste la source initiale de collecte (PORT-002) ; import explicite des révisions dans SQLite par un opérateur de confiance. Schema SQLite v1 : workspaces et revisions, isolation workspace_id, révisions consécutives depuis 1, date documentaire de relevé et horodatage technique d'import distincts, commit Git source, payload JSON canonique et SHA-256. Transactions BEGIN IMMEDIATE, contrôle de révision attendue, refus des sauts, conflits de même révision, date source régressive ; rejeu identique sans mutation même pour une révision historique. Aucune suppression ni mise à jour des payloads existants par l'API du registre. Vérification intégrité SQLite, clés étrangères, format, digest et continuité ; ce n'est pas une signature ni une preuve contre un administrateur de la base. Backup SQLite natif et réouverture vérifiée. Le service ne conserve pas de documents bruts, de données de recette locales ou de secrets.

Démarrage local (Python 3.10+ standard library, aucune dépendance) :
```sh
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 init
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 import --workspace portefeuille --registry /chemin/prive/registre-v1.js --source-commit COMMIT_SHA_40 --expected-current 0
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 verify
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 backup --destination /chemin/prive/backup.sqlite3
python -m portfolio_server --db /chemin/prive/portfolio.sqlite3 serve --credentials /chemin/prive/credentials.json
```
Le service d'import doit vérifier les sources/commits à l'extérieur ; le format de SHA ne prouve pas l'authenticité d'une provenance. Le CLI refuse une révision initiale supérieure à 1 afin de ne pas fabriquer d'historique.

## Contrat API v1
GET /v1/portfolio (registre courant), /v1/projects (synthèse), /v1/projects/{id}, /v1/revisions, /v1/revisions/{revision}. Enveloppe versionnée et scope issu uniquement de l'authentification ; objets source en lecture seule. ETag par représentation, revalidation 304, Cache-Control private no-store, 401 sans secret, 404 hors ressource, 405 mutation. Authentification technique provisoire par bearer aléatoire de 32 octets minimum (base64url 43+), liste privée de SHA-256, workspaceId et client ('ba','maestro','atlas') ; les secrets ne sont ni stockés en base ni affichés dans les logs ni embarqués dans le front. Le fichier credentials.json doit être en mode 0600 sous Unix. Révocation par reconfiguration/redémarrage du service, pas d'authentification utilisateur/SSO. Tous les clients ont ici les mêmes droits de lecture dans leur espace explicite ; pas de privilège global Atlas. Aucun endpoint d'écriture. Les routes n'acceptent pas de paramètre permettant de sélectionner un autre espace.

Le serveur écoute uniquement 127.0.0.1. Ne pas exposer en externe : TLS, gestion des identités, rotation et révocation, autorisations granulaire, audit, limites de débit et tailles/temps de requêtes, pagination, surveillance, sauvegarde automatique, hébergement persistant et restauration doivent être conçus et qualifiés avant production. Aucun CORS. src/core/portfolio-client.js propose l'adaptateur de consommation injecté (transport de confiance, scope, ETag, vérification de schéma, refus de révision régressive/conflit) ; les clients BA, Maestro et Atlas pourront l'utiliser côté backend ou via une passerelle authentifiée. Ne pas inclure de bearer dans le JavaScript navigateur. BA lit encore la version statique ; aucun branchement distant ou mise à jour automatique de SQLite n'est actif. L'agent PORT-002 continue de synchroniser uniquement Git.

## Recette réelle
Import des deux instantanés réellement présents sur GitHub : v1 commit 01c69543f5d195303a60323cfce4573909205c6a, 11 projets/110 éléments ; v2 commit 11bd2608dd9e9409d40794fb29415bbef8846067, 11 projets/111 éléments. Digests du JSON canonique : v1 8616b217d5be4263d91dd297a189affdc0896c44aba3e2de70642b2ba51db02b ; v2 b2e7f63e49c5a2cbe918a99277f86bf9c2394042c13b41ed3a80542197957379. Rejeu v2 DUPLICATE ; vérification profonde INTEGRITY_OK, 1 espace/2 révisions. Backup privé 77 824 octets, réouverture contrôlée. Pas de base ni identifiants committés.

Essai HTTP réel en boucle locale sur cette base : trois identités techniques de démonstration BA, Maestro, Atlas → 200, chacune 111 éléments ; GET Regula → 200, 42 éléments ; historique v1 → 200, 110 éléments ; absence de bearer → 401 ; ETag identique → 304. Serveur arrêté après tests, identités éphémères non conservées.

Qualification : 73/73 Node locaux (68 précédents + 5 adaptateur), 23/23 Python (16 stockage, 7 API), soit 96/96 exécutés sur le périmètre matérialisé. Suite globale historique, navigateur et qualification indépendante Sentinelle non vérifiés. GO prototype persistant et API locale en lecture seule ; NO-GO hébergement/production/multiutilisateur. Prochain : intégration sécurisée en environnement de recette, synchronisation Git→SQLite avec journal et politique d'accès, hébergement à arbitrer selon coût et autorisations.
