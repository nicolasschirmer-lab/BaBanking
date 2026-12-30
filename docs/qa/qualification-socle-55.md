# Qualification du socle consolidé

Date : 30 décembre 2026.
Commit testé : d73d87099112414e4c381fadbfde4ce9462fc8e3.
Preuve : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52838613770
Résultat : 55 tests exécutés, 55 réussis, 0 échec, 0 ignoré.

## Corrections capitalisées
- QA-DEBT-001 : migration checkout et setup-node vers v5 ; pipeline réussi.
- QA-DEBT-003 : les anciens tests étaient à la racine, exclus par le glob npm test. Les imports de sept fichiers ne correspondaient pas à la structure réelle. Correction des chemins et inclusion explicite des deux tests historiques. Validation CI réussie.
- Règles transversales : inventorier l'arborescence réelle, vérifier les imports, contrôler le périmètre des tests et comparer les comptes avant/après restructuration.

## Restes à faire
- QA-DEBT-002 : identifier précisément la source de l'avertissement de dépréciation restant.
- QA-DEBT-004 : tests navigateur de l'application réellement servie par index.html, sur smartphone, tablette et PC.
- Vérifier l'intégration des modules historiques et du nouveau simulateur dans l'application active : les tests unitaires et de rendu de chaînes ne constituent pas une recette navigateur ni une qualification bancaire réelle.
