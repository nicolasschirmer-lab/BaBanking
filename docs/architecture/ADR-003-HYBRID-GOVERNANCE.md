# ADR-003 — Gouvernance hybride Maestro

Orientation produit : direction centralisée via Atlas, autonomie opérationnelle client via Maestro. Architecture cible, non implémentée.

Le fournisseur gouverne le socle, les mises à jour signées, les politiques minimales de sécurité et les licences. Chaque tenant administre ses propres ressources, agents, incidents, tests, corrections autorisées, budgets et collaborateurs. Délégation récursive limitée aux droits détenus, au tenant, au périmètre, à la durée et au budget ; révocation et audit. Refus par défaut, séparation des responsabilités et qualification indépendante avant déploiement. Aucun accès aux données métier par défaut ; accès support exceptionnel autorisé et tracé. Capitalisation privée par défaut ; mutualisation uniquement de connaissances non confidentielles autorisées. Autonomie complète dans le périmètre contractuel, pas de privilège global. Déploiements progressifs, rollback et approbation selon risque.

MAE-020 délégation granulaire ; MAE-021 portail client ; MAE-022 budgets et quotas ; MAE-023 capitalisation réutilisable ; MAE-024 autonomie selon risque ; MAE-025 audit des délégations. Critères : isolation intertenant, impossibilité d'élévation de privilèges, révocation, plafonds de coûts, preuve de qualification et traçabilité. Les règles tarifaires et contractuelles restent à valider.
