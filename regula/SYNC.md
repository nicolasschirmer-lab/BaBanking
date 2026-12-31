# REGULA V0.5 — Synchronisation incrémentale LEGI
Prototype de constitution du corpus documentaire. Aucun résultat de conformité ni activation réglementaire.

## Migration et utilisation
Le registre SQLite V0.4 utilisait `PRAGMA user_version=1`. V0.5 ajoute les tables `catalog_attempts` et `sync_runs` et passe explicitement au schéma 2. La migration vérifie les tables de départ et l'intégrité, conserve l'ensemble des archives/observations existantes, puis ajoute les tables par transaction. L'ancienne base reste utilisable avec la version antérieure si elle est conservée à part. Migrer une copie vérifiée plutôt que l'unique sauvegarde.
```bash
python3 corpus.py --db .regula/corpus.sqlite3 migrate
python3 sync.py --db .regula/corpus.sqlite3 discover
python3 sync.py --db .regula/corpus.sqlite3 plan --from 2026-12-28 --to 2026-12-30 --limit 2
python3 sync.py --db .regula/corpus.sqlite3 run --from 2026-12-28 --to 2026-12-30 --limit 2
python3 sync.py --db .regula/corpus.sqlite3 status
python3 sync.py --db .regula/corpus.sqlite3 verify --deep
python3 corpus.py --db .regula/corpus.sqlite3 backup --destination .regula/backup-v05.sqlite3
npm run test:all
```
`sync.py` est une exécution ponctuelle répétable, non un démon lancé en arrière-plan. Python 3.10+ avec verrou POSIX (Linux/Unix) et fuseau Europe/Paris pour le diagnostic de fraîcheur. Pas de dépendance externe ni d'authentification réseau pour le canal open data DILA. En cas de production future, prévoir une exécution planifiée sur un stockage persistant partagé, avec identités, budget, supervision, sauvegarde et reprise.

## Catalogue et fenêtre
Source fixe : https://echanges.dila.gouv.fr/OPENDATA/LEGI/ ; collecte HTTPS, sans redirection, titre de répertoire attendu, octets bornés à 2 Mio. Seuls les liens relatifs au format exact LEGI_YYYYMMDD-HHMMSS.tar.gz sont sélectionnés. Les gros fonds globaux (Freemium_legi_global_...) sont signalés mais volontairement exclus du téléchargement par ce mécanisme.
Les noms et dates sont des étiquettes d'archive, pas des dates de publication ou d'effet d'une règle. L'index visible est partiel et sa rétention peut varier. Le rapport distingue :
- PENDING : delta actuellement listé, non importé ;
- IMPORTED : delta déjà enregistré sans erreur de parsing sélectionné ;
- PARTIAL : import enregistré avec erreurs de parsing à traiter ;
- CONFLICT : même nom d'archive avec plusieurs empreintes, non arbitrées ;
- historique : delta autrefois listé mais absent du catalogue actuel. Aucun téléchargement par URL devinée ; s'il n'est pas résolu, alerte HISTORICAL_GAP ;
- jour sans entrée listée : information sur le catalogue, **pas preuve qu'une publication manque**.

La sélection est chronologique dans la fenêtre explicite (366 jours maximum) et bornée à 1–5 deltas par exécution (2 par défaut), 32 Mio compressés par tentative ; le plafond cumulé théorique est affiché avant traitement. La première étape de `run` est toujours une nouvelle découverte en ligne. Une erreur de catalogue bloque toutes les récupérations ; une observation précédente ne masque pas l'échec. Pas de collecte du fonds complet, ni de réinterrogation automatique des archives déjà importées : un changement de contenu sous le même nom sera détecté lors d'un import explicite différent, pas par ce rapprochement de noms.

## Fraîcheur et reprise
Politique indicative du prototype : catalogue valide pendant 24 h, avertissement si dernier nom de delta daté de plus de 3 jours (date Europe/Paris). Ces seuils sont des choix d'exploitation, et non une obligation de publication. Les catalogues OK sont archivés intégralement avec empreinte et manifeste ; les erreurs sont journalisées sans faux succès. Le rapport identifie aussi les entrées anciennement listées mais disparues.
Un verrou POSIX empêche deux synchronisations simultanées ; SQLite assure la transaction par import. Si le processus s'interrompt, la tentative de reprise constate l'état RUNNING ancien et le clôt comme INTERRUPTED, puis recalcule les deltas encore manquants d'après les archives réellement commitées. Les fichiers téléchargés sont temporaires ; les octets intègres sont gardés dans le registre. Une erreur de téléchargement reste PENDING et peut être retentée lors d'un prochain run ; PARTIAL/CONFLICT exigent une revue, sans boucle automatique de réimport. Les écritures de catalogue, de journal et d'archives restent distinctes ; la réconciliation au prochain run évite le double import en cas d'interruption entre elles.

## Contrat événementiel proposé à Maestro
La sortie JSON de `sync run` est un événement de type `regula.corpus.sync.completed.v1`, schemaVersion=1. Champs : runId, catalogAttemptId, startedAt, finishedAt, status, discovery, initialPlan, attempts, finalPlan, corpusSummary, activatesRule=false, requiresLegalReview=true. Un événement interrompu peut ne pas contenir finalPlan/corpusSummary. Les traces restent enregistrées dans la base. Il s'agit d'un contrat local préparé, pas d'un bus Maestro déjà branché.
- COMPLETED_WINDOW : toutes les entrées visibles dans la fenêtre sont importées, aucune erreur/conflit du corpus identifié dans le rapport ; pas de garantie de couverture normative.
- NO_WORK : aucune nouvelle archive sélectionnée ; fenêtre visible déjà satisfaite.
- PROGRESS : limite atteinte, des archives visibles restent en attente.
- PARTIAL : erreur de téléchargement, archive partielle/conflictuelle, lacune historique connue ou corpus en revue.
- BLOCKED : source catalogue indisponible/inexploitable.
- NO_VISIBLE_DELTA : aucune archive actuellement visible pour la fenêtre.
- INTERRUPTED : exécution précédente interrompue ; replanification requise.
Codes CLI run : 0 COMPLETED_WINDOW/NO_WORK/PROGRESS ; 2 blocage, partiel ou pas d'archive visible ; 1 erreur d'exécution/intégrité. Status/plan renvoient 2 si catalogue inexploitable ; les autres alertes restent explicites dans le JSON. Le résultat ne signifie jamais GO production juridique.

## Sécurité et limites
Les archives, catalogues collectés et fichiers SQLite sont privés et exclus de Git. `sync verify` vérifie le corpus ainsi que les empreintes des catalogues, le manifeste reparsé et la cohérence du journal d'exécution ; la sauvegarde est vérifiée par SQLite et peut être relue avec le code V0.5. Pas de preuve opposable face à un administrateur, de base réglementaire exhaustive, de collecte périodique active, de droits d'accès multi-utilisateurs, de quota long terme ou de rétention automatique. Le JORF, les dispositions transitoires, l'interprétation, la qualification humaine et les intégrations effectives avec BA Assistant, Maestro, Éclaireur et Sentinelle demeurent à construire.
