# ARCH-REF-001 — Première campagne de refactoring concrète BA / Maestro

31/12/2026 — intervention manuelle du Tech Lead en branches de recette. Rattachée au mandat MAE-026. Pas d'agent d'exécution autonome ni de fusion/déploiement. Baselines Git contrôlées :
- Maestro `5e3e96781b770d7d98ea75539652a122551c4b3b`
- BA `cd3b75090e825c2af6d7ad0a23e5ce9b349dfaef`

## Changements
1. Maestro : remplacer les recherches répétées d'éligibilité des installations par des ensembles; conserver les critères, l'ordre de passage et tous les refus. Pour n installations et m résultats, l'indexation évite le parcours n×m ; mémoire supplémentaire O(n).
2. BA : indexer les campagnes déjà validées et leur total de cas passés; refuser références futures/orphelines, incohérences, doublons. Complexité du contrôle des références ramenée de potentiellement quadratique à linéaire en campagnes/cas, mémoire supplémentaire O(n).
3. BA : rattacher/créer un projet après une seule validation du workspace et validation complète du catalogue. Ne plus cloner chaque backlog central pour préparer un rattachement ; cloner uniquement le workspace local de retour. Le catalogue reste inchangé ; contrôles de liaison conservés.
4. Socle commun : deux prédicats strictement identiques dans un fichier partagé `src/core/validation-primitives.js`, présent à l'identique sur les deux branches. 19 définitions locales remplacées par imports (16 Maestro, 3 BA). Les règles de validation métier restent dans leurs modules. Le service worker BA précache le nouveau module; cache de recette versionné.

## Mesures reproductibles
Node v24.24.0 Linux x64; 2 itérations de chauffe, 7 mesures alternées, médiane. Même fixture synthétique et comparaison profonde des résultats avant mesure ; ni temps réseau ni données réelles client. Durées propres à cette machine, non garanties ailleurs. Pas de mesure mémoire ni d'économies monétaires démontrées.

| Traitement | Charge synthétique | Avant (médiane ms) | Après (médiane ms) | Facteur |
|---|---|---:|---:|---:|
| Planification du déploiement | installations: 10000, resultats: 9999 | 364.410 | 6.472 | 56.30× |
| Contrôle de l’historique qualité | campaigns: 6000, orchestrations: 3000 | 63.078 | 11.255 | 5.60× |
| Rattachement d’un projet | projects: 30, items: 45000 | 55.673 | 8.799 | 6.33× |

Script versionné : `node scripts/refactor-benchmark.mjs maestro <checkout-baseline> <checkout-candidat>` ou `portfolio` pour BA. Comparaison en charge locale : tests d'égalité des résultats inclus. Les tailles ci-dessus sont des scénarios de charge, pas le portefeuille réel.

## Qualification
- Avant : Maestro 169, BA Node 73, Python 36, tous réussis sur périmètre local matérialisé.
- Après : Maestro 174/174 (+5), BA Node 80/80 (+7), Python 36/36. 290 tests locaux au total.
- Tests ajoutés : bornes des prédicats partagés, ordre de déploiement, éligibilité et isolation ; association sans mutation, validation de l'ensemble du catalogue, historiques longs, incohérences et références futures, contrat de précache. Le service worker est testé avec un mock, pas avec un véritable navigateur hors ligne.
- GO recette technique locale ; NO-GO production tant que CI distante, qualification indépendante, E2E navigateur et intégration des branches ne sont pas attestés. Aucun changement de règle métier, contrat API, base de données ou tarif prévu. L'équivalence de résultat est vérifiée sur fixtures et tests, pas prouvée formellement pour tout objet JS.
