# MAE-028 — Circuit de traitement des anomalies
## Objectif
Réutiliser le registre commun MAE-027 pour orchestrer affectation, correction isolée, rejeu, et décision de clôture par rôles distincts. Aucune autorisation de mise en production.

## Critères d'acceptation
- Maestro affecte Architecte sans écraser un propriétaire différent. Un seul circuit actif par exigence et périmètre.
- Politique MAE-006 réévaluée avant chaque appel et après réponse ; classification MAE-026 réservée aux corrections techniques réversibles, sans coûts ni impacts centraux, métier, sécurité, migration ou production. Identités et preuves établies par l'hôte de confiance.
- Une proposition liée à la branche isolée et au commit de départ, preuve de diff et de récupération ; rejet des réponses non liées à la tâche.
- Éclaireur rejoue le commit et la suite de référence ; aucun saut, couverture minimale, cible et contrats valides avant qualification. Échec : réouverture et nouvelle tentative plafonnée (1 à 5) ; couverture insuffisante : arrêt.
- Sentinelle est un sujet distinct, décision explicite et liée au rapport récent. NO-GO laisse l'anomalie à rejouer. Pas de clôture automatique du reste du backlog.
- Rejeu inscrit exclusivement dans les données de recette de l'exigence ; aucun changement de statut de livraison.
- Version du registre et réservation atomique avant appel. Conflit ou interruption en cours d'appel : tâche réservée, aucune réexécution implicite ; réconciliation opérateur à développer.
- Tests ciblés, non-régression et démonstration Git/Node sans remote ni modification de main.

## Implémentation
`src/core/maestro-anomaly-circuit.js` expose un orchestrateur à adaptateurs injectés et un magasin mémoire CAS. `recordRequirementReplay` du registre portable applique le résultat sans toucher au statut de livraison. Journal et preuves conservés dans le magasin pendant sa durée de vie. `scripts/anomaly-circuit-recipe.mjs` réalise un défaut synthétique, une correction effective sur branche, le rejeu puis une vérification additionnelle par un autre rôle logique.

## Limites et prochaine étape
Les adaptateurs de recette sont scriptés et de confiance, pas des agents externes indépendants ; les empreintes référencent des preuves fournies, pas une signature ni un audit externe. Le magasin mémoire est volatil : implémenter une persistance transactionnelle sécurisée, des identités vérifiées, conservation des artefacts, réconciliation des tâches réservées et reprise explicite après NO-GO ou blocage. Les anomalies liées à une même exigence ne sont pas clôturées en masse. Pas d'API de mutation distante, pas de déploiement, pas de fusion. Qualification locale du prototype uniquement.
