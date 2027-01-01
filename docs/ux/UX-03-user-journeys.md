# UX-03 — Parcours accueil et projets
Statut : proposition Tech Lead, validation métier attendue. Parent #46.
## Accueil
Navigation basse Accueil/Projets/Outils/Recette/Plus. Afficher uniquement fonctions disponibles et autorisées. État initial sans projet : CTA Créer un projet, accès autonome aux simulateurs. Avec projets : dernier projet actif, favoris, activités réellement enregistrées. KPI futurs masqués tant que non intégrés; aucune statistique fictive en production.
## Projets
Liste recherchable, sélection, création via formulaire dédié. Nom obligatoire, trim, message inline, focus erreur, succès après persistance confirmée. Identifiant stable; doublons de noms à arbitrer, pas de suppression dans ce lot. Ouvrir espace projet avec besoins, règles, modélisation, livrables et accès recette. Retour conserve contexte. Les rubriques futures restent masquées ou explicitement indisponibles.
## États et erreurs
Vide, chargement si pertinent, succès, échec stockage, données illisibles, projet introuvable. Ne jamais écraser des données corrompues automatiquement. Préserver ba-v2 et ba-diagram-*; sauvegarde/export avant migration, contrôle de parité, rollback.
## Critères d'acceptation
UX03-01 accès outils sans projet; 02 création valide et persistance; 03 nom vide refusé et focus; 04 sélection et retour cohérents; 05 erreur stockage sans faux succès; 06 absence de KPI inventés; 07 navigation tactile 44px et focus visible; 08 aucun débordement page 360/390/412px; 09 clavier Android sans masquer validation; 10 conservation projets et diagrammes. Tous NOT_RUN. Qualification NO_GO.
## Hors périmètre
Authentification réelle, backend, KPI Atlas, recherche avancée et suppression à traiter selon backlog. Aucun déploiement.