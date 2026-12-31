# Maestro Angular — TECH-MAE-007
Workspace isolé, issu de ed3006e. Le package racine et le frontend existant restent inchangés.
## Préparation
Vérifier la version Node utilisée en CI, la matrice officielle Angular/Node/TypeScript et choisir une version supportée. Générer ensuite le workspace Angular autonome avec lockfile et build reproductible.
## Incrément initial
Shell, navigation, adaptateur session, service HTTP typé, composant Reprise en lecture seule. Réutiliser les contrats API et ne pas déplacer les moteurs métier.
## Critères d'acceptation
Build reproductible, tests unitaires, parité des parcours, annulation des lectures obsolètes, isolation tenant/projet, aucun secret embarqué, accessibilité clavier, recette mobile et non-régression de l'existant.
Pas de déploiement, fusion ni dépendance installée à ce stade. Version Angular à déterminer après audit de compatibilité.
