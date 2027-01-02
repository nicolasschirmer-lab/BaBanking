# Roadmap technique 2027 — décision PO

Validée le 31/12/2026. P0 avant enrichissements non essentiels. Calendrier indicatif proposé par le Tech Lead, sans engagement de livraison.

| Référence | Orientation | Priorité | Début cible | Critère de qualification |
|---|---|---|---|---|
| RT-001 | Angular/TypeScript progressif | P1 | T2 | Build strict et recette responsive |
| RT-002 | Architecture modulaire mutualisée | P0 | T1 | Contrats et isolation des modules |
| RT-003 | API et contrats d'interfaces | P0 | T1 | Tests de contrats et refus des entrées invalides |
| RT-004 | Persistance transactionnelle PostgreSQL serveur | P0 | T1 | Reprise, concurrence et restauration testées |
| RT-005 | Autonomie contrôlée Maestro | P0 | T1 | Agents réels, reprise et habilitations qualifiées |
| RT-006 | Qualification indépendante Sentinelle | P0 | T1 | Preuves indépendantes et refus des qualifications sans tests |
| RT-007 | Recette Éclaireur | P1 | T2 | Scénarios navigateur et mobile |
| RT-008 | Dette technique Architecte | P1 | T1 | Audit et non-régression |
| RT-009 | Supervision Atlas | P1 | T3 | Déploiement autorisé et rollback testé |
| RT-010 | OIDC MFA cloisonnement | P0 | T1 | Identités réelles et tests intertenant |
| RT-011 | Crypto-agilité post-quantique | P1 | T2 | Profils et rotation qualifiés |
| RT-012 | Nexus interopérabilité blockchain | P1 | T3 | Solana Devnet et XRPL Testnet, lecture et preuves, sans fonds réels |
| RT-013 | Conformité Regula | P0 | T1 | Sources versionnées et validation humaine |
| RT-014 | CI/CD Docker observabilité | P0 | T1 | Build reproductible, métriques et restauration |
| RT-015 | Design System accessibilité UX | P1 | T2 | Recette accessibilité et parcours mobiles |

T1 : stabilisation et premiers pilotes Bank Fees Control / Factor Optimizer. T2 : Cash Control, modernisation progressive. T3 : confiance numérique et Nexus. T4 : industrialisation selon preuves et demande client.

Chaque orientation doit être rapprochée des PBI existantes avant déclinaison par projet, avec ADR, DCT, tests et preuves Sentinelle. Préserver les moteurs métier. PostgreSQL cible serveur sous ADR et benchmark, SQLite local conservé si adapté. Nexus facultatif, aucune opération financière réelle, dépense ou mise en production sans autorisation. Validation juridique externe avant services réglementés. Aucun statut terminé sans preuve.

## Extension obligatoire Nexus — Hedera

Décision PO : Hedera est un réseau obligatoire aux côtés de Solana et XRP Ledger. Cible T2–T3 2027, testnet uniquement initialement. Adaptateur TypeScript indépendant, Mirror Node lecture seule, HCS pour engagements de preuve sans données personnelles, HTS et contrats en étude/simulation. Tests de finalité, erreurs, reprise, isolation, frais, signatures et vérification indépendante Sentinelle. Aucun fonds réel, dépense ou activité réglementée sans autorisation. L'ancrage HCS ne vaut pas qualification eIDAS. Crypto-agilité et limites du réseau à documenter.

## Nexus — sélection multiréseau validée PO

Ordre des démonstrateurs : Hedera (preuves), XRP Ledger (flux consultatifs), Solana (simulation transactionnelle), puis EVM et Fabric selon besoin. Le routage recommande seulement; aucune migration d'actifs ni transaction réelle automatique. Qualification indépendante Sentinelle. Les scores comparatifs sont hypothétiques jusqu'au benchmark.

| PBI | Objet | Priorité | Critère |
|---|---|---|---|
| BC-033 | Moteur de sélection des réseaux | P1 | Recommandation explicable selon politique client, sans transfert automatique |
| BC-034 | Benchmark multiréseau | P1 | Mesures reproductibles coût, latence, finalité et disponibilité |
| BC-035 | Estimation préalable des frais | P1 | Coût total estimé et refus si plafond dépassé |
| BC-036 | Matrice de conformité par réseau | P0 | Refus par défaut des usages non autorisés; validation juridique externe |
| BC-037 | Gestion des indisponibilités | P1 | Reprise bornée sans double transaction ni changement de réseau implicite |
| BC-038 | Abstraction des SDK | P1 | Contrats communs et tests par adaptateur |
| BC-039 | Vérification indépendante des preuves | P1 | Vérification hors producteur et refus des preuves altérées |
| BC-040 | Tableau de bord multiblockchain | P2 | Statuts, coûts et finalité par réseau |
| BC-041 | Politique de sélection par client | P1 | Isolation et liste de réseaux autorisés |
| BC-042 | Simulation sans transaction réelle | P1 | Aucun fonds réel ni dépense; tests locaux et testnets |

## Socle transverse complémentaire validé PO
Voir [Bible architecture cible 2027](BIBLE-ARCHITECTURE-CIBLE-2027.md), ARCH-2027-001 à 015. T1 sécurité/données/API/modularité; T2 événements/IA/FinOps/observabilité/flags; T3 IaC/internationalisation/facturation simulée; T4 qualification et pilotes conditionnels. Déclinaison par produit et déduplication des PBI existantes obligatoires. Aucun engagement financier ni production.

## Archivage transverse validé PO
ATL-DOC-013 : appliquer la [politique d’archivage Atlas](ATLAS-ARCHIVING-POLICY.md), versions historiques non destructives, baselines, restauration, rétention et qualification Sentinelle. Lot 3 2027, conception des contrats de conservation dès le socle documentaire. Aucun effacement automatique avant validation.

## Arbitrage portefeuille validé PO
La [priorisation 2027](PORTFOLIO-PRIORITIES-2027.md) introduit CITADEL, NOVA, MERCURE et ARGOS comme composants autonomes mutualisés. Elle remplace la répartition indicative antérieure des efforts et avance les MVP au T1, sans bloquer les pilotes commerciaux. Réutiliser les PBI ARCH existantes.

## Industrialisation des environnements — préconisation Tech Lead
Le [livret transverse des environnements et déploiements](LIVRET-ENVIRONNEMENTS-DEPLOIEMENT.md) détaille les sous-étapes de RT-014 et ARCH-2027-012, en coordination avec RT-006, RT-009, RT-010 et ARCH-2027-008. Inventaire, pilote MODELION REC/PREPROD, séparation PROD et extension conditionnée aux preuves et au budget. Pas de doublon de PBI ni engagement financier.

## RT-014 / TECH-IND-006 — suivi du pilote DevSecOps
01/01/2027 : préflight Architecte V0.1, puis pilote BA Banking Assistant sur une branche dédiée dérivée du candidat R85. Dépendances navigateur verrouillées à version constante, inventaire CycloneDX dérivé du lockfile et SCA prévue dans la CI existante. Voir [rapport de pilote](../qa/tech-ind-006-baba-pilot.md). GO technique local limité ; installation réelle, CI navigateur/SCA, SAST et qualification indépendante restent à confirmer. Aucune modification du candidat R84 en REC ni du registre opérationnel, aucune fusion, aucun déploiement.

## RT-014 / TECH-IND-006 — correction de l'approvisionnement CI
01/01/2027 : analyse statique ciblée Architecte, six références d'actions CI par tags majeurs repérées. [Correctif sur branche dédiée](../qa/tech-ind-006-action-pins.md) : épinglage SHA complet de quatre actions officielles, checkout sans conservation du credential. 235 tests locaux réussis ; CI et visa Sentinelle à rejouer sur le nouveau candidat. Ne pas modifier le candidat R84 ni réattribuer les preuves du précédent SHA.

## Proposition — classification multiprojet des exigences (02/01/2027)
Lots proposés S0 à S3 : modèle/atelier, reprise compatible/Angular/génération, impact/recette/pilote, qualification. Rattacher les huit sous-PBI EDB-TYP aux EDB01–08/SPEC-01–08/ING existants, pas d'engagement de calendrier.
Voir [roadmap et dossier de conception candidats](EDB-CLASSIFICATION-ROADMAP.md). Aucun changement de code, fusion, qualification ou déploiement.
