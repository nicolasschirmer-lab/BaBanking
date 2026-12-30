# Capitalisation recette

## QA-001 — incompatibilité système
Preuve : run 52831980702, Ubuntu 26.04 non supporté par Playwright 1.58.2. Correction : runner ubuntu-24.04. Validation en attente.

## QA-002 — succès à vide
Preuve : même run, npm test retourne 0 tests et un code succès. Correction : garde bloquante sur le nombre de tests. Validation en attente. Retrouver la suite de 10 tests montrée par le propriétaire et vérifier sa présence sur la branche principale.

Règles transversales : épingler les environnements compatibles, interdire les qualifications sans test exécuté, conserver les preuves, ne pas fusionner avant validation.
