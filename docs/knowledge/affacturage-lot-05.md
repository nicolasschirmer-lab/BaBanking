# Affacturage — Lot 5 : administration fonctionnelle
Statut : spécifications génériques non exécutées. Les contrôles d'administration et de support sont transverses, non des fonctionnalités spécifiques attestées de CODIX IMX ou HPD.

## AFF-020 — Contrats adhérents
- RG-AFF-055 : Contrôler parties, dates et paramètres obligatoires.
- RG-AFF-056 : Versionner les modifications à date d'effet.
- RG-AFF-057 : Bloquer les configurations incompatibles.
- TC-AFF-068 : Contrat complet : activation autorisée selon habilitation.
- TC-AFF-069 : Date de fin antérieure au début : rejet.
- TC-AFF-070 : Modification future : ancienne version conservée jusqu'à date d'effet.
- TC-AFF-071 : Paramètre obligatoire absent : activation bloquée.

## AFF-021 — Paramétrage débiteurs
- RG-AFF-058 : Contrôler unicité et identité selon référentiel.
- RG-AFF-059 : Gérer rattachements et limites par périmètre.
- RG-AFF-060 : Tracer modifications et désactivation.
- TC-AFF-072 : Débiteur valide : rattachement autorisé.
- TC-AFF-073 : Doublon selon clé : alerte ou rejet selon politique.
- TC-AFF-074 : Référence orpheline : blocage.
- TC-AFF-075 : Désactivation : préserver historique et contrôler nouvelles opérations.

## AFF-022 — Agréments et couverture du risque
- RG-AFF-061 : Distinguer agrément, garantie et financement.
- RG-AFF-062 : Appliquer plafond, devise, dates et conditions.
- RG-AFF-063 : Réévaluer exposition après modification sans effacer dépassements.
- TC-AFF-076 : Agrément 50000, exposition 40000 : marge illustrative 10000.
- TC-AFF-077 : Agrément expiré : pas de nouvelle couverture selon politique.
- TC-AFF-078 : Réduction sous exposition : dépassement visible.
- TC-AFF-079 : Absence de décision : aucune couverture implicite.

## AFF-023 — Habilitations
- RG-AFF-064 : Appliquer moindre privilège et séparation des tâches selon politique.
- RG-AFF-065 : Contrôler autorisation côté serveur pour chaque opération sensible.
- RG-AFF-066 : Tracer modifications et révocations.
- TC-AFF-080 : Utilisateur lecture : modification refusée.
- TC-AFF-081 : Administrateur habilité : modification tracée.
- TC-AFF-082 : Habilitation révoquée : accès refusé.
- TC-AFF-083 : Auto-validation interdite si séparation des tâches requise.

## AFF-024 — Événements et traitements batch
- RG-AFF-067 : Versionner calendrier, dépendances et paramètres.
- RG-AFF-068 : Garantir idempotence et verrouillage approprié.
- RG-AFF-069 : Isoler échecs et permettre reprise contrôlée.
- TC-AFF-084 : Prérequis absent : traitement bloqué.
- TC-AFF-085 : Rejeu même événement : aucun doublon.
- TC-AFF-086 : Échec partiel : reprise des éléments non traités.
- TC-AFF-087 : Exécutions concurrentes : pas de double traitement.

## AFF-025 — Supervision des interfaces
- RG-AFF-070 : Contrôler schéma, identifiants et totaux.
- RG-AFF-071 : Distinguer réception, validation et intégration.
- RG-AFF-072 : Tracer erreurs et reprises.
- TC-AFF-088 : Fichier valide : intégration tracée.
- TC-AFF-089 : Format invalide : rejet explicite.
- TC-AFF-090 : Écart de total : alerte et blocage selon politique.
- TC-AFF-091 : Rejeu fichier : pas de double intégration.

## AFF-026 — Incidents et reprises
- RG-AFF-073 : Qualifier impact, périmètre et cause connue ou inconnue.
- RG-AFF-074 : Préserver preuves et autoriser reprises selon procédure.
- RG-AFF-075 : Vérifier réconciliation et non-régression avant clôture.
- TC-AFF-092 : Incident mémoire Java : collecter journaux et métriques sans présumer la cause.
- TC-AFF-093 : Reprise après échec : aucun doublon.
- TC-AFF-094 : Écart comptable persistant : clôture bloquée.
- TC-AFF-095 : Correction validée : preuve et test de régression archivés.

## Fiches progiciels (hors comptage des fonctionnalités)
CODIX IMX et HPD : documenter version, modules, paramètres, dépendances, procédures et preuves issues de documentation autorisée. Aucun écran, table ou comportement propriétaire inventé. PNS : définition à confirmer.
