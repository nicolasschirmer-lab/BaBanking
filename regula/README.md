# REGULA — Moteur réglementaire transversal
Version 0.5.0 — 31/12/2026 — Prototype non homologué.

## Vision et périmètre
Projet autonome, réutilisable par Credit Expert, Bank Fees Control, Cash Control, Factor Optimizer, Copro Optimizer et BA Banking Assistant. Il sépare la connaissance juridique, la qualification d'une interprétation et l'exécution déterministe d'une règle. Les applications clientes restent propriétaires de leurs données et de leur présentation.

Le jalon V0.1 fournit un registre en mémoire, une API JavaScript, des preuves de source avec empreinte SHA-256, des règles versionnées, des périodes d'application [début, fin), une date de connaissance, un workflow de qualification, des impacts applicatifs et un journal de décisions. Le mode d'évaluation est limité à des données synthétiques non juridiques. L'absence de règle ou une donnée non vérifiable ne vaut jamais conformité.

## V0.2 — Veille documentaire
Six cibles officielles documentées, collecte HTTPS avec bornes et requêtes conditionnelles, empreintes SHA-256 des octets, comparaison avec le dernier succès, journal persistant, signalement de changements candidats et d’erreurs, contrôle de fraîcheur. Voir [VEILLE.md](VEILLE.md). La veille n’active jamais une règle.

## V0.3 — Différentiel LEGI
Import structuré des deltas XML ouverts DILA, filiation des versions, comparaison textuelle, candidats d’impact et brouillons de recette. Voir [DIFF_LEGI.md](DIFF_LEGI.md) et [rapport de qualification V0.3](QUALIFICATION_V03.md). L’API PISTE n’est pas nécessaire pour importer ces archives, mais le JORF et la validation juridique restent à traiter.

## V0.4 — Corpus réglementaire persistant
Base SQLite privée : archives DILA brutes, observations versionnées, dates documentaires et date de connaissance, recherche et historique, dédoublonnage, conflit/quarantaine, rapport cumulé, vérification et sauvegarde. Voir [CORPUS.md](CORPUS.md). Le corpus est documentaire et partiel ; stockage du moteur de règles validées et revue juridique restent distincts.

## V0.5 — Synchronisation des deltas
Découverte HTTP du catalogue DILA, archive de manifestes, rapprochement des deltas connus et manquants, sélection bornée, reprise et fraîcheur, journal et contrat d’événement pour Maestro. Migration SQLite explicite du schéma 1 vers le schéma 2. Voir [SYNC.md](SYNC.md). Pas de service planifié actif.

## Exécution
Node.js 20+ ; aucune dépendance externe.
- `npm test` : tests JavaScript du noyau et de veille.
- `npm run test:all` : suite complète, avec Python 3.10+ pour le différentiel LEGI, le corpus et la synchronisation (verrou POSIX).
- `npm run demo` : scénario synthétique complet.
Le moteur de calcul ne collecte aucune donnée bancaire et n’effectue aucun appel réseau. Le module de veille séparé peut consulter des pages publiques officielles, si le réseau de déploiement l’autorise. L’évaluation des règles officielles reste bloquée.

## Circuit de gouvernance cible
1. Regula observe une publication et identifie une évolution candidate.
2. Maestro orchestre l'analyse d'impact (sans activer de règle).
3. BA Assistant enregistre exigence, référence, périmètre, date d'application, PBI et cas de test associés.
4. Architecte intègre le moteur et les adaptateurs, sans modifier la règle juridique.
5. Éclaireur exécute les tests de limites, dates, catégories et non-régression.
6. Sentinelle collecte preuves et verdict technique GO/NO-GO.
7. Un référent compétent distinct valide l'interprétation réglementaire ; un déploiement contrôlé publie la version approuvée.
8. Le moteur restitue la règle, sa version, sa source et le résultat explicable. Les cas incomplets restent indéterminés.

Dans ce prototype, les noms et rôles sont des paramètres de démonstration ; ils ne constituent pas une authentification, ni une validation juridique réelle.

## Démarrage métier (priorités)
- Crédit : TAEG/TEG selon périmètre et méthode applicable, contrôle de l'usure, assurance emprunteur, crédit à la consommation et immobilier.
- Frais : typologie, plafonds éventuels, périmètres, exemptions, conditions contractuelles et tarifs par établissement.
- Puis affacturage, facturation électronique et délais de paiement.
- Autres domaines par extension du catalogue, sans dupliquer l'orchestration.

## Catalogue initial de sources (à connecter et qualifier)
| Source | URL | Utilisation |
|---|---|---|
| Légifrance / Journal officiel | https://www.legifrance.gouv.fr/ | textes opposables, versions, dispositions transitoires |
| Banque de France | https://www.banque-france.fr/ | paramètres officiels, publications d'usure |
| ACPR | https://acpr.banque-france.fr/ | supervision et doctrine, selon nature du document |
| EUR-Lex | https://eur-lex.europa.eu/ | droit de l'Union, lien avec transposition |
| Ministère de l'Économie / DGCCRF | https://www.economie.gouv.fr/ | information officielle et actualités |
| Service Public | https://www.service-public.gouv.fr/ | information générale et orientation |
| CNIL | https://www.cnil.fr/ | protection des données |
Exemples de références identifiées pour le prochain jalon : https://www.banque-france.fr/fr/node/1896646 et https://www.legifrance.gouv.fr/codes/id/LEGIARTI000053516401/ . Aucun seuil n'est extrait ni intégré automatiquement.
Les pages pédagogiques et doctrines ne sont pas assimilées à un texte opposable. Les grilles bancaires contractuelles devront être collectées séparément : date de validité, clientèle et établissement, preuve documentaire.

## Limites / NO-GO production
Pas de planificateur actif, de stockage durable du registre de règles (seul le journal de veille est persistant localement), de registre d’identités ou contrôle d’accès, d'horodatage certifié, de mise en production, d'intégration effective à Maestro/Éclaireur/Sentinelle, ni de règle juridique activée. La liste blanche des domaines est un contrôle préliminaire, pas une preuve d'authenticité d'une publication. L'empreinte porte sur le contenu fourni et non sur les octets d'une publication récupérée indépendamment. Les cas de rétroactivité, règles transitoires complexes, abrogation, conflits de normes, exceptions et granularités temporelles nécessitent des tests et une validation indépendante. Le seuil synthétique n'est pas un taux légal. Les résultats d'illustration ne sont pas des conseils financiers ou juridiques.

## Choix d'architecture
Node ESM, aucune dépendance et aucun appel distant pour faciliter l'audit, isolation du moteur de règles, extension future par adaptateurs. Démonstration avec unités entières pour éviter les erreurs binaires ; la méthode d'arrondi propre à chaque calcul réel devra être qualifiée. Pas de modification de la production BA Assistant.
