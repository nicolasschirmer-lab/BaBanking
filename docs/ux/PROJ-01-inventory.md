# PROJ-01 — Inventaire et parité

Ticket #57. Inspection du project-store.ts sur feature/baba-ux-angular, blob 93e8c307940cd530403128887fd35b0b1432652d.

## Existant vérifié
- Stockage local ba-v2 : projects, active ; projet id, name, docs, champs inconnus préservés.
- Création : nom non vide après trim, UUID, sélection automatique.
- Sélection : identifiant existant ou null.
- Sauvegarde : Besoins, Modélisation, Recette, Référentiel ; contrôle projet actif.
- Données invalides : refus de modification ; écriture avant retour de succès.

## Écarts cible
Recherche, filtres, fiche, métadonnées, archivage et liens de traçabilité absents du store inspecté. Ne pas inventer les statuts historiques. Métadonnées nouvelles optionnelles, migration additive, préserver les champs inconnus et identifiants. Aucun effacement de ba-v2 ni des diagrammes ba-diagram-* (clé historique à revérifier dans editor.js avant migration). Stockage local non assimilable à une isolation multi-tenant ; concurrence inter-onglets à traiter.

## Critères de parité
P01 lecture historique ; P02 création valide ; P03 rejet nom vide ; P04 sélection ; P05 sauvegarde documents ; P06 conservation champs inconnus ; P07 refus corruption ; P08 échec écriture sans faux succès ; P09 conservation diagrammes ; P10 responsive trois supports. Tous NOT_RUN. Inventaire limité au store ; inspection interface, éditeur et tests restante. Verdict NO_GO pour migration destructive, fusion ou déploiement.
