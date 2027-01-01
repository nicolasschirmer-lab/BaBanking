# UX-02 — Matrice de parité fonctionnelle
Sources vérifiées : main/index.html, app.js, editor.js, style.css; develop/package.json et absence angular.json à la racine. Déploiement et autres branches non vérifiés.
| Existant | Destination cible | Décision |
|---|---|---|
| Création/sélection projet | Projets | Conserver |
| Besoins textuels | Projet/Conception | Conserver et enrichir |
| Référentiel RG | Projet/Conception | Regrouper |
| Modélisation textuelle | Projet/Conception | Conserver |
| BPMN et UML activités/classes/cas/séquences (éléments simplifiés) | Atelier graphique dédié | Déplacer |
| Ajout, déplacement, connexion, suppression, libellés, règles, undo/redo | Atelier graphique | Préserver |
| Exemple BPMN, import JSON, export SVG/JSON | Atelier graphique | Préserver |
| Génération textuelle de spécifications | Atelier/Spécifications | Préserver |
| Crédit, TAEG indicatif, amortissement CSV | Outils/Crédit | Conserver autonome |
| Simulation affacturage | Outils/Affacturage | Conserver autonome |
| Recette textuelle | Recette | Conserver puis structurer |
| Export TXT/JSON | Projet/Livrables | Préserver |
| Stockage ba-v2 et ba-diagram-* | Migration locale | Préserver sans perte |
## UX cible atelier
Plein écran dédié, palette compacte, zoom/pan, sélection et panneau propriétés, actions contextuelles, mode consultation mobile et édition adaptée. Pas de suppression. Les fonctionnalités futures (KPI, PV structurés, partage, droits) ne sont pas déclarées existantes.
## Risques statiques
SVG fixe 1000x600 avec conteneur scrollable; éditeur toujours monté; styles génériques; stockage local par projet et diagramme par défaut. Vérifier sauvegarde, import, restauration, export complet et navigation tactile. Aucun test exécuté. Validation métier et qualification nécessaires.