# SPEC-01 — Référentiel universel des exigences
Statut: brouillon, pilote COPRO OPTIMIZER.
Chaque exigence possède tenantId, projectId, requirementId opaque stable, revision entière, titre, description, type (business,functional,nonfunctional,rule), priorité, statut (draft,review,approved,retired), source, critères d'acceptation identifiés, dépendances et auteur/horodatage serveur.
Les révisions publiées sont immuables. Les livrables EDB/SFG/SFD/US/BPMN/UML/recette référencent les identifiants et révisions exacts. Une modification déclenche une analyse d'impact; aucune réécriture silencieuse des livrables approuvés.
Les liens sont limités au tenant/projet autorisé; partage transverse explicite et versionné uniquement. Citadel fournit le contexte de confiance. Les identifiants fournis par le client ne constituent pas une autorisation.
Génération déterministe à partir d'un instantané; toute suggestion IA est brouillon, provenance conservée, validation humaine avant approbation. Pas d'appel payant sans sponsor.
Exemple synthétique COP-REQ-001: importer un CSV comptable et conserver la provenance de chaque ligne. Critères: mapping explicite, rejet des lignes invalides, rapport des erreurs, aucune suppression silencieuse. Liens cibles: COP-002, SFD import, US import, tests de recette.
Acceptation SPEC-01: unicité, immutabilité, validation de liens, rejet intertenant, traçabilité source-vers-test, export reproductible. Éclaireur recette; Sentinelle qualification indépendante. NOT_EXECUTED / NO_GO production.
