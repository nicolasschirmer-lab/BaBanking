# R86 — DCT / recette : durcissement des quatre sinks HTML
Date : 02/01/2027. Base immuable : BaBanking PR #64, commit 6b54ea87c297f2e05165a3419d9b1610efcbe718. Décision Architecte : correction structurelle, sans migration Angular forcée ni changement des moteurs métier. Sentinelle #22 avait recensé quatre occurrences sur trois lignes (Semgrep CE et Architecte) ; aucune exploitabilité n'avait été démontrée.

| Site | Technique | Invariant |
| --- | --- | --- |
| editor.js (initialisation) | construction DOM explicite, SVG en namespace SVG, Option, attributs constants | mêmes IDs, contrôles, dimensions, valeurs, import/export et libellé SVG écrit en texte |
| finance-ui.js (formulaire) | champs et contrôles construits à partir de deux listes de métadonnées fixes | mêmes montants, labels, base de financement 360, export et suppression du CSV obsolète |
| toolbox.js (résultat nominal) | nœuds, tableaux et en-têtes sémantiques, textContent | mêmes métriques et colonnes, absence de parser dans le résultat |
| toolbox.js (erreur) | notice DOM, textContent | texte de l'erreur littéral, aucune interprétation HTML |
| service-worker.js | cache versionné, fallback limité au cache courant | éviter le retour hors ligne à une version précédente après activation ; les onglets déjà contrôlés par une ancienne version ne sont pas forcés à recharger |

Le rendu initial historique de toolbox.render() retourne encore une chaîne markup échappée, et les autres modules historiques ne sont pas migrés par cette correction. Ce n'est pas une garantie XSS globale, ni une réécriture Angular. Aucune modification du catalogue R86, des moteurs financiers, de l'API ou du schéma SQLite. Aucun nouveau paquet, aucune nouvelle permission. Aucun nettoyage de caches d'autres applications.

## Tests
- Les tests DOM simulés n'interprètent pas le HTML et interdisent les APIs de parsing : six cas SEC-HTML conservés/adaptés et trois cas supplémentaires (résultats nominaux, tableau amortissement/rejet, cache courant).
- Test local : 13/13 ciblés ; 173/173 JS disponibles sur copie matérialisée (suite historique partielle), 65/65 Python.
- À rejouer indépendamment sur le SHA candidat exact : suite JS complète, Python, scénarios navigateur existants et nouveaux (interdiction des parseurs), scan courant Architecte/Semgrep, Gitleaks et recette persistance.
- Statut initial : NO_GO global par défaut ; l'approbation d'un périmètre ne vaut ni fusion ni déploiement. Aucune dépense.
