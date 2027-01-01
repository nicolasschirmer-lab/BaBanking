# TECH-IND-006 — Incrément 5 : tests négatifs HTML/SQL ciblés
01/01/2027. Parent vérifié : [BA PR #38](https://github.com/nicolasschirmer-lab/BaBanking/pull/38), commit aa5a0f1cd6cc67ca2c22936bc7fd5615d4a57015, arbre c01cc667450cf46dfdc58f07ac268c83696e3005. Aucun changement de code applicatif, workflow, lock, SBOM, catalogue, R84 ou branche principale. Tests sur données synthétiques ; bases SQLite jetables et HTTP loopback uniquement.

## Résultats
| Contrôle | Nombre | Résultat local |
|---|---:|---|
| JavaScript historique | 174 | 174 réussis |
| JS négatifs HTML : attribut, erreur, numérique, formulaire fixe, libellé SVG et import JSON | 6 | 6 réussis (Node, DOM simulé) |
| Python/SQLite historique | 61 | 61 réussis |
| SQL négatifs : données littérales, identifiants/révisions/commit invalides, routes HTTP encodées, baseline init/append | 4 | 4 réussis |
| Navigateur réel indépendant | 3 nouveaux scénarios prévus | NON EXÉCUTÉS |

Commandes reproductibles : `node --test --test-reporter=tap core.test.js render.test.js tests/*.test.js` (180/180) ; `python3 -m unittest -v portfolio_server.test_portfolio portfolio_server.test_sync` (65/65). Aucun skip/fail. Les contrôles SQL refusent les contextes injectés, conservent les valeurs littérales et les invariants de révision/isolation ; les journaux de rejet peuvent évoluer. Les deux appels executescript signalés construisent le DDL à partir de constantes, non des entrées testées. Cette preuve ne couvre pas toutes les requêtes SQL.
Les tests JS vérifient les chaînes échappées, les appels de rendu et les usages textContent sur un DOM simulé ; ils ne démontrent pas l'absence de XSS dans un navigateur. Un test du catch utilise une exception synthétique pour atteindre le sink. Contrôle de sensibilité sur copie jetable : remplacer esc par une conversion brute fait échouer SEC-HTML-01 et SEC-HTML-03 (2 échecs attendus sur 6) ; aucun mutant conservé. Environnement : commande chromium présente mais binaire absent ; Playwright non installé, pas d'installation réseau. Les scénarios réels devront être exécutés par Sentinelle sur le nouveau SHA (pas de réutilisation de la qualification de PR37/38). Le triage des six alertes de littéraux précédentes reste documenté chez Architecte, pas d'exemption générale.

## Statut et limites
Les 11 emplacements remontés par le scan demeurent des points de revue ; 5 HTML/SQL ont désormais des tests négatifs ciblés, sans preuve de vulnérabilité exploitable dans ce périmètre. Aucun changement de code métier requis par ces tests. SAST complet, recherche de secrets et historique complet, CVE et campagne navigateur indépendante non réalisés. NO_GO exploitation et fusion. Aucun engagement financier.
