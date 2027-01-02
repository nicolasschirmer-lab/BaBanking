# ADR — Socle indépendant d’ingénierie métier

Décision sponsor validée le 02/01/2027. Nom commercial à définir.

P0 : extraction progressive des moteurs EDB, SFG, SFD, BPMN/UML, backlog, plans et cahiers de recette, impact, cohérence et export. Monolithe modulaire TypeScript/Node 24, bibliothèques indépendantes de l’UI Angular et API REST versionnées OpenAPI. Référentiel commun versionné ; contrats typés, provenance et validation humaine. Citadel fournit identité et habilitations ; isolation tenant/projet côté serveur. Maestro orchestre les traitements longs asynchrones. Fournisseurs IA interchangeables, aucune transmission externe non autorisée. Éclaireur recette, Sentinelle qualification indépendante par moteur, Atlas pilotage. Mercure quotas et facturation, aucun coût sans sponsor.

P1 : SDK et commercialisation API indépendante.

Migration proposée : inventaire des moteurs existants et dépendances ; stabiliser contrats et tests ; extraire EDB pilote ; exposer API et vérifier parité BA Assistant ; étendre aux specs et recette ; qualification par module. Pas de réécriture inutile, pas de microservices ni dépôt par moteur initialement. Nouveau dépôt unique à créer après choix du nom et vérification des accès. Aucun déploiement ni fusion non autorisés.

Statut : décision enregistrée, extraction et API non réalisées.