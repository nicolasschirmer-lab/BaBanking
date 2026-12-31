# REGULA — Backlog, exigences et qualification
Projet : REGULA | Responsable technique : Architecte | Pilotage cible : BA Assistant | Assurance qualité cible : Sentinelle

| ID | Priorité | Exigence / PBI | Critère d'acceptation | État V0.5 |
|---|---|---|---|---|
| REG-001 | P0 | Référencer une source et figer son contenu | ID unique, date, nature, URI, empreinte et rejet hors liste | Prototype réalisé |
| REG-002 | P0 | Versionner les règles | Mutation interdite, dates effectives, coexistence historique et remplacement explicite | Prototype réalisé |
| REG-003 | P0 | Workflow de qualification | Aucune exécution avant proposition, tests et approbation indépendante | Prototype réalisé, identités fictives |
| REG-004 | P0 | Moteur d'exécution déterministe | Comparaison exacte, unités explicites, réponse indéterminée si absence de règle/donnée | Démo réalisée |
| REG-005 | P0 | Analyse d'impact | Retour des règles et applications dépendantes d'une preuve | Prototype réalisé |
| REG-006 | P0 | Registre durable | Relecture/rejeu, sauvegarde, migrations, contrôle de concurrence et intégrité | À développer |
| REG-007 | P0 | Connecteurs de publications | Import autorisé, conservation source brute, empreinte, dédoublonnage, erreurs, retries | Prototype : 4 pages accessibles + canal LEGI open data validé |
| REG-008 | P0 | Veille et différentiel | Détecter un changement, version et date de publication, alerte d'obsolescence, aucune activation implicite | Partiel : empreintes, alertes, fraîcheur et dates LEGI ; interprétation non validée |
| REG-009 | P0 | Habilitations et preuve d'approbation | Séparation des rôles authentifiés, journal durable, requalification | À développer |
| REG-010 | P0 | Référentiel crédit | Règles documentées et validées: périmètre, exclusions, dates, sources primaires, calculs et tests frontières | À spécifier avec référent |
| REG-011 | P0 | Référentiel frais bancaires | Distinguer plafonds réglementaires et grilles contractuelles, contrôler typologie et bénéficiaires | À spécifier avec référent |
| REG-012 | P1 | Adaptateur Maestro | Contrats d'événements, idempotence, reprise, métriques, routage aux agents | À intégrer |
| REG-013 | P1 | BA Assistant | Créer fiches projet/exigences, liens aux sources, tests, anomalies, statut | À intégrer |
| REG-014 | P1 | Éclaireur / Sentinelle | Envoi des scénarios, preuve d'exécution, validation GO/NO-GO, traçabilité | À intégrer |
| REG-015 | P1 | Affacturage / e-invoicing | Nouvelles familles qualifiées sans modifier le noyau | À spécifier |
| REG-016 | P1 | Portail de veille | Filtres, alertes, diff, dates, export et lecture du référentiel | À développer |
| REG-017 | P1 | Sécurité, RGPD, disponibilité | Protection des données, permissions, sauvegardes, gestion d'erreur, niveau de service | À qualifier |
| REG-018 | P2 | Commercialisation | Analyse juridique, marché, coûts, modèle tarifaire et pilote | À étudier |

## Contrat cible d'intégration (non implémenté)
- Événement `regula.source.observed.v1` : sourceId, sourceDigest, publisher, observedOn, publishedOn.
- Événement `regula.change.proposed.v1` : ruleId/version, sourceId, scope, effective date, impact, status.
- Événement `regula.qualification.completed.v1` : ruleId/version, test IDs, verdict, evidence references.
- Événement `regula.rule.approved.v1` : ruleId/version, reviewer identity, approval date, qualification references.
- Requête d'évaluation : règle, données minimales, unités, périmètre, date événement et date de connaissance. Retour indéterminé si couverture manquante.

## Risques
| Risque | Mesure |
|---|---|
| Interprétation juridique erronée | source primaire, revue compétente indépendante, blocage par défaut |
| Réforme non détectée / publication tardive | surveillance, suivi fraîcheur et échec collecte, aucune mise à jour silencieuse |
| Confusion date publication/application | dates distinctes, règles transitoires, tests frontières |
| Données financières confidentielles | moteur paramétré sur données minimales ; pas de stockage client dans le référentiel |
| Régression transversale | qualification Éclaireur / Sentinelle sur toutes les applications impactées |
| Règle approuvée mais obsolète | version et validité explicites, gestion des remplacements et abrogations, arrêt contrôlé |

## Nouveaux PBI V0.2

| ID | Priorité | Objet | État |
|---|---|---|---|
| REG-019 | P0 | Journal de veille persistant, dédoublonnage des snapshots, verrou et intégrité | Prototype testé |
| REG-020 | P0 | Connecteur PISTE/JORF structuré : accès autorisé, identifiant texte/version, quotas, pagination et tests | Alternative DILA LEGI opérationnelle ; JORF et PISTE restent à développer |
| REG-021 | P0 | Différentiel juridique structuré et qualification des faux positifs de présentation | Partiel : différentiel textuel LEGI en revue, pas d’interprétation juridique |
| REG-022 | P1 | Planification, suivi des échecs, rétention, exploitation et monitoring | À développer |
| REG-023 | P0 | Recette de collecte HTTP réelle sur chacune des sources et traitement des redirections | Partiel : 4/6 OK, deux HTTP 403 Légifrance |

## Qualification locale V0.2
49 tests locaux réussis (26 + 23), données synthétiques ; aucune activation de règles réelles.

GO démonstration technique uniquement si suite verte ; NO-GO production. Aucun résultat de recette juridique et aucun verdict Sentinelle indépendant n'ont été produits.

## Nouveaux PBI V0.3
| ID | Priorité | Objet | État |
|---|---|---|---|
| REG-024 | P0 | Import sécurisé DILA LEGI et rapprochement des versions | Prototype testé réel |
| REG-025 | P0 | Rattachement des actes JORF, preuve de publication, dispositions transitoires et exceptions | À développer |
| REG-026 | P0 | Fonds de référence et suivi chronologique des deltas : manifestes, historique des versions, fraîcheur et rejouabilité | Partiel : SQLite, historique et rejeu des deltas importés ; fonds de référence à constituer |
| REG-027 | P0 | File de revue durable, qualification des conflits, recodifications, fins/abrogations et suppressions de données | À développer |
| REG-028 | P1 | Export des brouillons d'exigences/tests à BA Assistant et événements Maestro ; routage métier fin | Candidats JSON prêts, intégration à réaliser |

## Qualification locale V0.3
77/77 tests locaux (49 JS + 28 Python). Recette DILA réelle : 83 versions, 5 différences rapprochées sur un delta dans une fenêtre historique/future explicite. Voir [QUALIFICATION_V03.md](QUALIFICATION_V03.md). GO démonstration documentaire uniquement ; NO-GO production réglementaire.

## Nouveaux PBI V0.4
| ID | Priorité | Objet | État |
|---|---|---|---|
| REG-029 | P0 | Schéma versionné et import transactionnel des archives/observations | Prototype réalisé |
| REG-030 | P0 | Consultation à une date documentaire et une date de connaissance, historique et preuve | Prototype réalisé |
| REG-031 | P0 | Détection des conflits d'archives/version, rapprochements cumulés sans activation | Prototype réalisé |
| REG-032 | P0 | Vérification intégrité et sauvegarde/restauration SQLite | Prototype réalisé |
| REG-033 | P0 | Automatisation des manifestes/deltas, contrôle des lacunes, stratégie de chargement initial, rétention | Partiel : découverte et rattrapage borné ; fonds global et planification à traiter |
| REG-034 | P1 | API et revue métier durable, intégration BA/agents et habilitations | À développer |

## Qualification locale V0.4
110 tests locaux réussis (49 JS + 31 LEGI + 30 corpus). Trois deltas cumulés, 166 versions dont une explicitement non sélectionnable, dix différences textuelles à revoir, aucune erreur de parsing après correction. GO prototype documentaire et persistance ; NO-GO production réglementaire.

## Nouveaux PBI V0.5
| ID | Priorité | Objet | État |
|---|---|---|---|
| REG-035 | P0 | Découverte du répertoire DILA, manifeste horodaté, intégrité | Prototype testé |
| REG-036 | P0 | Rapprochement visible/importé, trous connus et rapports de fraîcheur | Prototype testé |
| REG-037 | P0 | Récupération bornée, reprise, erreurs et absence de doublons | Prototype testé |
| REG-038 | P0 | Migration SQLite explicite, journal durable | Prototype testé |
| REG-039 | P1 | Contrat JSON d’événement Maestro et suivi des exécutions | Préparé, non intégré |
| REG-040 | P0 | Chargement initial segmenté du fonds LEGI, suivi des rétentions et couverture par code, stratégie de niveau de service | À développer |
| REG-041 | P1 | Planification effective, supervision et déploiement privé | À développer |
| REG-042 | P0 | Requalification traçable des archives partielles, périodes incohérentes, preuve JORF, réanalyse sans rétroactivité des dates de connaissance | Bloquant : 41 rejets réels |

## Qualification locale V0.5
140 tests locaux réussis (49 JS + 31 LEGI + 30 corpus + 30 sync) et recette réelle : 56 deltas visibles, 2 téléchargements, 1 import partiel (41 rejets), rejeu sans téléchargement, intégrité profonde OK. Voir [QUALIFICATION_V05.md](QUALIFICATION_V05.md). GO prototype de synchronisation bornée ; NO-GO production réglementaire.
