# MAE-016 — Retour arrière après déploiement

Date : 31/12/2026. Prototype déterministe, isolé, sans commande distante.

## Besoin et critères
Après un incident, arrêter la diffusion et restaurer les installations effectivement touchées en ordre inverse de leurs tentatives. Une étape à la fois ; aucune progression après échec, résultat en attente, état inconnu ou preuve insuffisante. Même si la version déclarée n'a pas changé, l'installation peut avoir été partiellement modifiée : pas de présomption de restauration.

## Contrat
src/core/maestro-rollback.js / planRollback : tenantId, releaseId, incidentId, confirmation d'arrêt et instantané ordonné des tentatives réelles, avec identifiants uniques, versions avant/cible/observée, preuve d'observation et état. La sauvegarde doit être rattachée au tenant, à l'installation, à la tentative et à la version à restaurer ; vérification et essai de récupération déclarés. Approbation et qualification indépendantes liées à l'incident, release, cible et sauvegarde ; trois rôles distincts. Les résultats suivent strictement l'ordre inverse (identifiants, preuves, version restaurée, santé et intégrité). ready_for_review recommande une cible, waiting indique l'attente, blocked explique le refus ; complete signifie que toutes les tentatives fournies disposent d'un résultat déclaré vérifié.

Le plan n'effectue aucune restauration. Les entrées sont des assertions d'un futur serveur de confiance : la signature, la réalité des sauvegardes, l'ordre des tentatives, les identités, l'indépendance, le budget, la fraîcheur, les droits et les preuves restent à vérifier à l'exécution. En cas d'incertitude, arrêt et rapprochement manuel. Pas de garantie de restauration des opérations irréversibles, des données ou des migrations. Les résultats historiques doivent être enregistrés dans le journal durable et rapprochés avec l'inventaire réel ; pas de reprise automatique ni de persistance du plan à ce stade.

## Qualification locale
Branche feature/maestro-registry : 60 tests Maestro existants réussis, 16 nouveaux tests de rollback, total 76/76. Tests négatifs : isolement, identifiants et ordre, révocation, séparation des responsabilités, sauvegarde non vérifiée, versions incohérentes, échec/attente et résultat insuffisant ; absence de modification des entrées. Suite Maestro seule, pas de test end-to-end ni de restauration réelle. CI et qualification indépendante Sentinelle à vérifier.

Verdict : GO prototype de planification, NO-GO exécution ou diffusion client. MAE-017 télémétrie minimale en prochain jalon ; raccordement orchestration, preuves, historique, autorisations et inventaire à traiter avant toute exploitation.


## AUD-MAESTRO-3 — qualification intermédiaire de l'expiration des droits
Le planificateur exige désormais `nowMs` (horloge serveur UTC en millisecondes) et `approval.expiresAt` (date limite numérique entière et strictement supérieure à nowMs). En l'absence de date de référence, contexte invalide ; une approbation sans date, invalide ou expirée rend le plan bloqué, sans cible. L'approbation suivante est recontrôlée à chaque étape ; les restaurations historiques vérifiées ne deviennent pas invalides parce qu'une approbation expire ensuite. **Changement de contrat fail-closed :** tout appelant doit transmettre ces données depuis un serveur de confiance ; pas de valeur par défaut permissive. Commits 4cc32314b60f82f3cd07da2d36323288bdb9e180 et c735313b82b030beb50fa64fb27390d57b3b29bd. Résultat local : 20/20 tests du planificateur (18 existants, 2 nouveaux échouant avant correction). Contrôles de sauvegarde existants toujours verts. CI complète, fournisseurs de preuve et restauration réelle sur copie isolée restent à qualifier. GO prototype local; NO-GO exploitation. La PBI AUD-MAESTRO-3 reste ouverte.
