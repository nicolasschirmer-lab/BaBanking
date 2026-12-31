# REGULA V0.4 — Corpus réglementaire persistant
Prototype documentaire, non homologué.

## Choix d'architecture
SQLite (bibliothèque standard Python) est retenu pour la V0.4 : transactions ACID, clés étrangères, indexes, réouverture et sauvegardes sans serveur ni dépendance. Le registre est séparé du moteur Node de règles (toujours limité aux démonstrations). Le stockage initial ne couvre que les CIDs Code de la consommation et Code monétaire et financier de l'importeur LEGI. Une archive peut contenir des articles d'autres codes ; seul le périmètre est indexé, les octets compressés complets sont conservés comme preuve privée, sans publication GitHub.
- `archives` : SHA-256, identité de fichier, date d'observation UTC, provenance, métadonnées et archive brute BLOB.
- `observations` : un chemin XML par archive, ID de version LEGI, code, numéro, période, empreinte XML, empreinte sémantique, texte et références. Les indexes servent à retrouver les versions par ID et date.
- `PRAGMA user_version=1` : toute version inconnue est refusée ; migration explicite à développer.
- Import transactionnel par delta, contrôle des bornes de taille avant import, parsing d'une copie privée des octets effectivement inscrits en base. Une erreur fatale d'archive n'écrit rien ; des erreurs sur certains articles sélectionnés restent consignées comme import PARTIAL, jamais comme corpus complet.
- Réimport du même nom et SHA : DUPLICATE, aucune nouvelle observation et première date conservée. Même nom avec SHA différent : conflit conservé, comparaison des archives concernées bloquée. Même ID avec un contenu, une période, un état ou une filiation différente : variantes conservées, aucune préférence implicite pour la version la plus récente.

## Consultation CLI
Les commandes sont exécutées depuis `projects/regula` avec Python 3.10+ et Node 20+ (pour les tests JS).
```bash
python3 corpus.py --db .regula/corpus.sqlite3 init
python3 corpus.py --db .regula/corpus.sqlite3 ingest --local .regula/legi/LEGI_20261120-222218.tar.gz
python3 corpus.py --db .regula/corpus.sqlite3 stats
python3 corpus.py --db .regula/corpus.sqlite3 history --code LEGITEXT000006072026 --article L612-1
python3 corpus.py --db .regula/corpus.sqlite3 lookup --code LEGITEXT000006072026 --article L612-1 --date 2026-12-31
python3 corpus.py --db .regula/corpus.sqlite3 changes --from 2026-01-01 --to 2028-12-31
python3 corpus.py --db .regula/corpus.sqlite3 verify --deep
python3 corpus.py --db .regula/corpus.sqlite3 backup --destination .regula/backup.sqlite3
```
`ingest --download NOM_DELTA` utilise le canal DILA ouvert et le catalogue de fichiers documenté dans DIFF_LEGI.md ; le fichier téléchargé est conservé dans le répertoire privé. Maximum 10 archives par appel ; une transaction par archive, pas une transaction globale du lot. Les rapports et sauvegardes locaux doivent rester privés ; l'extension .sqlite3 est exclue de Git.

### Deux axes temporels
- `--date YYYY-MM-DD` : date documentaire recherchée, selon la période LEGI [DATE_DEBUT, DATE_FIN). L'année 2999 peut représenter une borne conventionnelle du fonds ; elle n'est pas une garantie de droit futur.
- `--known-at 2026-12-31T12:00:00+01:00` : sélection des seules archives effectivement enregistrées au plus tard à cette heure (UTC normalisé). Si absent, heure courante. Une archive datée du passé, importée aujourd'hui, ne peut pas être présentée comme déjà connue avant son import. Ce mécanisme historise la connaissance **de Regula**, non celle de l'administration.
La restitution contient toujours une provenance et un avertissement de couverture partielle. DOCUMENTARY_MATCH signifie une unique version documentaire observée dans le périmètre et à la date, non une confirmation de droit. INDETERMINATE indique absence de version, conflit d'archives, conflit de version ou chevauchement. L'historique contient les variantes et preuves. L'état source exactement observé MODIFIE_MORT_NE est conservé comme non sélectionnable, y compris si ses dates sont inversées ; les liens qui le référencent ne provoquent plus le rejet des versions normales. Aucun autre état inconnu à période incohérente n'est accepté. Cette règle technique ne constitue pas une interprétation juridique de cet état. Le rapport `changes` reconstitue les rapprochements à partir du corpus cumulé et ignore explicitement les archives dont l'identité est conflictuelle ; les candidats restent REVIEW_REQUIRED. Il ne valide ni n'applique de règle.

## Intégrité et sauvegarde
`verify` réalise les contrôles SQLite, de clés étrangères, des empreintes des archives et des textes, et de cohérence des indexes. `--deep` relit les archives et compare chemin, empreintes et données d'article sélectionné, métadonnées du lot, suppressions et erreurs. La sauvegarde cohérente SQLite ne peut pas écraser un fichier existant et vérifie le schéma et l'intégrité de la copie. Accès concurrent : transactions SQLite et délai d'attente 10 s ; tests de rollback, pas de qualification multi-processus en charge.
La base de démonstration est un fichier privé sur disque ; elle n'est pas un stockage partagé ni un registre probant face à un administrateur. Les empreintes détectent des altérations locales, pas une falsification coordonnée des données et des empreintes. Les téléchargements locaux gardent l'indication LOCAL_FILE_UNVERIFIED, même en cas d'observation antérieure externe ; un nouvel import identique ne réécrit pas la provenance. L'authentification, les habilitations, migrations, rétention, exploitation, sauvegardes automatiques et source complète de référence sont à traiter avant production.

## Limites de couverture
Les deltas archivés sont une sélection, pas le fonds global LEGI. Une absence de version ne prouve pas l'absence de disposition. Les instructions de suppression technique sont conservées sans déduction d'abrogation. Les dates de publication JORF, dispositions transitoires, l'interprétation et la validation juridique restent à instruire, ainsi que l'indexation pleine page des actes JORF. Aucun résultat de conformité prérempli, aucune activation de règles réelles. En V0.4, la consultation est en CLI/JSON et les intégrations métier Maestro/Éclaireur/Sentinelle/BA Banking ne sont pas effectives.

## Évolution V0.5
Le schéma 1 décrit ici est conservé comme référence V0.4. V0.5 ajoute les manifestes et journaux de synchronisation au schéma 2, via migration explicite sur une copie sauvegardée. Voir [SYNC.md](SYNC.md). La sauvegarde V0.5 inclut les historiques de catalogue et de synchronisation.
