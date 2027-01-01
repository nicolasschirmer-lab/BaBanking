# Maestro — Politique de relance (MAE-004)

## Décision technique
Une absence de run, un timeout, une erreur HTTP, une annulation ou une liste incomplète ne prouvent pas la non-exécution. Le transport GitHub actuel ne fournit pas de preuve positive de non-exécution. Il reste donc interdit de relancer automatiquement une soumission incertaine.

## Contrat cible
Un futur transport doit fournir une attestation définitive de non-exécution, authentifiée et liée au tenant, projet, run, tâche, agent, commit et tentative. L'attestation doit exclure une exécution tardive de la tentative précédente. Le vérificateur doit refuser les preuves expirées, étrangères, ambiguës ou rejouées. L'autorisation humaine ou de service habilité ne remplace jamais cette preuve.

## Critères de sortie P0
- Test d'une réponse perdue après acceptation : aucune double exécution.
- Test d'une recherche vide et d'une indisponibilité : blocage.
- Test d'une preuve étrangère ou falsifiée : refus.
- Test de deux autorisations concurrentes : une seule transition.
- Test de reprise après redémarrage : historique et commit conservés.
- Qualification réelle du transport et de la preuve par Sentinelle.

## Limites
Le stockage et l'orchestrateur de relance sont développés et testés avec preuves simulées. La preuve réelle et la protection contre une exécution tardive restent à implémenter. Aucun déploiement, aucune fusion, aucun changement de main.
