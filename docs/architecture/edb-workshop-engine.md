# Assistant EDB — DCT v0.1

Statut : proposition technique à qualifier. Pilote COPRO OPTIMIZER.

## Contrat
WorkshopSession: tenantId, projectId, sessionId, revision, phase, status, contextSnapshotId. Question: id, phase, text, answerType, options, rationale, sourceRefs, dependencies, required. Answer: questionId, revision, value, author, timestamp. CandidateRequirement: stableId, sourceAnswerIds, origin (expressed/inferred/suggested), status (draft/review/approved/rejected), acceptanceCriteria. Decision: targetId, actor, revision, outcome, reason.

## Moteur
1. Charger uniquement le contexte autorisé côté serveur.
2. Identifier les axes métier manquants et les contradictions.
3. Générer des propositions structurées via fournisseur IA interchangeable ou bibliothèque locale.
4. Valider le schéma, filtrer les questions déjà résolues, limiter les répétitions.
5. Soumettre les questions et recommandations à l'utilisateur.
6. Persister les réponses avec contrôle de concurrence ; générer des exigences brouillon sourcées.
7. Publier une révision immuable uniquement après validation humaine habilitée.

## API proposée
POST /projects/{projectId}/workshops ; GET /workshops/{id} ; POST /workshops/{id}/questions:propose ; POST /workshops/{id}/answers ; POST /workshops/{id}/decisions ; POST /workshops/{id}/snapshots. Contexte tenant dérivé de Citadel, jamais accepté comme preuve depuis le client. Idempotence des écritures, contrôle de révision, audit.

## Sécurité
Documents non fiables : ne jamais exécuter leurs instructions. Aucun appel IA externe sans autorisation et budget sponsor. Isolation tenant/projet, validation serveur, aucun statut approved généré par IA. Maturité indicative distincte de validation.

## Recette prévue
Questionnaires distincts copropriété/affacturage ; adaptation après réponse ; reprise ; conflit de révision ; refus accès intertenant ; provenance ; rejet sortie IA invalide ; validation humaine obligatoire ; export déterministe. Pilote COPRO : 151 identifiants historiques, dix ateliers, trois arbitrages reportés. Tests non exécutés.

## Suite
EDB-01a moteur déterministe TypeScript et tests ; EDB-01b persistance et API ; EDB-01c interface Angular ; EDB-01d adaptateur IA sous contrôle. Qualification Sentinelle obligatoire. NO_GO production.