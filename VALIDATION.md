# Validation de la version 1.0

## Contrôles effectués

- 10 tests Node.js réussis : calcul de TAEG (cas taux nominal, frais, taux nul), amortissement et CRD final, affacturage/DSO, validation de processus, export BPMN, génération de spécifications et de cas, migration v0.2, cohérence des références, rendu de tous les sous-écrans.
- Syntaxe JavaScript des modules et du service worker vérifiée.
- Présence de chaque ressource PWA, chemin d'import et icône vérifiée.
- Archive ZIP contrôlée avant livraison.

La vérification interactive dans un navigateur réel n'a pas pu être effectuée dans l'environnement de génération (le binaire Chromium n'était pas disponible). Les tests unitaires ne certifient pas le fonctionnement complet d'une PWA ni la conformité réglementaire des simulations.

## Recette de déploiement recommandée

1. Créer un projet de démonstration depuis la vue d'ensemble.
2. Enregistrer un atelier et générer un questionnaire ; saisir une exigence.
3. Afficher l'exemple de processus, consulter les spécifications, ajouter les règles candidates.
4. Générer les cas de recette et modifier un statut ; contrôler la couverture.
5. Calculer un TAEG, générer un échéancier et télécharger le CSV ; calculer le DSO.
6. Exporter le workspace JSON et le réimporter après sauvegarde.
7. Recharger la page ; vérifier la persistance du projet.
8. Sur HTTPS, tester l'installation PWA puis le mode hors connexion.
9. Vérifier l'interface sur desktop et smartphone Android, notamment le menu.
