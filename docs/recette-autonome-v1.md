# Recette autonome V1

Statut : spécification, non implémentée.

## Parcours prioritaires
- Créer un projet, saisir une exigence, générer un cas de test, enregistrer son résultat, recharger et vérifier la persistance.
- Vérifier les calculateurs TAEG, amortissement et affacturage avec des jeux de référence indépendants et des entrées invalides.
- Vérifier la navigation et les formulaires sur mobile, tablette et ordinateur.

## Exécution
Conserver npm test. Ajouter une suite navigateur Playwright isolée, avec données fictives, captures et traces en cas d'échec. Ne pas utiliser de données bancaires réelles.

## Qualification
Chaque anomalie doit comporter scénario, attendu, obtenu, preuve, version et gravité. Un échec bloque la qualification du périmètre. Aucun test exécuté ne vaut pas réussite. Vérifier les références orphelines et les périmètres incomplets. Recalculer la qualification après modification des résultats.

## Correction et capitalisation
Reproduire l'anomalie, ajouter un test de régression, corriger sur une branche dédiée, rejouer les suites et documenter la cause. Les règles financières exigent une référence métier indépendante. Ne pas modifier automatiquement les attendus pour rendre les tests verts. Pas de fusion automatique en production.
