# MAE-026 — Gestion technique autonome et refactoring contrôlé

31/12/2026 — incrément local Maestro, branche feature/maestro-registry. Applicable aux projets bancaires et hors banque. Rattaché à MAE-006, MAE-020, MAE-024 et ADR-003/004 ; il ne remplace ni les délégations granulaires ni les politiques centrales.

## Mandat
Architecte assume la gestion de l'architecture, la dette technique, l'audit, la maintenance, le refactoring, les optimisations de performance, la mutualisation (avec procédure centrale pour le socle partagé), la documentation et les propositions de correctifs. L'utilisateur garde le rôle de décideur métier/produit. Il ne valide pas les décisions techniques courantes, mais décide des impacts métier, engagements financiers, autorisations sensibles et exceptions. Maestro pilote la priorité et la coordination ; Éclaireur établit et rejoue la recette ; Sentinelle décide indépendamment de la qualification.

## Contrat et limites
- `classifyRefactor` distingue la proposition autonome réversible, sans impact métier, sur branche projet isolée, sans coût ni action externe ; les changements métier, sécurité, migration, production ou coût nécessitent une revue ; le socle partagé, l'irréversibilité ou les risques inconnus sont bloqués en délégation ordinaire. Une proposition de code en branche n'est pas une autorisation de déploiement (ADR-004).
- `createRefactorCampaign` lie tenant, projet, campagne, commit de référence, branche isolée et trois identités distinctes. Les capacités Architecte refactor/maintain sont déclaratives, limitées à code:propose. Disponibilité non implicite.
- Ordre : Éclaireur recette de référence réussie → Architecte proposition liée au commit, au diff et à la preuve de restauration → Éclaireur non-régression sur même suite, couverture non réduite → Sentinelle Go/No-Go indépendant. Échec, couverture réduite, test ignoré ou rupture de contrat bloque. Droit MAE-006 revalidé avant chaque transition ; événement dupliqué, usurpation et intertenant refusés. Journal de campagne et snapshots isolés.
- La qualification `qualified_for_review` n'autorise jamais production, fusion, migration, suppression ou action Git. `productionAuthorized=false` invariant. Révocation et arrêt central gardent la priorité. L'agent ne peut pas déployer ni s'autoqualifier. La preuve de restauration n'est pas une restauration exécutée.
- Les entrées sont un contrat pour un orchestrateur de confiance : classification, identités, grants, hashes et rapports doivent être authentifiés et vérifier les preuves réelles côté serveur. Les SHA lient les références déclarées, sans attester leur authenticité. État en mémoire non durable. Aucun agent connecté, aucune action Git/production ou opération de refactoring d'un projet cible exécutée par cette machine d'états.

## Critères d'acceptation et qualification
19 tests nouveaux, incluant la séparation de rôles, le refus intertenant, la révocation, la dérive métier, le rollback non vérifié, les régressions et les tentatives de déploiement. Suite Maestro matérialisée : 169/169 tests locaux (150 précédents + 19 nouveaux). GO prototype local; NO-GO exploitation autonome réelle tant que l'adaptateur d'exécution isolé, le contrôle des preuves, les journaux persistants et la qualification indépendante ne sont pas opérationnels. Les décisions centralisées ou engageantes ne sont pas déléguées par ce module.

## Campagne ARCH-REF-001
Première intervention manuelle sur Maestro et BA : optimisation de la planification, de l'historique et du rattachement, mutualisation de 19 définitions locales en deux prédicats. Mesures et qualification : docs/qa/architecte-refactor-01-maestro.md. 174 tests Maestro locaux réussis ; 80 BA Node et 36 Python. Le moteur MAE-026 ne s'est pas exécuté automatiquement.
